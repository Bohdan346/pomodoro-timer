import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FocusTimer } from './FocusTimer.tsx';

const LENGTH = 25 * 60 * 1000;
const T0 = new Date('2026-12-12T09:00:00.000Z').getTime();
const FINISHED_TEXT = 'Focus finished — press Reset to start a new focus period.';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});

afterEach(() => {
  vi.useRealTimers();
});

/** Fire timeouts one per act() so React re-arms each one when it fired, as in a browser. */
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

const button = (name: string) => screen.queryByRole('button', { name });
const press = (name: string) => {
  const b = button(name);
  if (!b) throw new Error(`no ${name} button`);
  fireEvent.click(b);
};
const status = () => screen.getByRole('status');

function renderTimer() {
  return render(<FocusTimer lengthMs={LENGTH} />);
}

describe('FocusTimer — idle (SCR-01 default)', () => {
  it('shows 25:00, an empty status region and only Start', () => {
    renderTimer();
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(status()).toBeEmptyDOMElement();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Start']);
    expect(button('Start')).toBeEnabled();
  });
});

describe('FocusTimer — running (AC-01, AC-09)', () => {
  it('shows 25:00 right after Start, then counts down rounded up, with Pause and Reset', () => {
    renderTimer();
    press('Start');
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Running');
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Pause', 'Reset']);
    runFor(1010);
    expect(screen.getByText('24:59')).toBeInTheDocument();
    runFor(LENGTH - 1510); // 0.5 s left
    expect(screen.getByText('00:01')).toBeInTheDocument();
    expect(status()).toHaveTextContent('Running');
  });

  it('the status text does not change every second', () => {
    renderTimer();
    press('Start');
    const region = status();
    const before = region.innerHTML;
    runFor(3010);
    expect(screen.getByText('24:57')).toBeInTheDocument();
    expect(region.innerHTML).toBe(before);
  });
});

describe('FocusTimer — paused (AC-02)', () => {
  it('keeps 12:34 for the whole pause and continues from it after Resume', () => {
    renderTimer();
    press('Start');
    runFor(LENGTH - 754_000 + 10); // 12:34 shown
    expect(screen.getByText('12:34')).toBeInTheDocument();
    press('Pause');
    expect(status()).toHaveTextContent('Paused');
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Resume', 'Reset']);
    act(() => {
      vi.setSystemTime(Date.now() + 3 * 3_600_000);
      vi.advanceTimersByTime(60_000);
    });
    expect(screen.getByText('12:34')).toBeInTheDocument();
    press('Resume');
    expect(status()).toHaveTextContent('Running');
    expect(screen.getByText('12:34')).toBeInTheDocument();
    runFor(1000);
    expect(screen.getByText('12:33')).toBeInTheDocument();
  });

  it('ignores a Pause within 500 ms of Start (double-clicked Start)', () => {
    renderTimer();
    press('Start');
    act(() => vi.setSystemTime(T0 + 200));
    press('Pause');
    expect(status()).toHaveTextContent('Running');
  });
});

describe('FocusTimer — finished (AC-06, AC-07, AC-09)', () => {
  it('on finish shows 00:00, the finished message, a disabled Start, no Pause, and focus on Reset', () => {
    renderTimer();
    press('Start');
    runFor(LENGTH + 10);
    expect(screen.getByText('00:00')).toBeInTheDocument();
    expect(status()).toHaveTextContent(FINISHED_TEXT);
    expect(button('Start')).toBeDisabled();
    expect(button('Pause')).not.toBeInTheDocument();
    expect(button('Reset')).toHaveFocus();
  });

  it('00:00 is never shown before the period is finished', () => {
    renderTimer();
    press('Start');
    runFor(LENGTH - 1);
    expect(screen.queryByText('00:00')).not.toBeInTheDocument();
    expect(screen.getByText('00:01')).toBeInTheDocument();
  });

  it('Reset on finished makes it idle at 25:00 straight away, with no question', () => {
    renderTimer();
    press('Start');
    runFor(LENGTH + 10);
    press('Reset');
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button('Start')).toBeEnabled();
    expect(status()).toBeEmptyDOMElement();
  });
});

