import * as React from 'react';
import { cn } from '@/lib/utils';

interface TooltipContextType {
  open: boolean;
  setOpen: (open: boolean) => void;
  content: React.ReactNode;
  setContent: (content: React.ReactNode) => void;
  side: 'top' | 'bottom' | 'left' | 'right';
}

const TooltipContext = React.createContext<TooltipContextType | null>(null);

function useTooltipContext() {
  const context = React.useContext(TooltipContext);
  if (!context) {
    throw new Error('Tooltip components must be used within a Tooltip');
  }
  return context;
}

export interface TooltipProps {
  children: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
}

export function Tooltip({ children, defaultOpen = false, open, onOpenChange, delayDuration = 200 }: TooltipProps) {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const [content, setContent] = React.useState<React.ReactNode>(null);
  const [side, setSide] = React.useState<'top' | 'bottom' | 'left' | 'right'>('top');
  const timeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const setOpen = React.useCallback(
    (newOpen: boolean) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      if (newOpen && delayDuration > 0) {
        timeoutRef.current = setTimeout(() => {
          if (!isControlled) setInternalOpen(true);
          onOpenChange?.(true);
        }, delayDuration);
      } else {
        if (!isControlled) setInternalOpen(newOpen);
        onOpenChange?.(newOpen);
      }
    },
    [isControlled, delayDuration, onOpenChange]
  );

  React.useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <TooltipContext.Provider value={{ open: isOpen, setOpen, content, setContent, side }}>
      <div className="relative inline-block">{children}</div>
    </TooltipContext.Provider>
  );
}

export interface TooltipTriggerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  asChild?: boolean;
}

export const TooltipTrigger = React.forwardRef<HTMLDivElement, TooltipTriggerProps>(
  ({ children, className, ...props }, ref) => {
    const { setOpen } = useTooltipContext();
    return (
      <div
        ref={ref}
        className={cn('inline-block cursor-pointer', className)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        {...props}
      >
        {children}
      </div>
    );
  }
);
TooltipTrigger.displayName = 'TooltipTrigger';

export interface TooltipContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  sideOffset?: number;
}

export const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(
  ({ children, className, side = 'top', sideOffset = 8, ...props }, ref) => {
    const { open } = useTooltipContext();

    const sideClasses = {
      top: 'bottom-full left-1/2 -translate-x-1/2',
      bottom: 'top-full left-1/2 -translate-x-1/2',
      left: 'right-full top-1/2 -translate-y-1/2',
      right: 'left-full top-1/2 -translate-y-1/2',
    };

    const offsetClasses = {
      top: `mb-[${sideOffset}px]`,
      bottom: `mt-[${sideOffset}px]`,
      left: `mr-[${sideOffset}px]`,
      right: `ml-[${sideOffset}px]`,
    };

    const arrowClasses = {
      top: 'top-full left-1/2 -translate-x-1/2 border-t-neutral-800',
      bottom: 'bottom-full left-1/2 -translate-x-1/2 border-b-neutral-800',
      left: 'left-full top-1/2 -translate-y-1/2 border-l-neutral-800',
      right: 'right-full top-1/2 -translate-y-1/2 border-r-neutral-800',
    };

    if (!open) return null;

    return (
      <div
        ref={ref}
        role="tooltip"
        className={cn(
          'absolute z-50 px-2.5 py-1.5 text-xs font-medium text-white bg-neutral-800 rounded-md whitespace-nowrap animate-fade-in',
          sideClasses[side],
          offsetClasses[side],
          className
        )}
        {...props}
      >
        {children}
        <div className={cn('absolute border-4 border-transparent', arrowClasses[side])} />
      </div>
    );
  }
);
TooltipContent.displayName = 'TooltipContent';

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
