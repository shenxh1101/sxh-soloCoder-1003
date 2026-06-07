import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: string;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, label, id, checked, onChange, onCheckedChange, disabled, ...props }, ref) => {
    const switchId = id || React.useId();

    return (
      <label
        htmlFor={switchId}
        className={cn(
          'inline-flex items-center gap-3 cursor-pointer',
          disabled && 'opacity-50 cursor-not-allowed',
          className
        )}
      >
        <div className="relative">
          <input
            ref={ref}
            id={switchId}
            type="checkbox"
            checked={checked}
            onChange={(e) => {
              onChange?.(e);
              onCheckedChange?.(e.target.checked);
            }}
            disabled={disabled}
            className="sr-only peer"
            {...props}
          />
          <div className="w-11 h-6 bg-neutral-200 rounded-full peer-checked:bg-primary-600 transition-colors duration-200" />
          <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 peer-checked:translate-x-5" />
        </div>
        {label && <span className="text-sm text-neutral-700">{label}</span>}
      </label>
    );
  }
);

Switch.displayName = 'Switch';
