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

/** SCR-01 — the focus timer: remaining time, state text and the controls for each state. */
export function FocusTimer({ lengthMs }: { lengthMs: number }) {
  const { view, start, pause, resume, resetPressed, resetConfirmed, resetDeclined } =
    useFocusPeriod(lengthMs);
  const { status, controls, resetQuestionOpen } = view;
  const resetRef = useRef<HTMLButtonElement>(null);

  // Keyboard focus goes to Reset when the period finishes (AC-06, AC-08, AC-15) — unless the
  // reset question is open, which keeps focus until it closes (AC-05).
  useEffect(() => {
    if (status === 'finished' && !resetQuestionOpen) resetRef.current?.focus();
  }, [status, resetQuestionOpen]);

  return (
    <section className={styles.timer} aria-label="Focus timer">
      <p className={styles.time}>{formatTime(view.displayedSeconds)}</p>
      <p role="status" className={styles.status}>
        {STATUS_TEXT[status]}
      </p>
      <div className={styles.controls}>
        {controls.start !== 'hidden' && (
          <Button variant="primary" onClick={start} disabled={controls.start === 'disabled'}>
            Start
          </Button>
        )}
        {controls.pause && (
          <Button variant="secondary" onClick={pause}>
            Pause
          </Button>
        )}
        {controls.resume && (
          <Button variant="primary" onClick={resume}>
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
        body="The timer goes back to 25:00."
        cancelLabel="Cancel"
        confirmLabel="Reset"
        onConfirm={resetConfirmed}
        onCancel={resetDeclined}
        returnFocusRef={resetRef}
      />
    </section>
  );
}
