/**
 * Chat WebSocket service (Pusher protocol → Laravel Reverb).
 * Replaces REST polling for new messages and typing indicators.
 */
import Pusher from 'pusher-js';
import apiService from './api';
import storage from '../utils/storage';

function conversationId(a, b) {
  const ids = [Number(a), Number(b)].filter((n) => Number.isFinite(n));
  if (ids.length !== 2) return null;
  ids.sort((x, y) => x - y);
  return ids.join('-');
}

class ChatSocketService {
  constructor() {
    this.pusher = null;
    this.config = null;
    this.channels = {};
  }

  /**
   * Fetch WS config from API (key, host, port, scheme).
   */
  async getConfig() {
    if (this.config) return this.config;
    try {
      const res = await apiService.get('/broadcasting/config');
      if (res?.status === 'success' && res?.data) {
        this.config = res.data;
        return this.config;
      }
    } catch (e) {
      console.warn('ChatSocket: failed to get broadcasting config', e?.message || e);
    }
    return null;
  }

  /**
   * Ensure Pusher is created and connected. Uses REVERB_* (key, host, port, scheme).
   */
  async ensurePusher() {
    if (this.pusher) return this.pusher;
    const cfg = await this.getConfig();
    if (!cfg?.key) {
      console.warn('ChatSocket: no key in config, WebSocket disabled');
      return null;
    }
    const serverUrl = apiService.getServerURL();

    this.pusher = new Pusher(cfg.key, {
      cluster: 'mt1',
      wsHost: cfg.host || 'localhost',
      wsPort: cfg.port || 8080,
      wssPort: cfg.port || 8080,
      forceTLS: !!cfg.useTLS,
      enabledTransports: ['ws', 'wss'],
      authorizer: (channel) => ({
        authorize: (socketId, callback) => {
          (async () => {
            try {
              const token = await storage.getToken();
              const authHeaders = {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json',
              };
              if (token) {
                authHeaders['Authorization'] = `Bearer ${token}`;
              }
              const r = await fetch(`${serverUrl}/broadcasting/auth`, {
                method: 'POST',
                headers: authHeaders,
                body: new URLSearchParams({
                  socket_id: socketId,
                  channel_name: channel.name,
                }),
              });
              const data = await r.json();
              callback(null, data);
            } catch (e) {
              callback(e, null);
            }
          })();
        },
      }),
    });
    return this.pusher;
  }

  /**
   * Subscribe to a conversation: MessageSent and TypingStatus.
   * @param {number} myId - Current user id
   * @param {number} peerId - Other user id
   * @param {object} handlers - { onMessage, onTyping }
   * @returns {function} unsubscribe
   */
  async subscribe(myId, peerId, handlers = {}) {
    const cid = conversationId(myId, peerId);
    if (!cid) return () => {};

    const key = `private-chat.${cid}`;
    if (this.channels[key]) {
      try {
        this.channels[key].pusher.unsubscribe(key);
      } catch (_) {}
      delete this.channels[key];
    }

    const pusher = await this.ensurePusher();
    if (!pusher) return () => {};

    const ch = pusher.subscribe(key);

    ch.bind('MessageSent', (payload) => {
      if (payload && typeof handlers.onMessage === 'function') {
        const msg = { ...payload, is_sender: false };
        handlers.onMessage(msg);
      }
    });

    ch.bind('TypingStatus', (payload) => {
      if (typeof handlers.onTyping !== 'function') return;
      // Accept payload or payload.data (some Pusher/ws stacks wrap it)
      const d = payload && (payload.data != null && payload.user_id == null ? payload.data : payload);
      if (!d || d.user_id == null) return;
      const isOther = Number(d.user_id) === Number(peerId);
      if (isOther) handlers.onTyping(!!d.is_typing);
    });

    this.channels[key] = { ch, key, pusher };

    return () => {
      try {
        pusher.unsubscribe(key);
      } catch (_) {}
      delete this.channels[key];
    };
  }

  disconnect() {
    try {
      if (this.pusher) this.pusher.disconnect();
    } catch (_) {}
    this.pusher = null;
    this.channels = {};
    this.config = null;
  }
}

export default new ChatSocketService();
