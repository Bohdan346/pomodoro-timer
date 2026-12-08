// The only module that touches localStorage (ADR-0003).
// One versioned JSON object under one key. A shape change means a new key version plus a
// read-time upgrade from the old one — this stands in for migrations.

export const SETTINGS_KEY = 'pomodoro.settings.v1';

export interface Settings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
});

interface StoredSettings extends Settings {
  version: 1;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isStoredSettings(value: unknown): value is StoredSettings {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.version === 1 &&
    isPositiveInteger(v.focusMinutes) &&
    isPositiveInteger(v.shortBreakMinutes) &&
    isPositiveInteger(v.longBreakMinutes) &&
    isPositiveInteger(v.longBreakInterval)
  );
}

/** Missing, unparseable or invalid stored data is an expected situation: fall back to defaults. */
export function loadSettings(storage: Storage = window.localStorage): Settings {
  let raw: string | null;
  try {
    raw = storage.getItem(SETTINGS_KEY);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
  if (raw === null) return { ...DEFAULT_SETTINGS };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
  if (!isStoredSettings(parsed)) return { ...DEFAULT_SETTINGS };

  const { focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakInterval } = parsed;
  return { focusMinutes, shortBreakMinutes, longBreakMinutes, longBreakInterval };
}

export function saveSettings(settings: Settings, storage: Storage = window.localStorage): void {
  const stored: StoredSettings = { version: 1, ...settings };
  storage.setItem(SETTINGS_KEY, JSON.stringify(stored));
}
