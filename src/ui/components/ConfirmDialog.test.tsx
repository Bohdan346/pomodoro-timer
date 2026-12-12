import { fireEvent, render, screen, within } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog.tsx';

function Harness({
  open,
  onConfirm = () => {},
  onCancel = () => {},
}: {
  open: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}) {
  const resetRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={resetRef}>Reset</button>
      <ConfirmDialog
        open={open}
        title="Reset focus period?"
        body="The timer goes back to 25:00."
        confirmLabel="Reset"
        cancelLabel="Cancel"
        onConfirm={onConfirm}
        onCancel={onCancel}
        returnFocusRef={resetRef}
      />
    </>
  );
}

const dialog = () => screen.getByRole('dialog', { name: 'Reset focus period?' });

describe('ConfirmDialog', () => {
  it('is closed and hidden while open is false', () => {
    render(<Harness open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('open shows the title, body, Cancel then the confirm button, with focus on Cancel', () => {
    render(<Harness open />);
    const d = dialog();
    expect(d).toHaveAttribute('open');
    expect(within(d).getByText('The timer goes back to 25:00.')).toBeInTheDocument();
    const buttons = within(d).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Cancel', 'Reset']);
    expect(within(d).getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('Cancel calls onCancel', () => {
    const onCancel = vi.fn();
    render(<Harness open onCancel={onCancel} />);
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('the cancel event (Esc) calls onCancel and does not let the browser close the dialog', () => {
    const onCancel = vi.fn();
    render(<Harness open onCancel={onCancel} />);
    const event = new Event('cancel', { cancelable: true });
    dialog().dispatchEvent(event);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    expect(dialog()).toHaveAttribute('open');
  });

  it('a backdrop click calls onCancel, a click inside the box does not', () => {
    const onCancel = vi.fn();
    render(<Harness open onCancel={onCancel} />);
    fireEvent.click(within(dialog()).getByText('The timer goes back to 25:00.'));
    expect(onCancel).not.toHaveBeenCalled();
    fireEvent.click(dialog());
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('the confirm button calls onConfirm', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<Harness open onConfirm={onConfirm} onCancel={onCancel} />);
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Reset' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('stays open with focus inside across re-renders (AC-05)', () => {
    const { rerender } = render(<Harness open />);
    rerender(<Harness open />);
    expect(dialog()).toHaveAttribute('open');
    expect(within(dialog()).getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('on close, focus goes to the returnFocus element', () => {
    const { rerender } = render(<Harness open />);
    rerender(<Harness open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset' })).toHaveFocus();
  });
});
