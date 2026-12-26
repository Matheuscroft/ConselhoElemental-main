import React from 'react';
import { cn } from '@/lib/utils';

interface FitnessButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  /** `lg` is the tall target of the screens used in the middle of a workout. */
  size?: 'md' | 'lg';
}

/** The app's own button (botao-ceu.css), with the names the Training screens already ask for. */
export const FitnessButton = React.forwardRef<HTMLButtonElement, FitnessButtonProps>(
  ({ variant = 'primary', size = 'lg', className, type = 'button', ...props }, ref) => (
    <button ref={ref} type={type} className={cn('ds-botao', className)}
      data-tipo={variant === 'primary' ? 'primario' : 'secundario'} data-alto={size === 'lg' || undefined} {...props} />
  )
);
FitnessButton.displayName = 'FitnessButton';
