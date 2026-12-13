// The focus period as a settle-first reducer (feature ADR-0001).
// Pure: every action carries `now` (ms since epoch); nothing here reads a clock.

type Common = {
  /** Full length of a focus period, in ms. */
  lengthMs: number;
  /** Whether the "Reset focus period?" question is open (SCR-02). */
  resetQuestionOpen: boolean;
};

export type FocusPeriodState =
  | (Common & { status: 'idle' })
  | (Common & {
      status: 'running';
      /** Wall-clock moment the period finishes. Remaining time = endsAt - now. */
      endsAt: number;
      /** When Start was pressed (drives the 500 ms Pause guard). */
      startedAt: number;
      /** The latest `now` this running state has seen (backward-jump detection). */
      lastNow: number;
    })
  | (Common & { status: 'paused'; /** Exact remaining time, not rounded. */ remainingMs: number })
  | (Common & { status: 'finished' });

export type FocusPeriodAction =
  | { type: 'start'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'resetPressed'; now: number }
  | { type: 'resetConfirmed'; now: number }
  | { type: 'resetDeclined'; now: number };

/** A Pause within this many ms of Start is ignored (a double-clicked Start, AC-14). */
export const START_GUARD_MS = 500;

export function initialFocusPeriod(lengthMs: number): FocusPeriodState {
  return { status: 'idle', lengthMs, resetQuestionOpen: false };
}

/**
 * Bring a running state up to `now`: re-anchor on a backward clock jump (so it never adds time),
 * then finish it if the end time has passed. Anything not running is returned as is.
 */
function settle(input: FocusPeriodState, now: number): FocusPeriodState {
  if (input.status !== 'running') return input;
  const shift = Math.min(0, now - input.lastNow);
  const state =
    shift === 0
      ? input
      : { ...input, endsAt: input.endsAt + shift, startedAt: input.startedAt + shift };
  if (now >= state.endsAt) {
    return {
      status: 'finished',
      lengthMs: state.lengthMs,
      resetQuestionOpen: state.resetQuestionOpen,
    };
  }
  return state.lastNow === now ? state : { ...state, lastNow: now };
}

export function focusPeriodReducer(
  state: FocusPeriodState,
  action: FocusPeriodAction,
): FocusPeriodState {
  const settled = settle(state, action.now);
  switch (action.type) {
    case 'tick':
      return settled;
    case 'start':
      if (settled.status !== 'idle') return settled;
      return {
        status: 'running',
        lengthMs: settled.lengthMs,
        resetQuestionOpen: false,
        endsAt: action.now + settled.lengthMs,
        startedAt: action.now,
        lastNow: action.now,
      };
    case 'pause':
      // A stale Pause (the settle just finished the period) lands here as finished: not applied.
      if (settled.status !== 'running') return settled;
      if (action.now - settled.startedAt < START_GUARD_MS) return settled;
      return {
        status: 'paused',
        lengthMs: settled.lengthMs,
        resetQuestionOpen: settled.resetQuestionOpen,
        remainingMs: settled.endsAt - action.now,
      };
    case 'resume':
      if (settled.status !== 'paused') return settled;
      return {
        status: 'running',
        lengthMs: settled.lengthMs,
        resetQuestionOpen: settled.resetQuestionOpen,
        endsAt: action.now + settled.remainingMs,
        // The 500 ms guard covers Start only, so Resume must not re-arm it.
        startedAt: action.now - START_GUARD_MS,
        lastNow: action.now,
      };
    case 'resetPressed':
      if (settled.status === 'idle') return settled;
      if (settled.status === 'finished') {
        // Finished before this press → straight to idle, no question (AC-06).
        // Finished only by this press's own settle → show finished first (AC-15).
        return state.status === 'finished'
          ? initialFocusPeriod(settled.lengthMs)
          : { ...settled, resetQuestionOpen: false };
      }
      return settled.resetQuestionOpen ? settled : { ...settled, resetQuestionOpen: true };
    case 'resetConfirmed':
      // Always idle at the full length, even if the period finished behind the question (AC-05).
      return settled.resetQuestionOpen ? initialFocusPeriod(settled.lengthMs) : settled;
    case 'resetDeclined':
      return settled.resetQuestionOpen ? { ...settled, resetQuestionOpen: false } : settled;
    default: {
      const unknown: never = action;
      throw new Error(`Unknown focus-period action: ${JSON.stringify(unknown)}`);
    }
  }
}

export type FocusStatus = FocusPeriodState['status'];

export type FocusControls = {
  /** `disabled` = visible but unavailable (finished); `hidden` = not shown. */
  start: 'enabled' | 'disabled' | 'hidden';
  pause: boolean;
  resume: boolean;
  reset: boolean;
};

export type FocusView = {
  status: FocusStatus;
  /** Remaining time, clamped to [0, lengthMs]. */
  remainingMs: number;
  /** Rounded-up whole seconds to show: 00:00 only when finished. */
  displayedSeconds: number;
  controls: FocusControls;
  resetQuestionOpen: boolean;
};

const CONTROLS: Record<FocusStatus, FocusControls> = {
  idle: { start: 'enabled', pause: false, resume: false, reset: false },
  running: { start: 'hidden', pause: true, resume: false, reset: true },
  paused: { start: 'hidden', pause: false, resume: true, reset: true },
  finished: { start: 'disabled', pause: false, resume: false, reset: true },
};

function rawRemaining(state: FocusPeriodState): number {
  switch (state.status) {
    case 'idle':
      return state.lengthMs;
    case 'running':
      return state.endsAt - state.lastNow;
    case 'paused':
      return state.remainingMs;
    case 'finished':
      return 0;
  }
}

export function selectFocusView(state: FocusPeriodState): FocusView {
  const remainingMs = Math.min(state.lengthMs, Math.max(0, rawRemaining(state)));
  return {
    status: state.status,
    remainingMs,
    displayedSeconds: Math.ceil(remainingMs / 1000),
    controls: CONTROLS[state.status],
    resetQuestionOpen: state.resetQuestionOpen,
  };
}
