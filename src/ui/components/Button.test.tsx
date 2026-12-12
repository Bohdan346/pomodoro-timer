import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button.tsx';

describe('Button', () => {
  it.each(['primary', 'secondary'] as const)(
    'renders a native button for variant %s',
    (variant) => {
      render(<Button variant={variant}>Start</Button>);
      const button = screen.getByRole('button', { name: 'Start' });
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveClass(variant);
    },
  );

  it('calls onClick when pressed and forwards its ref', async () => {
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button variant="primary" onClick={onClick} ref={ref}>
        Start
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Start' }));
  });

  it('a disabled Button is announced as disabled, ignores clicks and is skipped by Tab (AC-07)', async () => {
    const onClick = vi.fn();
    render(
      <>
        <Button variant="primary" disabled onClick={onClick}>
          Start
        </Button>
        <Button variant="secondary">Reset</Button>
      </>,
    );
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toBeDisabled();
    await userEvent.click(start);
    expect(onClick).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Reset' })).toHaveFocus();
  });
});
