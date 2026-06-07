import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  showLabel?: boolean;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, max = 100, showLabel, variant = 'default', ...props }, ref) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    const variants = {
      default: 'bg-gradient-to-r from-primary-600 to-primary-800',
      success: 'bg-gradient-to-r from-success-500 to-success-700',
      warning: 'bg-gradient-to-r from-warning-500 to-warning-700',
      danger: 'bg-gradient-to-r from-danger-500 to-danger-700',
    };

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <div className="flex items-center justify-between mb-1">
          {showLabel && (
            <span className="text-xs text-neutral-500">
              {value}/{max}
            </span>
          )}
          {showLabel && (
            <span className="text-xs font-medium text-neutral-700">
              {percentage.toFixed(0)}%
            </span>
          )}
        </div>
        <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500 ease-out', variants[variant])}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  }
);

Progress.displayName = 'Progress';
