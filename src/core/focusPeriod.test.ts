import { describe, expect, it } from 'vitest';
import {
  focusPeriodReducer,
  initialFocusPeriod,
  selectFocusView,
  type FocusPeriodState,
} from './focusPeriod.ts';

const LENGTH = 25 * 60 * 1000;
const T0 = 1_700_000_000_000;

const idle = () => initialFocusPeriod(LENGTH);
const started = (now = T0) => focusPeriodReducer(idle(), { type: 'start', now });
const tick = (state: FocusPeriodState, now: number) =>
  focusPeriodReducer(state, { type: 'tick', now });

describe('initialFocusPeriod', () => {
  it('is idle at the full length with only Start offered', () => {
    const view = selectFocusView(idle());
    expect(view.status).toBe('idle');
    expect(view.remainingMs).toBe(LENGTH);
    expect(view.displayedSeconds).toBe(1500);
    expect(view.controls).toEqual({
      start: 'enabled',
      pause: false,
      resume: false,
      reset: false,
    });
  });
});

describe('start (AC-01)', () => {
  it('idle → running at 25:00 with Pause and Reset instead of Start', () => {
    const state = started();
    expect(state).toMatchObject({
      status: 'running',
      endsAt: T0 + LENGTH,
      startedAt: T0,
      lastNow: T0,
      lengthMs: LENGTH,
      resetQuestionOpen: false,
    });
    const view = selectFocusView(state);
    expect(view.displayedSeconds).toBe(1500);
    expect(view.controls).toEqual({
      start: 'hidden',
      pause: true,
      resume: false,
      reset: true,
    });
  });

  it.each(['running', 'finished'] as const)('start while %s leaves the state unchanged', (s) => {
    const state = s === 'running' ? started() : tick(started(), T0 + LENGTH);
    const now = s === 'running' ? T0 + 10 : T0 + LENGTH + 5;
    expect(focusPeriodReducer(state, { type: 'start', now })).toEqual(tick(state, now));
  });
});

describe('tick — rounded-up seconds (AC-01, AC-09)', () => {
  it.each([
    [1, 1500],
    [999, 1500],
    [1000, 1499],
    [1001, 1499],
    [LENGTH - 1000, 1],
    [LENGTH - 1, 1],
  ])('%i ms after start shows %i seconds while running', (elapsed, seconds) => {
    const state = tick(started(), T0 + elapsed);
    expect(state.status).toBe('running');
    expect(selectFocusView(state).displayedSeconds).toBe(seconds);
  });

  it('shows every second from 25:00 down to 00:01 exactly once, then 00:00 only when finished', () => {
    let state = started();
    const shown: number[] = [];
    for (let t = T0; t < T0 + LENGTH; t += 250) {
      state = tick(state, t);
      const view = selectFocusView(state);
      expect(view.status).toBe('running');
      if (shown[shown.length - 1] !== view.displayedSeconds) shown.push(view.displayedSeconds);
    }
    expect(shown).toEqual(Array.from({ length: 1500 }, (_, i) => 1500 - i));
    state = tick(state, T0 + LENGTH);
    expect(selectFocusView(state).displayedSeconds).toBe(0);
    expect(state.status).toBe('finished');
  });

  it('records the latest now on a running state', () => {
    expect(tick(started(), T0 + 4321)).toMatchObject({ status: 'running', lastNow: T0 + 4321 });
  });
});

describe('finish (AC-06)', () => {
  it.each([0, 1, 60_000])('tick %i ms at/after endsAt → finished at 00:00', (late) => {
    const state = tick(started(), T0 + LENGTH + late);
    expect(state.status).toBe('finished');
    const view = selectFocusView(state);
    expect(view.remainingMs).toBe(0);
    expect(view.displayedSeconds).toBe(0);
    expect(view.controls).toEqual({
      start: 'disabled',
      pause: false,
      resume: false,
      reset: true,
    });
  });

  it.each(['idle', 'finished'] as const)('tick while %s leaves the state unchanged', (s) => {
    const state = s === 'idle' ? idle() : tick(started(), T0 + LENGTH);
    expect(tick(state, T0 + LENGTH * 3)).toBe(state);
  });
});

