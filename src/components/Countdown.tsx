import * as React from 'react';
import { cn } from '../lib/utils';

interface CountdownProps {
  targetDate: string;
  label: string;
  className?: string;
}

function computeRemaining(targetMs: number) {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { diff, days, hours, minutes, seconds };
}

export function Countdown({ targetDate, label, className }: CountdownProps) {
  const targetMs = React.useMemo(() => new Date(targetDate).getTime(), [targetDate]);
  const [rem, setRem] = React.useState(() =>
    Number.isFinite(targetMs) ? computeRemaining(targetMs) : null
  );

  React.useEffect(() => {
    if (!Number.isFinite(targetMs)) return;
    setRem(computeRemaining(targetMs));
    const id = window.setInterval(() => {
      setRem(computeRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(id);
  }, [targetMs]);

  if (!rem) return null;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="text-xs text-[#94A0B4]">{label}</div>
      {rem.diff <= 0 ? (
        <div className="text-sm font-medium text-[#6B7689]">Deadline reached</div>
      ) : (
        <div className="grid grid-cols-4 gap-2 max-w-xs">
          {[
            ['Days', rem.days],
            ['Hours', rem.hours],
            ['Min', rem.minutes],
            ['Sec', rem.seconds],
          ].map(([unit, value]) => (
            <div
              key={String(unit)}
              className="rounded-lg bg-[#090C10] border border-white/[0.08] px-2.5 py-2 text-center"
            >
              <div className="font-mono tabular-nums text-lg font-semibold text-[#A3E635]">
                {String(value).padStart(2, '0')}
              </div>
              <div className="text-[10px] text-[#6B7689]">{unit}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
