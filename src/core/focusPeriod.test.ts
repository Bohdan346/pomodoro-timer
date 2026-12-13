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

  it('paused with 0.4 s left: shows 00:01, stays paused, finishes 0.4 s after resume', () => {
    const at04 = T0 + LENGTH - 400;
    const paused = pause(started(), at04);
    expect(paused).toMatchObject({ status: 'paused', remainingMs: 400 });
    expect(selectFocusView(paused).displayedSeconds).toBe(1); // 00:01, never 00:00 while paused
    expect(tick(paused, at04 + 3_600_000)).toBe(paused);
    const resumedAt = at04 + 3_600_000;
    const running = resume(paused, resumedAt);
    expect(tick(running, resumedAt + 399)).toMatchObject({ status: 'running' });
    expect(selectFocusView(tick(running, resumedAt + 399)).displayedSeconds).toBe(1);
    expect(tick(running, resumedAt + 400).status).toBe('finished');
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

describe('clock jumps (AC-10)', () => {
  // 12:00 left exactly → shown last at now = at1200.
  const at1200 = T0 + LENGTH - 720_000;
  const shownAt1200 = () => tick(started(), at1200);

  it.each([
    ['10 s', 10_000],
    ['2 h', 7_200_000],
  ])('a %s backward jump keeps 12:00, then 11:59 a second later', (_, jump) => {
    const back = at1200 - jump;
    const afterJump = tick(shownAt1200(), back);
    expect(afterJump.status).toBe('running');
    expect(selectFocusView(afterJump).remainingMs).toBe(720_000);
    expect(selectFocusView(afterJump).displayedSeconds).toBe(720);
    expect(selectFocusView(tick(afterJump, back + 1000)).displayedSeconds).toBe(719);
  });

  it('a backward jump never shows more than 25:00', () => {
    const afterJump = tick(started(), T0 - 7_200_000);
    expect(selectFocusView(afterJump).displayedSeconds).toBe(1500);
    expect(selectFocusView(afterJump).remainingMs).toBeLessThanOrEqual(LENGTH);
  });

  it('a backward jump shifts startedAt too, so the Start guard covers exactly 500 ms of real time', () => {
    const back = tick(started(), T0 - 60_000); // jumped back 60 s right after Start
    expect(pause(back, T0 - 60_000 + 499).status).toBe('running');
    expect(pause(back, T0 - 60_000 + 500).status).toBe('paused');
  });

  it('a backward jump, then the guard never blocks Pause later on', () => {
    const back = tick(shownAt1200(), at1200 - 7_200_000);
    expect(pause(back, at1200 - 7_200_000 + 1).status).toBe('paused');
  });

  it('a forward jump short of endsAt shortens the remaining time', () => {
    const fwd = tick(shownAt1200(), at1200 + 300_000);
    expect(fwd.status).toBe('running');
    expect(selectFocusView(fwd).displayedSeconds).toBe(420);
  });

  it('a forward jump past endsAt finishes at 00:00, never below', () => {
    const fwd = tick(shownAt1200(), at1200 + 86_400_000);
    expect(fwd.status).toBe('finished');
    expect(selectFocusView(fwd).remainingMs).toBe(0);
  });

  it.each(['idle', 'paused'] as const)('a backward jump while %s changes nothing', (s) => {
    const state = s === 'idle' ? idle() : pause(shownAt1200(), at1200);
    expect(tick(state, at1200 - 7_200_000)).toBe(state);
  });
});

describe('sleep (AC-12)', () => {
  it('15:00 left, 30 minutes with no ticks, then a tick → finished', () => {
    const at1500 = T0 + LENGTH - 900_000;
    const asleep = tick(started(), at1500);
    expect(tick(asleep, at1500 + 30 * 60_000).status).toBe('finished');
  });
});

const resetPressed = (state: FocusPeriodState, now: number) =>
  focusPeriodReducer(state, { type: 'resetPressed', now });
const resetConfirmed = (state: FocusPeriodState, now: number) =>
  focusPeriodReducer(state, { type: 'resetConfirmed', now });
const resetDeclined = (state: FocusPeriodState, now: number) =>
  focusPeriodReducer(state, { type: 'resetDeclined', now });

describe('reset question (AC-03, AC-04, AC-05, AC-06, AC-15)', () => {
  const mid = T0 + 60_000;
  const runningAt = () => tick(started(), mid);
  const pausedAt = () => pause(started(), mid);

  it.each([
    ['running', runningAt],
    ['paused', pausedAt],
  ] as const)('Reset on %s opens the question and changes nothing else', (_, make) => {
    const before = make();
    const asked = resetPressed(before, mid);
    expect(asked).toEqual({ ...before, resetQuestionOpen: true });
    expect(selectFocusView(asked).resetQuestionOpen).toBe(true);
  });

  it('Reset on a period paused while still showing 25:00 opens the question (AC-03)', () => {
    const paused = pause(started(), T0 + 500);
    expect(selectFocusView(paused).displayedSeconds).toBe(1500);
    expect(resetPressed(paused, T0 + 600).resetQuestionOpen).toBe(true);
  });

  it.each([
    ['running', runningAt],
    ['paused', pausedAt],
  ] as const)('confirm on %s → idle at 25:00, question closed (AC-03)', (_, make) => {
    const confirmed = resetConfirmed(resetPressed(make(), mid), mid + 2000);
    expect(confirmed).toEqual(idle());
    expect(selectFocusView(confirmed).displayedSeconds).toBe(1500);
  });

  it('decline on running → still running, the countdown kept going behind the question (AC-04)', () => {
    const asked = resetPressed(runningAt(), mid);
    const behind = tick(asked, mid + 3000);
    expect(behind).toMatchObject({ status: 'running', resetQuestionOpen: true });
    const declined = resetDeclined(behind, mid + 4000);
    expect(declined).toEqual({ ...tick(runningAt(), mid + 4000), resetQuestionOpen: false });
  });

  it('decline on paused → paused with the same remaining time (AC-04)', () => {
    const declined = resetDeclined(resetPressed(pausedAt(), mid), mid + 99_000);
    expect(declined).toEqual(pausedAt());
  });

  describe('finishing behind the open question (AC-05)', () => {
    const asked = () => resetPressed(tick(started(), T0 + LENGTH - 3000), T0 + LENGTH - 3000);
    const finishedBehind = () => tick(asked(), T0 + LENGTH + 100);

    it('the period finishes and the question stays open', () => {
      expect(finishedBehind()).toMatchObject({ status: 'finished', resetQuestionOpen: true });
      expect(selectFocusView(finishedBehind()).displayedSeconds).toBe(0);
    });

    it('confirm → idle at 25:00', () => {
      expect(resetConfirmed(finishedBehind(), T0 + LENGTH + 200)).toEqual(idle());
    });

    it('decline → finished, question closed', () => {
      expect(resetDeclined(finishedBehind(), T0 + LENGTH + 200)).toMatchObject({
        status: 'finished',
        resetQuestionOpen: false,
      });
    });

    it('decline when the settle itself finishes the period → finished, question closed', () => {
      expect(resetDeclined(asked(), T0 + LENGTH + 5)).toMatchObject({
        status: 'finished',
        resetQuestionOpen: false,
      });
    });

    it('confirm when the settle itself finishes the period → idle', () => {
      expect(resetConfirmed(asked(), T0 + LENGTH + 5)).toEqual(idle());
    });
  });

  it('Reset on an already finished period → idle straight away, no question (AC-06)', () => {
    const finished = tick(started(), T0 + LENGTH);
    expect(resetPressed(finished, T0 + LENGTH + 10)).toEqual(idle());
  });

  it('a stale Reset → finished with no question; a second Reset → idle (AC-15)', () => {
    const stale = resetPressed(tick(started(), T0 + LENGTH - 5000), T0 + LENGTH + 10);
    expect(stale).toEqual({ status: 'finished', lengthMs: LENGTH, resetQuestionOpen: false });
    expect(resetPressed(stale, T0 + LENGTH + 20)).toEqual(idle());
  });

  it('Reset on idle is unchanged', () => {
    const state = idle();
    expect(resetPressed(state, mid)).toBe(state);
  });

  it.each([
    ['idle', idle],
    ['paused', pausedAt],
    ['finished', () => tick(started(), T0 + LENGTH)],
  ] as const)('confirm or decline with no question open on %s is unchanged', (_, make) => {
    const state = make();
    expect(resetConfirmed(state, T0 + LENGTH * 2)).toBe(state);
    expect(resetDeclined(state, T0 + LENGTH * 2)).toBe(state);
  });
});
