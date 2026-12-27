import { cn } from '../lib/utils';

const DEFAULT_ITEMS = [
  'HACKATHONS',
  'FIND YOUR LEVEL',
  'VIBE CODING',
  'BUILDER COURSES',
  'PLAY FLAPPY BOT',
  'VIDEO TUTORIALS',
  'AI TUTOR',
  'SHIP REAL PRODUCTS',
  'LIVE SPRINTS',
  'MENTORSHIP',
  'BUILDER SHOWCASE',
  'VERIFIED CERTIFICATES',
];

interface MarqueeStripProps {
  items?: string[];
  className?: string;
}

export function MarqueeStrip({ items = DEFAULT_ITEMS, className }: MarqueeStripProps) {
  // Duplicate items twice inside a max-content flex track so translate3d(-50%) loops seamlessly.
  const loopItems = [...items, ...items];

  return (
    <div
      className={cn(
        'marquee-container relative w-full overflow-hidden border-y border-white/[0.08] bg-[#090C10] py-4 select-none',
        className
      )}
      aria-label="Platform highlights ticker"
    >
      {/* Subtle edge fade matching reference dark aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28 bg-gradient-to-r from-[#090C10] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28 bg-gradient-to-l from-[#090C10] to-transparent"
      />

      <div className="marquee-track items-center">
        {loopItems.map((item, idx) => (
          <div
            key={`${item}-${idx}`}
            aria-hidden={idx >= items.length}
            className="flex items-center shrink-0"
          >
            <span className="font-mono text-[11px] sm:text-xs font-medium tracking-[0.22em] text-[#CBD5E1] whitespace-nowrap">
              {item}
            </span>
            <span
              aria-hidden="true"
              className="mx-6 sm:mx-8 text-[9px] text-[#A3E635]/65"
            >
              ◆
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
