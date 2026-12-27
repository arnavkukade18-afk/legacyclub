import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl bg-[#0E1218] border border-white/[0.08] card-interactive',
        className
      )}
      {...props}
    />
  );
}

interface AccordionItemProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export function AccordionItem({ title, children, defaultOpen = false }: AccordionItemProps) {
  const [open, setOpen] = React.useState(defaultOpen);

  return (
    <div className="border-b border-white/[0.08]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full py-5 flex items-center justify-between gap-4 text-left text-base font-medium text-[#F8FAFC] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3E635] rounded"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            'w-5 h-5 text-[#94A0B4] shrink-0 transition-transform duration-150',
            open && 'rotate-180 text-[#A3E635]'
          )}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="pb-5 pr-8 text-sm leading-relaxed text-[#94A0B4]">
          {children}
        </div>
      )}
    </div>
  );
}
