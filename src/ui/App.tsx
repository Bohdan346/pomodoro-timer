import styles from './App.module.css';
import { FocusTimer } from './FocusTimer.tsx';

/** Fixed focus length for this slice; `custom-durations` will read it from settings. */
export const FOCUS_LENGTH_MS = 25 * 60 * 1000;

export function App() {
  return (
    <main className={styles.app}>
      <FocusTimer lengthMs={FOCUS_LENGTH_MS} />
    </main>
  );
}
