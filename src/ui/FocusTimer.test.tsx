import { act, fireEvent, render, screen } from '@testing-library/react';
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
