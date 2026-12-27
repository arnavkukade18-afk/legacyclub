import * as React from 'react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap shrink-0 rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090C10] disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

    const variants = {
      primary:
        'bg-[#A3E635] text-[#090C10] hover:bg-[#BEF264] active:scale-[0.98]',
      secondary:
        'bg-[#141923] text-[#F8FAFC] border border-white/[0.1] hover:bg-[#1C2330] hover:border-white/20',
      outline:
        'bg-transparent text-[#F8FAFC] border border-white/16 hover:bg-white/[0.05] hover:border-white/28',
      ghost:
        'bg-transparent text-[#94A0B4] hover:text-white hover:bg-white/[0.05]',
    };

    const sizes = {
      sm: 'px-3.5 py-2 text-xs min-h-[36px]',
      md: 'px-5 py-2.5 text-sm min-h-[42px]',
      lg: 'px-6 py-3 text-sm sm:text-base min-h-[46px]',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';
