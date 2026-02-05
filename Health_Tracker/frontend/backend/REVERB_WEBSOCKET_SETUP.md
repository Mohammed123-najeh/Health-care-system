# WebSocket (Reverb) Setup for Chat

The doctor–patient chat uses **WebSockets** (Pusher protocol) instead of REST polling. The backend broadcasts `MessageSent` and `TypingStatus`; the app subscribes via **Pusher JS** to a Reverb-compatible server.

## 1. Backend `.env`

Add or ensure:

```env
BROADCAST_CONNECTION=reverb

REVERB_APP_ID=123456
REVERB_APP_KEY=your-random-key
REVERB_APP_SECRET=your-random-secret
REVERB_HOST=localhost
REVERB_PORT=8080
REVERB_SCHEME=http
```

- **`REVERB_HOST`**  
  - On your machine: `localhost` or `127.0.0.1`.  
  - For a phone/emulator on the same network: use your machine’s LAN IP (e.g. `192.168.10.107`).
- **`REVERB_CLIENT_HOST`** (optional)  
  Overrides the host returned by `GET /api/broadcasting/config` (e.g. when behind a reverse proxy).

## 2. Run the WebSocket server

**Option A – Laravel Reverb** (if the `reverb:start` command is available):

```bash
php artisan reverb:start
```

**Option B – Soketi** (Pusher-compatible, self‑hosted):

- Run Soketi with the same `REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET`, and ensure the app’s `reverb` config points to Soketi’s host/port.

**Option C – Pusher.com**

- Create an app at pusher.com and use `PUSHER_*` / `reverb`-style config so the broadcaster and the app both use Pusher’s host/keys.

## 3. What must be running

1. Laravel API: `php artisan serve` (or your usual server).
2. WebSocket server: `php artisan reverb:start` (or Soketi/Pusher) on the host/port set in `REVERB_HOST` / `REVERB_PORT`.

## 4. If WebSockets are unavailable

If the WebSocket server is not running or config is missing:

- Sending messages still works (REST).
- Initial load of the conversation still works (REST).
- **New messages** and **typing indicators** for the other user will not appear in real time until the WebSocket connection and Reverb (or Soketi/Pusher) are correctly configured and running.
