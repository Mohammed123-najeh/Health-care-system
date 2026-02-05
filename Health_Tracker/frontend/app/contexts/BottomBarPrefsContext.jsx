import React, { createContext, useContext, useEffect, useState } from 'react';
import storage from '../utils/storage';

const KEY = '@bottom_bar_prefs';
const DEFAULT = { enabled: false, shortcuts: [] };

export const PATIENT_SHORTCUTS = [
  { id: 'home', path: '/(tabs)/home', labelKey: 'navigation.home', icon: 'home' },
  { id: 'reports', path: '/(tabs)/reports', labelKey: 'navigation.reports', icon: 'assignment' },
  { id: 'medications', path: '/(tabs)/medications', labelKey: 'sidebar.medications', icon: 'medication' },
  { id: 'profile', path: '/(tabs)/profile', labelKey: 'navigation.profile', icon: 'person' },
  { id: 'settings', path: '/(tabs)/settings', labelKey: 'sidebar.settings', icon: 'settings' },
  { id: 'notifications', path: '/(tabs)/notifications', labelKey: 'navigation.notifications', icon: 'notifications' },
];

export const DOCTOR_SHORTCUTS = [
  { id: 'doctor-home', path: '/(tabs)/doctor-home', labelKey: 'doctor.homepage', icon: 'home' },
  { id: 'doctor-patients', path: '/(tabs)/doctor-patients', labelKey: 'sidebar.myPatients', icon: 'people' },
  { id: 'doctor-appointments', path: '/(tabs)/doctor-appointments', labelKey: 'sidebar.appointments', icon: 'event' },
  { id: 'doctor-prescriptions', path: '/(tabs)/doctor-prescriptions', labelKey: 'sidebar.prescriptions', icon: 'description' },
  { id: 'doctor-messages', path: '/(tabs)/doctor-messages', labelKey: 'sidebar.messages', icon: 'message' },
  { id: 'doctor-profile', path: '/(tabs)/doctor-profile', labelKey: 'sidebar.myProfile', icon: 'person' },
  { id: 'settings', path: '/(tabs)/settings', labelKey: 'sidebar.settings', icon: 'settings' },
  { id: 'doctor-notifications', path: '/(tabs)/doctor-notifications', labelKey: 'sidebar.notifications', icon: 'notifications' },
];

const MAX_SHORTCUTS = 5;

const BottomBarPrefsContext = createContext(null);

export function BottomBarPrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(DEFAULT);

  useEffect(() => {
    (async () => {
      try {
        const raw = await storage.getItem(KEY);
        if (raw) {
          const v = JSON.parse(raw);
          if (v && typeof v.enabled === 'boolean' && Array.isArray(v.shortcuts)) {
            setPrefs({ enabled: v.enabled, shortcuts: v.shortcuts });
          }
        }
      } catch (_) {}
    })();
  }, []);

  const persist = (next) => {
    setPrefs(next);
    storage.setItem(KEY, JSON.stringify(next));
  };

  const setBottomBarEnabled = (v) => {
    setPrefs((p) => {
      const enabled = !!v;
      let shortcuts = p.shortcuts;
      if (enabled && shortcuts.length === 0) {
        shortcuts = []; // caller or Settings will set suggested by role
      }
      const n = { ...p, enabled, shortcuts };
      storage.setItem(KEY, JSON.stringify(n));
      return n;
    });
  };

  const setBottomBarShortcuts = (arr) => {
    const list = Array.isArray(arr) ? arr.slice(0, MAX_SHORTCUTS) : [];
    setPrefs((p) => {
      const n = { ...p, shortcuts: list };
      storage.setItem(KEY, JSON.stringify(n));
      return n;
    });
  };

  const toggleShortcut = (id) => {
    setPrefs((p) => {
      const has = p.shortcuts.includes(id);
      let next;
      if (has) {
        next = p.shortcuts.filter((x) => x !== id);
      } else {
        if (p.shortcuts.length >= MAX_SHORTCUTS) return p;
        next = [...p.shortcuts, id];
      }
      const n = { ...p, shortcuts: next };
      storage.setItem(KEY, JSON.stringify(n));
      return n;
    });
  };

  const setEnabledWithSuggested = (enabled) => {
    setPrefs((p) => {
      // When enabling, keep shortcuts as-is: start completely empty, user adds in Settings
      const n = { enabled: !!enabled, shortcuts: p.shortcuts };
      storage.setItem(KEY, JSON.stringify(n));
      return n;
    });
  };

  const value = {
    bottomBarEnabled: prefs.enabled,
    bottomBarShortcuts: prefs.shortcuts,
    setBottomBarEnabled,
    setBottomBarShortcuts,
    toggleShortcut,
    setEnabledWithSuggested,
    MAX_SHORTCUTS,
  };

  return (
    <BottomBarPrefsContext.Provider value={value}>
      {children}
    </BottomBarPrefsContext.Provider>
  );
}

export function useBottomBarPrefs() {
  const c = useContext(BottomBarPrefsContext);
  if (!c) throw new Error('useBottomBarPrefs must be used within BottomBarPrefsProvider');
  return c;
}
