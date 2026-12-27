import { parseVideoSource } from '../lib/videoUtils';
import { cn } from '../lib/utils';

interface VideoPlayerProps {
  url: string;
  title?: string;
  className?: string;
  poster?: string;
}

export function VideoPlayer({ url, title = 'Video', className, poster }: VideoPlayerProps) {
  const source = parseVideoSource(url);

  if (source.kind === 'invalid') {
    return null;
  }

  return (
    <div
      className={cn(
        'relative w-full aspect-video overflow-hidden rounded-xl bg-[#05080D] border border-white/[0.12] shadow-xl',
        className
      )}
    >
      {source.kind === 'direct' ? (
        <video
          src={source.src}
          controls
          playsInline
          preload="metadata"
          poster={poster}
          aria-label={title}
          className="w-full h-full object-contain bg-black"
        >
          Your browser does not support embedded video playback.
        </video>
      ) : (
        <iframe
          src={source.embedUrl}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0"
        />
      )}
    </div>
  );
}
