import * as React from 'react';
import { cn } from '@/lib/utils';
import type { Severity, ResultStatus, TaskStatus } from '@/types';
import { getSeverityLabel, getStatusLabel, getTaskStatusLabel } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'critical' | 'warning' | 'info' | 'success' | 'neutral';
  size?: 'sm' | 'md';
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', ...props }, ref) => {
    const variants = {
      default: 'bg-primary-100 text-primary-700',
      secondary: 'bg-secondary-100 text-secondary-700',
      critical: 'bg-danger-100 text-danger-600',
      warning: 'bg-warning-100 text-warning-600',
      info: 'bg-info-100 text-info-600',
      success: 'bg-success-100 text-success-600',
      neutral: 'bg-neutral-100 text-neutral-600',
    };

    const sizes = {
      sm: 'px-2 py-0.5 text-[10px]',
      md: 'px-2.5 py-1 text-xs',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1 rounded-full font-medium',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

Badge.displayName = 'Badge';

export function SeverityBadge({ severity, size = 'md' }: { severity: Severity; size?: BadgeProps['size'] }) {
  const variantMap: Record<Severity, BadgeProps['variant']> = {
    critical: 'critical',
    warning: 'warning',
    info: 'info',
    pass: 'success',
  };

  return (
    <Badge variant={variantMap[severity]} size={size}>
      {getSeverityLabel(severity)}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: ResultStatus }) {
  const variantMap: Record<ResultStatus, BadgeProps['variant']> = {
    pending: 'warning',
    confirmed: 'info',
    resolved: 'success',
    ignored: 'neutral',
  };

  return (
    <Badge variant={variantMap[status]}>
      {getStatusLabel(status)}
    </Badge>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const variantMap: Record<TaskStatus, BadgeProps['variant']> = {
    draft: 'neutral',
    checking: 'info',
    completed: 'success',
  };

  return (
    <Badge variant={variantMap[status]}>
      {getTaskStatusLabel(status)}
    </Badge>
  );
}
