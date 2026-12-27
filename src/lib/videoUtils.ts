import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';

export type ParsedVideoSource =
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'vimeo'; embedUrl: string }
  | { kind: 'loom'; embedUrl: string }
  | { kind: 'direct'; src: string }
  | { kind: 'invalid'; src: '' };

const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-m4v',
]);

export const MAX_VIDEO_SIZE_MB = 150;

export function isSafeVideoUrl(raw: string): boolean {
  const url = raw.trim();
  if (!url) return false;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseVideoSource(raw: string): ParsedVideoSource {
  const url = raw.trim();
  if (!isSafeVideoUrl(url)) {
    return { kind: 'invalid', src: '' };
  }

  // Relative or direct video stream
  if (url.startsWith('/')) {
    return { kind: 'direct', src: url };
  }

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    // YouTube watch / short / embed / youtu.be
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        };
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${vParam}?rel=0`,
        };
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
        if (/^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])) {
          return {
            kind: 'youtube',
            embedUrl: `https://www.youtube-nocookie.com/embed/${parts[1]}?rel=0`,
          };
        }
      }
    }

    // Vimeo
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const id = [...parts].reverse().find((p) => /^\d+$/.test(p));
      if (id) {
        return {
          kind: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${id}`,
        };
      }
    }

    // Loom
    if (host === 'loom.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'share' || parts[0] === 'embed') && parts[1]) {
        return {
          kind: 'loom',
          embedUrl: `https://www.loom.com/embed/${parts[1]}`,
        };
      }
    }

    return { kind: 'direct', src: url };
  } catch {
    return { kind: 'invalid', src: '' };
  }
}

export function validateVideoFile(file: File): string | null {
  const isVideoMime = file.type ? ALLOWED_VIDEO_TYPES.has(file.type) || file.type.startsWith('video/') : false;
  const hasVideoExt = /\.(mp4|webm|mov|m4v|ogv|ogg)$/i.test(file.name);
  if (!isVideoMime && !hasVideoExt) {
    return 'Please select a valid video file (MP4, WebM, MOV, or OGG).';
  }
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb > MAX_VIDEO_SIZE_MB) {
    return `Video file is too large (${sizeMb.toFixed(1)} MB). Max size is ${MAX_VIDEO_SIZE_MB} MB.`;
  }
  return null;
}

export async function uploadVideoToStorage(
  file: File,
  folder: 'hero' | 'tutorials' | 'guides',
  onProgress?: (percent: number) => void
): Promise<string> {
  const validationError = validateVideoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const cleanName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(-80);
  const path = `videos/${folder}/${Date.now()}_${cleanName}`;
  const storageRef = ref(storage, path);

  const task = uploadBytesResumable(storageRef, file, {
    contentType: file.type || 'video/mp4',
  });

  return new Promise<string>((resolve, reject) => {
    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => {
        const code = (err as { code?: string })?.code || '';
        if (code === 'storage/unauthorized' || code === 'storage/unauthenticated') {
          reject(
            new Error(
              'Firebase Storage rejected the upload (permissions not enabled for your bucket yet). Enable Storage rules in Firebase Console, or paste a YouTube/Vimeo/MP4 link below.'
            )
          );
        } else if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
          reject(
            new Error(
              'Firebase Storage is not initialized for this project yet. You can paste any YouTube, Vimeo, Loom, or direct MP4 URL instead.'
            )
          );
        } else {
          reject(
            new Error(
              err.message ||
                'Video upload failed. You can also paste a YouTube, Vimeo, Loom, or direct MP4 URL.'
            )
          );
        }
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(
            err instanceof Error
              ? err
              : new Error('Uploaded video, but failed to read its download URL.')
          );
        }
      }
    );
  });
}
