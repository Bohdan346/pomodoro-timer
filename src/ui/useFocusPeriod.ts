import { useCallback, useEffect, useMemo, useReducer } from 'react';
import {
  focusPeriodReducer,
  initialFocusPeriod,
  selectFocusView,
  type FocusPeriodAction,
  type FocusView,
} from '../core/index.ts';

/** Fire a few ms after the displayed second changes, so a slightly early timer never repeats a value. */
const BOUNDARY_MARGIN_MS = 5;

type ActionType = Exclude<FocusPeriodAction['type'], 'tick'>;

export type FocusPeriodControls = { view: FocusView } & Record<ActionType, () => void>;

/**
 * Hosts the focus period: owns the `Date.now()` reads, one timeout to the next displayed-second
 * boundary while running (feature ADR-0002) and the visibility/focus resync.
 */
export function useFocusPeriod(lengthMs: number): FocusPeriodControls {
  const [state, dispatch] = useReducer(focusPeriodReducer, lengthMs, initialFocusPeriod);
  const view = selectFocusView(state);

  const send = useCallback((type: FocusPeriodAction['type']) => {
    dispatch({ type, now: Date.now() });
  }, []);

  // One pending timeout while running; none otherwise. Re-armed after every state change.
  useEffect(() => {
    if (view.status !== 'running') return;
    const delay = (view.remainingMs % 1000 || 1000) + BOUNDARY_MARGIN_MS;
    const id = window.setTimeout(() => send('tick'), delay);
    return () => window.clearTimeout(id);
  }, [state, view.status, view.remainingMs, send]);

  // Catch up straight away when the Owner comes back (AC-11, AC-12).
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') send('tick');
    };
    const onFocus = () => send('tick');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [send]);

  const actions = useMemo(
    () => ({
      start: () => send('start'),
      pause: () => send('pause'),
      resume: () => send('resume'),
      resetPressed: () => send('resetPressed'),
      resetConfirmed: () => send('resetConfirmed'),
      resetDeclined: () => send('resetDeclined'),
    }),
    [send],
  );

  return { view, ...actions };
}
