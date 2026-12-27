import * as React from 'react';
import { Code2 } from 'lucide-react';
import { cn } from '../lib/utils';

export function isCustomImageUrl(src?: string): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  // Exclude removed legacy AI-generated asset paths even if still present in saved database records.
  if (trimmed.includes('/src/assets/images/')) return false;
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/assets/');
}

interface MediaFrameProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  aspectClassName?: string;
  overlayClassName?: string;
}

/**
 * Displays real custom images when provided; otherwise renders a clean
 * obsidian architectural grid fallback without any AI-generated photography.
 */
export function MediaFrame({
  src,
  alt,
  className,
  imgClassName,
  aspectClassName = 'aspect-[4/3]',
  overlayClassName,
}: MediaFrameProps) {
  const [failed, setFailed] = React.useState(false);
  const usableSrc = isCustomImageUrl(src) ? src!.trim() : '';

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[#0E1218] bg-check-grid-subtle rounded-lg',
        aspectClassName,
        className
      )}
    >
      {usableSrc && !failed ? (
        <img
          src={usableSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn('w-full h-full object-cover', imgClassName)}
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="w-full h-full flex flex-col items-center justify-center gap-2.5 p-6 text-center bg-[radial-gradient(circle_at_30%_20%,rgba(163,230,53,0.08),transparent_62%)]"
        >
          <Code2 className="w-7 h-7 text-[#A3E635]/70" aria-hidden="true" />
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#94A0B4] max-w-[220px]">
            {alt}
          </span>
        </div>
      )}
      {overlayClassName && <div className={cn('absolute inset-0 pointer-events-none', overlayClassName)} />}
    </div>
  );
}
