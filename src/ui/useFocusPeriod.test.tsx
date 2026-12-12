import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFocusPeriod } from './useFocusPeriod.ts';

const LENGTH = 25 * 60 * 1000;
const T0 = new Date('2026-12-12T09:00:00.000Z').getTime();

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

/** Simulate a throttled or sleeping tab: the clock moves, no timer runs. */
function jumpClock(ms: number) {
  vi.setSystemTime(Date.now() + ms);
}

/**
 * Let the timer run normally for `ms`: fire timeouts one per act() so React re-arms each one at
 * the moment it fired (as in a browser), then cover the last stretch, which holds at most one.
 */
function runFor(ms: number) {
  const until = Date.now() + ms;
  while (vi.getTimerCount() > 0 && Date.now() + 1010 < until) {
    act(() => {
      vi.advanceTimersToNextTimer();
    });
  }
  act(() => {
    vi.advanceTimersByTime(until - Date.now());
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});

afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
});

function startedHook(options?: Parameters<typeof renderHook>[1]) {
  const hook = renderHook(() => useFocusPeriod(LENGTH), options);
  act(() => hook.result.current.start());
  return hook;
}

describe('useFocusPeriod', () => {
  it('opens idle at 25:00 with no pending timer', () => {
    const { result } = renderHook(() => useFocusPeriod(LENGTH));
    expect(result.current.view.status).toBe('idle');
    expect(result.current.view.displayedSeconds).toBe(1500);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('shows every value 25:00 … 00:01 exactly once, then finishes within 1 s of the end (AC-01)', () => {
    const { result } = startedHook();
    const shown = [result.current.view.displayedSeconds];
    while (result.current.view.status === 'running') {
      act(() => {
        vi.advanceTimersToNextTimer();
      });
      shown.push(result.current.view.displayedSeconds);
    }
    expect(shown).toEqual([...Array.from({ length: 1500 }, (_, i) => 1500 - i), 0]);
    expect(result.current.view.status).toBe('finished');
    expect(Date.now() - (T0 + LENGTH)).toBeLessThanOrEqual(1000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('each displayed change lands within a few ms after the true second boundary (±1 s accuracy)', () => {
    const { result } = startedHook();
    for (let i = 0; i < 5; i++) {
      act(() => {
        vi.advanceTimersToNextTimer();
      });
      const trueRemaining = T0 + LENGTH - Date.now();
      expect(result.current.view.displayedSeconds).toBe(Math.ceil(trueRemaining / 1000));
      expect(trueRemaining % 1000).toBeGreaterThan(950);
    }
  });

  it('keeps exactly one pending timer while running, also under StrictMode', () => {
    startedHook({ wrapper: StrictMode });
    expect(vi.getTimerCount()).toBe(1);
    runFor(3500);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('has no pending timer while paused, and one again after resume', () => {
    const { result } = startedHook();
    runFor(2000);
    act(() => result.current.pause());
    expect(result.current.view.status).toBe('paused');
    expect(vi.getTimerCount()).toBe(0);
    act(() => result.current.resume());
    expect(result.current.view.status).toBe('running');
    expect(vi.getTimerCount()).toBe(1);
  });

  it('finishes at the first throttled 60 s tick while the tab is hidden', () => {
    const { result } = startedHook();
    runFor(LENGTH - 30_000); // 00:30 left
    act(() => setVisibility('hidden'));
    expect(result.current.view.status).toBe('running');
    act(() => {
      jumpClock(60_000);
      vi.runOnlyPendingTimers();
    });
    expect(result.current.view.status).toBe('finished');
  });

  it('resyncs immediately when the tab becomes visible: 20:00, 7 min hidden → 13:00 ± 1 s (AC-11)', () => {
    const { result } = startedHook();
    runFor(5 * 60_000 + 10); // 20:00 left (past the 5 ms boundary margin)
    act(() => setVisibility('hidden'));
    act(() => jumpClock(7 * 60_000));
    expect(result.current.view.displayedSeconds).toBe(1200); // stale until something happens
    act(() => setVisibility('visible'));
    expect(Math.abs(result.current.view.displayedSeconds - 780)).toBeLessThanOrEqual(1);
  });

  it('becoming hidden does not tick', () => {
    const { result } = startedHook();
    act(() => jumpClock(5000));
    act(() => setVisibility('hidden'));
    expect(result.current.view.displayedSeconds).toBe(1500);
  });

  it('resyncs on window focus: 15:00, 30 min asleep → finished (AC-12)', () => {
    const { result } = startedHook();
    runFor(10 * 60_000 + 10); // 15:00 left (past the 5 ms boundary margin)
    expect(result.current.view.displayedSeconds).toBe(900);
    act(() => jumpClock(30 * 60_000));
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(result.current.view.status).toBe('finished');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('a return signal after a backward jump keeps the remaining time and one pending timer (AC-10)', () => {
    const { result } = startedHook();
    runFor(13 * 60_000 + 10); // 12:00 left
    const before = result.current.view.remainingMs;
    act(() => jumpClock(-2 * 3_600_000));
    act(() => setVisibility('visible'));
    expect(result.current.view.remainingMs).toBe(before);
    expect(result.current.view.displayedSeconds).toBe(720);
    expect(vi.getTimerCount()).toBe(1);
    runFor(1000);
    expect(result.current.view.displayedSeconds).toBe(719);
  });

  it('removes its listeners on unmount', () => {
    const { result, unmount } = startedHook();
    const before = result.current.view;
    unmount();
    jumpClock(60_000);
    window.dispatchEvent(new Event('focus'));
    expect(result.current.view).toBe(before);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('forwards the reset actions to the reducer', () => {
    const { result } = startedHook();
    act(() => result.current.resetPressed());
    expect(result.current.view.resetQuestionOpen).toBe(true);
    act(() => result.current.resetDeclined());
    expect(result.current.view.resetQuestionOpen).toBe(false);
    act(() => result.current.resetPressed());
    act(() => result.current.resetConfirmed());
    expect(result.current.view.status).toBe('idle');
  });
});
