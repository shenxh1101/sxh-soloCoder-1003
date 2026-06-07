import * as React from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: string;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, checked, onChange, onCheckedChange, disabled, indeterminate, ...props }, ref) => {
    const checkboxId = id || React.useId();
    const internalRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
      if (internalRef.current) {
        internalRef.current.indeterminate = indeterminate || false;
      }
    }, [indeterminate]);

    return (
      <label
        htmlFor={checkboxId}
        className={cn(
          'inline-flex items-center gap-2 cursor-pointer',
          disabled && 'opacity-50 cursor-not-allowed',
          className
        )}
      >
        <div className="relative">
          <input
            ref={(el) => {
              internalRef.current = el;
              if (typeof ref === 'function') ref(el);
              else if (ref) ref.current = el;
            }}
            id={checkboxId}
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
          <div
            className={cn(
              'w-5 h-5 border-2 rounded transition-all duration-200 flex items-center justify-center',
              checked || indeterminate
                ? 'bg-primary-600 border-primary-600'
                : 'bg-white border-neutral-300 hover:border-primary-400'
            )}
          >
            {checked && !indeterminate && (
              <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
            )}
            {indeterminate && (
              <div className="w-3 h-0.5 bg-white rounded" />
            )}
          </div>
        </div>
        {label && <span className="text-sm text-neutral-700">{label}</span>}
      </label>
    );
  }
);

Checkbox.displayName = 'Checkbox';