describe('programmer errors', () => {
  it('throws on an unknown action type', () => {
    expect(() =>
      focusPeriodReducer(idle(), { type: 'bogus', now: T0 } as unknown as Parameters<
        typeof focusPeriodReducer
      >[1]),
    ).toThrow();
  });
});

const pause = (state: FocusPeriodState, now: number) =>
  focusPeriodReducer(state, { type: 'pause', now });
const resume = (state: FocusPeriodState, now: number) =>
  focusPeriodReducer(state, { type: 'resume', now });

describe('pause and resume (AC-02)', () => {
  // 12:34.400 left → elapsed = LENGTH - 754_400
  const at1234 = T0 + LENGTH - 754_400;

  it('pause keeps the exact remaining time, not the rounded value', () => {
    const paused = pause(started(), at1234);
    expect(paused).toMatchObject({ status: 'paused', remainingMs: 754_400 });
    const view = selectFocusView(paused);
    expect(view.displayedSeconds).toBe(755); // 12:35 shown (rounded up)
    expect(view.controls).toEqual({ start: 'hidden', pause: false, resume: true, reset: true });
  });

  it('time spent paused does not count: ticks hours later change nothing', () => {
    const paused = pause(started(), at1234);
    expect(tick(paused, at1234 + 5 * 3_600_000)).toBe(paused);
  });

  it('resume continues from the exact remaining time, so the next change comes in under a second', () => {
    const paused = pause(started(), at1234);
    const resumedAt = at1234 + 3_600_000;
    const running = resume(paused, resumedAt);
    expect(running).toMatchObject({
      status: 'running',
      endsAt: resumedAt + 754_400,
      lastNow: resumedAt,
    });
    expect(selectFocusView(running).displayedSeconds).toBe(755);
    expect(selectFocusView(tick(running, resumedAt + 400)).displayedSeconds).toBe(754);
  });

  it('a Pause within 500 ms of Resume is applied: the guard covers Start only', () => {
    const paused = pause(started(), at1234);
    const running = resume(paused, at1234 + 10_000);
    expect(pause(running, at1234 + 10_100)).toMatchObject({
      status: 'paused',
      remainingMs: 754_300,
    });
  });

  it.each(['idle', 'paused', 'finished'] as const)('pause while %s is unchanged', (s) => {
    const state =
      s === 'idle'
        ? idle()
        : s === 'paused'
          ? pause(started(), at1234)
          : tick(started(), T0 + LENGTH);
    expect(pause(state, T0 + LENGTH * 2)).toBe(state);
  });

  it.each(['idle', 'finished'] as const)('resume while %s is unchanged', (s) => {
    const state = s === 'idle' ? idle() : tick(started(), T0 + LENGTH);
    expect(resume(state, T0 + LENGTH * 2)).toBe(state);
  });

  it('resume while running is unchanged apart from the settle', () => {
    const state = started();
    expect(resume(state, T0 + 2000)).toEqual(tick(state, T0 + 2000));
  });
});

describe('stale-screen Pause (AC-08)', () => {
  it.each([0, 1, 90_000])('pause %i ms past endsAt → finished at 00:00, never paused', (late) => {
    const state = pause(started(), T0 + LENGTH + late);
    expect(state.status).toBe('finished');
    expect(selectFocusView(state).displayedSeconds).toBe(0);
  });
});

describe('Start double-click guard (AC-14)', () => {
  it.each([0, 1, 250, 499])('pause %i ms after Start is ignored', (dt) => {
    const state = pause(started(), T0 + dt);
    expect(state.status).toBe('running');
  });

  it('pause exactly 500 ms after Start is applied', () => {
    expect(pause(started(), T0 + 500)).toMatchObject({
      status: 'paused',
      remainingMs: LENGTH - 500,
    });
  });
});