describe('FocusTimer — stale Pause (AC-08)', () => {
  it('a Pause after the end time, before the screen refreshed, shows finished, never paused at 00:00', () => {
    renderTimer();
    press('Start');
    runFor(LENGTH - 4990); // 00:05 shown
    act(() => vi.setSystemTime(T0 + LENGTH + 2000)); // clock passed endsAt, no timer has run
    expect(screen.getByText('00:05')).toBeInTheDocument();
    press('Pause');
    expect(screen.getByText('00:00')).toBeInTheDocument();
    expect(status()).toHaveTextContent(FINISHED_TEXT);
    expect(status()).not.toHaveTextContent('Paused');
    expect(button('Reset')).toHaveFocus();
  });
});

describe('FocusTimer — reset question (SCR-02: AC-03, AC-04, AC-05, AC-15)', () => {
  const dialog = () => screen.queryByRole('dialog', { name: 'Reset focus period?' });
  const inDialog = (name: string) =>
    within(screen.getByRole('dialog')).getByRole('button', { name });
  /** The page's own Reset button, outside the dialog. */
  const pageReset = () =>
    screen
      .getAllByRole('button', { name: 'Reset', hidden: true })
      .find((b) => !b.closest('dialog')) as HTMLElement;

  function startAndRun(ms: number) {
    renderTimer();
    press('Start');
    runFor(ms);
  }

  it('Reset on running opens "Reset focus period?" with Cancel focused; confirm → idle 25:00 (AC-03)', () => {
    startAndRun(60_010);
    fireEvent.click(pageReset());
    expect(dialog()).toBeInTheDocument();
    expect(within(dialog()!).getByText('The timer goes back to 25:00.')).toBeInTheDocument();
    expect(inDialog('Cancel')).toHaveFocus();
    fireEvent.click(inDialog('Reset'));
    expect(dialog()).not.toBeInTheDocument();
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(button('Start')).toBeEnabled();
  });

  it('Reset on a period paused at 25:00 opens the question; confirm → idle (AC-03)', () => {
    renderTimer();
    press('Start');
    act(() => vi.setSystemTime(T0 + 600));
    press('Pause');
    expect(screen.getByText('25:00')).toBeInTheDocument();
    fireEvent.click(pageReset());
    expect(dialog()).toBeInTheDocument();
    fireEvent.click(inDialog('Reset'));
    expect(status()).toBeEmptyDOMElement();
    expect(button('Start')).toBeEnabled();
  });

  it('Cancel on running → unchanged, the countdown kept running behind it, focus back on Reset (AC-04)', () => {
    startAndRun(60_010); // 24:00
    fireEvent.click(pageReset());
    runFor(3000);
    expect(screen.getByText('23:57')).toBeInTheDocument();
    expect(dialog()).toBeInTheDocument();
    fireEvent.click(inDialog('Cancel'));
    expect(dialog()).not.toBeInTheDocument();
    expect(status()).toHaveTextContent('Running');
    expect(pageReset()).toHaveFocus();
    runFor(1000);
    expect(screen.getByText('23:56')).toBeInTheDocument();
  });

  it('Esc on paused → unchanged remaining time, focus back on Reset (AC-04)', () => {
    startAndRun(LENGTH - 754_000 + 10); // 12:34
    press('Pause');
    fireEvent.click(pageReset());
    act(() => {
      screen.getByRole('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
    });
    expect(dialog()).not.toBeInTheDocument();
    expect(status()).toHaveTextContent('Paused');
    expect(screen.getByText('12:34')).toBeInTheDocument();
    expect(pageReset()).toHaveFocus();
  });

  it('a backdrop click declines (AC-04)', () => {
    startAndRun(10_010);
    fireEvent.click(pageReset());
    fireEvent.click(screen.getByRole('dialog'));
    expect(dialog()).not.toBeInTheDocument();
    expect(status()).toHaveTextContent('Running');
  });

  describe('finishing behind the open question (AC-05)', () => {
    function finishBehindDialog() {
      startAndRun(LENGTH - 3000 + 10); // 00:03
      fireEvent.click(pageReset());
      runFor(3500);
    }

    it('the question stays open with focus in it while 00:00 and "Focus finished" show behind', () => {
      finishBehindDialog();
      expect(dialog()).toBeInTheDocument();
      expect(screen.getByText('00:00')).toBeInTheDocument();
      expect(status()).toHaveTextContent(FINISHED_TEXT);
      expect(inDialog('Cancel')).toHaveFocus();
    });

    it('declining shows finished with focus on Reset', () => {
      finishBehindDialog();
      fireEvent.click(inDialog('Cancel'));
      expect(dialog()).not.toBeInTheDocument();
      expect(status()).toHaveTextContent(FINISHED_TEXT);
      expect(pageReset()).toHaveFocus();
    });

    it('Esc after finishing behind the question closes it: finished, focus on Reset', () => {
      finishBehindDialog();
      act(() => {
        screen.getByRole('dialog').dispatchEvent(new Event('cancel', { cancelable: true }));
      });
      expect(dialog()).not.toBeInTheDocument();
      expect(screen.getByText('00:00')).toBeInTheDocument();
      expect(status()).toHaveTextContent(FINISHED_TEXT);
      expect(button('Start')).toBeDisabled();
      expect(pageReset()).toHaveFocus();
    });

    it('confirming makes it idle at 25:00', () => {
      finishBehindDialog();
      fireEvent.click(inDialog('Reset'));
      expect(dialog()).not.toBeInTheDocument();
      expect(screen.getByText('25:00')).toBeInTheDocument();
      expect(button('Start')).toBeEnabled();
    });
  });

  it('a stale Reset shows finished with no question and focus on Reset; a second Reset → idle (AC-15)', () => {
    startAndRun(LENGTH - 4990); // 00:05
    act(() => vi.setSystemTime(T0 + LENGTH + 2000)); // end passed, no timer has run
    fireEvent.click(pageReset());
    expect(dialog()).not.toBeInTheDocument();
    expect(status()).toHaveTextContent(FINISHED_TEXT);
    expect(pageReset()).toHaveFocus();
    fireEvent.click(pageReset());
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(dialog()).not.toBeInTheDocument();
  });
});

describe('FocusTimer — clock jumps on the rendered timer (AC-10)', () => {
  const shown = () => screen.getByText(/^\d\d:\d\d$/).textContent;
  /** A return signal (window focus) makes the hook read the clock at once. */
  const notice = () =>
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

  function runningAt12() {
    renderTimer();
    press('Start');
    runFor(LENGTH - 720_000 + 10); // 12:00 left
    expect(shown()).toBe('12:00');
  }

  it.each([
    ['10 s', 10_000],
    ['2 h', 2 * 3_600_000],
  ])('a %s backward jump never adds time: still 12:00, then 11:59 a second later', (_, back) => {
    runningAt12();
    act(() => vi.setSystemTime(Date.now() - back));
    notice();
    expect(shown()).toBe('12:00');
    runFor(1000);
    expect(shown()).toBe('11:59');
    expect(status()).toHaveTextContent('Running');
  });

  it('a backward jump nobody notices loses at most a second and never shows more than 12:00', () => {
    runningAt12();
    act(() => vi.setSystemTime(Date.now() - 2 * 3_600_000));
    const seen: string[] = [];
    for (let i = 0; i < 8; i++) {
      act(() => {
        vi.advanceTimersByTime(250);
      });
      seen.push(shown()!);
    }
    expect(seen.every((v) => v === '12:00' || v === '11:59')).toBe(true);
    expect(seen.at(-1)).toBe('11:59'); // counting again within 2 s of the jump
  });

  it('a forward jump not past the end shows less time left, never below 00:00', () => {
    runningAt12();
    act(() => vi.setSystemTime(Date.now() + 5 * 60_000));
    notice();
    expect(shown()).toBe('07:00');
    expect(status()).toHaveTextContent('Running');
    runFor(1000);
    expect(shown()).toBe('06:59');
  });

  it('a forward jump past the end finishes the period: 00:00, finished message, focus on Reset', () => {
    runningAt12();
    act(() => vi.setSystemTime(Date.now() + 13 * 60_000));
    notice();
    expect(shown()).toBe('00:00');
    expect(status()).toHaveTextContent(FINISHED_TEXT);
    expect(button('Reset')).toHaveFocus();
  });

  it('a forward jump past the end is caught by the next timer even without a return signal', () => {
    runningAt12();
    act(() => vi.setSystemTime(Date.now() + 3_600_000));
    runFor(1000);
    expect(shown()).toBe('00:00');
    expect(status()).toHaveTextContent(FINISHED_TEXT);
  });
});

describe('FocusTimer — focus follows the replaced control (spec §6 keyboard, QG-3)', () => {
  /** Press like a keyboard or mouse user: the control has focus when it is activated. */
  const activate = (b: HTMLElement) => {
    b.focus();
    fireEvent.click(b);
  };
  const activateNamed = (name: string) => {
    const b = button(name);
    if (!b) throw new Error(`no ${name} button`);
    activate(b);
  };
  const pageReset = () =>
    screen
      .getAllByRole('button', { name: 'Reset', hidden: true })
      .find((b) => !b.closest('dialog')) as HTMLElement;

  it('does not move focus on first render', () => {
    renderTimer();
    expect(document.body).toHaveFocus();
  });

  it('Start → focus on Pause; Pause → focus on Resume; Resume → focus on Pause', () => {
    renderTimer();
    activateNamed('Start');
    expect(button('Pause')).toHaveFocus();
    act(() => vi.setSystemTime(Date.now() + 600));
    activateNamed('Pause');
    expect(status()).toHaveTextContent('Paused');
    expect(button('Resume')).toHaveFocus();
    activateNamed('Resume');
    expect(status()).toHaveTextContent('Running');
    expect(button('Pause')).toHaveFocus();
  });

  it('a Pause ignored by the 500 ms guard keeps focus on Pause', () => {
    renderTimer();
    activateNamed('Start');
    act(() => vi.setSystemTime(Date.now() + 200));
    activateNamed('Pause');
    expect(status()).toHaveTextContent('Running');
    expect(button('Pause')).toHaveFocus();
  });

  it('confirming the reset question → idle with focus on Start', () => {
    renderTimer();
    activateNamed('Start');
    runFor(10_010);
    activate(pageReset());
    activate(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset' }));
    expect(screen.getByText('25:00')).toBeInTheDocument();
    expect(button('Start')).toHaveFocus();
  });

  it('Reset on finished → idle with focus on Start', () => {
    renderTimer();
    activateNamed('Start');
    runFor(LENGTH + 10);
    expect(pageReset()).toHaveFocus();
    activate(pageReset());
    expect(status()).toBeEmptyDOMElement();
    expect(button('Start')).toHaveFocus();
  });

  it('declining still returns focus to Reset, and finishing still focuses Reset', () => {
    renderTimer();
    activateNamed('Start');
    runFor(LENGTH - 3000 + 10);
    activate(pageReset());
    activate(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(pageReset()).toHaveFocus();
    runFor(3500);
    expect(status()).toHaveTextContent(FINISHED_TEXT);
    expect(pageReset()).toHaveFocus();
  });
});

describe('FocusTimer — reset question text follows lengthMs', () => {
  it('a 10-minute period asks to go back to 10:00', () => {
    render(<FocusTimer lengthMs={10 * 60_000} />);
    expect(screen.getByText('10:00')).toBeInTheDocument();
    press('Start');
    runFor(5010);
    fireEvent.click(
      screen
        .getAllByRole('button', { name: 'Reset', hidden: true })
        .find((b) => !b.closest('dialog')) as HTMLElement,
    );
    const question = screen.getByRole('dialog', { name: 'Reset focus period?' });
    expect(within(question).getByText('The timer goes back to 10:00.')).toBeInTheDocument();
    expect(question).toHaveAccessibleDescription('The timer goes back to 10:00.');
  });
});
