import * as React from 'react';
import { cn } from '../../lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full min-h-[44px] rounded-lg bg-[#0E1218] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#6B7689] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] focus-visible:border-transparent disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full min-h-[120px] rounded-lg bg-[#0E1218] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#6B7689] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] focus-visible:border-transparent disabled:opacity-50 resize-y',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'w-full min-h-[44px] rounded-lg bg-[#0E1218] border border-white/[0.1] px-3.5 py-2.5 text-sm text-[#F8FAFC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] focus-visible:border-transparent disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-sm font-medium text-[#E2E8F0] mb-1.5', className)}
      {...props}
    />
  );
}
