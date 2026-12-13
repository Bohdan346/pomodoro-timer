import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App, FOCUS_LENGTH_MS } from './App.tsx';

describe('App', () => {
  it('uses a 25-minute focus length', () => {
    expect(FOCUS_LENGTH_MS).toBe(1_500_000);
  });

  it('opens on the focus timer, idle at 25:00 with Start (AC-13)', () => {
    render(<App />);
    expect(screen.getByRole('main')).toContainElement(screen.getByText('25:00'));
    expect(screen.getByRole('button', { name: 'Start' })).toBeEnabled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
