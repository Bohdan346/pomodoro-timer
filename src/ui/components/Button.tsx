import type { ComponentPropsWithRef } from 'react';
import styles from './Button.module.css';

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant: 'primary' | 'secondary';
};

/** A native <button>. "Unavailable" is the native `disabled` attribute (focus-period SAD §5). */
export function Button({ variant, type = 'button', className, ...rest }: ButtonProps) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(' ');
  return <button type={type} className={classes} {...rest} />;
}
