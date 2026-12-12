// Timer rules live here as pure functions: no React, no DOM, no clock access.
// Functions take `now` (ms since epoch) as an argument. See docs/architecture-map.md.
export const CORE_VERSION = 1;

export {
  focusPeriodReducer,
  initialFocusPeriod,
  selectFocusView,
  type FocusControls,
  type FocusPeriodAction,
  type FocusPeriodState,
  type FocusStatus,
  type FocusView,
} from './focusPeriod.ts';
