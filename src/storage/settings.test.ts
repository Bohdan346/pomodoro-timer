import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_KEY, loadSettings, saveSettings } from './settings.ts';
import type { Settings } from './settings.ts';

describe('settings storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('round-trips saved settings', () => {
    const custom: Settings = {
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 30,
      longBreakInterval: 3,
    };
    saveSettings(custom);
    expect(loadSettings()).toEqual(custom);
  });

  it('writes a versioned object under the v1 key', () => {
    saveSettings(DEFAULT_SETTINGS);
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null')).toMatchObject({ version: 1 });
  });

  it('falls back to defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('falls back to defaults on unparseable JSON', () => {
    localStorage.setItem(SETTINGS_KEY, '{not json');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it.each([
    ['wrong version', { ...DEFAULT_SETTINGS, version: 2 }],
    ['missing field', { version: 1, focusMinutes: 25 }],
    ['non-positive value', { ...DEFAULT_SETTINGS, version: 1, focusMinutes: 0 }],
    ['non-integer value', { ...DEFAULT_SETTINGS, version: 1, focusMinutes: 2.5 }],
    ['wrong type', { ...DEFAULT_SETTINGS, version: 1, focusMinutes: '25' }],
    ['not an object', 42],
  ])('falls back to defaults on invalid data (%s)', (_label, value) => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
