import { useEffect, useRef } from 'react';
import type { FocusStatus } from '../core/index.ts';
import { Button } from './components/Button.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import styles from './FocusTimer.module.css';
import { useFocusPeriod } from './useFocusPeriod.ts';

export const FINISHED_MESSAGE = 'Focus finished — press Reset to start a new focus period.';

const STATUS_TEXT: Record<FocusStatus, string> = {
  idle: '',
  running: 'Running',
  paused: 'Paused',
  finished: FINISHED_MESSAGE,
};

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * True when nothing useful holds focus: the page itself, or a control inside a dialog that has
 * just closed (the browser then has nowhere to return focus to).
 */
function focusWasLost(): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) return true;
  const dialog = active.closest('dialog');
  return dialog !== null && !dialog.open;
}

/** SCR-01 — the focus timer: remaining time, state text and the controls for each state. */
export function FocusTimer({ lengthMs }: { lengthMs: number }) {
  const { view, start, pause, resume, resetPressed, resetConfirmed, resetDeclined } =
    useFocusPeriod(lengthMs);
  const { status, controls, resetQuestionOpen } = view;
  const resetRef = useRef<HTMLButtonElement>(null);
  /** The one primary control on screen: Start (idle), Pause (running) or Resume (paused). */
  const primaryRef = useRef<HTMLButtonElement>(null);
  const previous = useRef({ status, resetQuestionOpen });

  // Keyboard focus after a transition (spec §6, QG-3). Finished → Reset (AC-06, AC-08, AC-15),
  // unless the reset question is open, which keeps focus until it closes (AC-05). Otherwise, if
  // the transition removed the focused control (Start → Pause, Pause → Resume, a confirmed reset,
  // Reset on finished), focus moves to the new primary control instead of falling to the page.
  useEffect(() => {
    const changed =
      previous.current.status !== status ||
      previous.current.resetQuestionOpen !== resetQuestionOpen;
    previous.current = { status, resetQuestionOpen };
    if (!changed || resetQuestionOpen) return;
    if (status === 'finished') {
      resetRef.current?.focus();
    } else if (focusWasLost()) {
      primaryRef.current?.focus();
    }
  }, [status, resetQuestionOpen]);

  return (
    <section className={styles.timer} aria-label="Focus timer">
      <p className={styles.time}>{formatTime(view.displayedSeconds)}</p>
      <p role="status" className={styles.status}>
        {STATUS_TEXT[status]}
      </p>
      <div className={styles.controls}>
        {controls.start !== 'hidden' && (
          <Button
            ref={controls.start === 'enabled' ? primaryRef : undefined}
            variant="primary"
            onClick={start}
            disabled={controls.start === 'disabled'}
          >
            Start
          </Button>
        )}
        {controls.pause && (
          <Button ref={primaryRef} variant="secondary" onClick={pause}>
            Pause
          </Button>
        )}
        {controls.resume && (
          <Button ref={primaryRef} variant="primary" onClick={resume}>
            Resume
          </Button>
        )}
        {controls.reset && (
          <Button ref={resetRef} variant="secondary" onClick={resetPressed}>
            Reset
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={resetQuestionOpen}
        title="Reset focus period?"
        body={`The timer goes back to ${formatTime(Math.ceil(lengthMs / 1000))}.`}
        cancelLabel="Cancel"
        confirmLabel="Reset"
        onConfirm={resetConfirmed}
        onCancel={resetDeclined}
        returnFocusRef={resetRef}
      />
    </section>
  );
}
