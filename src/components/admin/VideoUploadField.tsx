import * as React from 'react';
import { Film, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { uploadVideoToStorage, MAX_VIDEO_SIZE_MB } from '../../lib/videoUtils';
import { Button } from '../ui/button';
import { Input, Label } from '../ui/input';
import { VideoPlayer } from '../VideoPlayer';

interface VideoUploadFieldProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  folder: 'hero' | 'tutorials' | 'guides';
  helperText?: string;
  showPreview?: boolean;
}

export function VideoUploadField({
  label = 'Video File or URL',
  value,
  onChange,
  folder,
  helperText,
  showPreview = true,
}: VideoUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [error, setError] = React.useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setProgress(0);
    setUploading(true);
    try {
      const downloadUrl = await uploadVideoToStorage(file, folder, (pct) => setProgress(pct));
      onChange(downloadUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload video.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="mb-0">{label}</Label>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setError('');
            }}
            className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Remove video
          </button>
        )}
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className="rounded-xl border border-dashed border-white/20 bg-[#090C10] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#38BDF8]/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#38BDF8]/12 border border-[#38BDF8]/30 text-[#38BDF8] flex items-center justify-center shrink-0">
            {uploading ? (
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : (
              <UploadCloud className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-white">
              {uploading ? `Uploading video... ${progress}%` : 'Upload video file (MP4, WebM, MOV)'}
            </div>
            <div className="text-xs text-[#6B7689]">
              Drag & drop or choose a file up to {MAX_VIDEO_SIZE_MB} MB
            </div>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/ogg,.mp4,.webm,.mov,.m4v"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="hidden"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="shrink-0"
        >
          <Film className="w-4 h-4" aria-hidden="true" />
          {uploading ? 'Uploading...' : 'Choose Video'}
        </Button>
      </div>

      {uploading && (
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#38BDF8] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-200 leading-relaxed">
          {error}
        </div>
      )}

      {/* Or paste URL */}
      <div className="space-y-1.5">
        <Input
          type="url"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (error) setError('');
          }}
          placeholder="Or paste YouTube, Vimeo, Loom, or direct .mp4 URL..."
          className="font-mono text-xs"
        />
        {helperText && <p className="text-xs text-[#6B7689]">{helperText}</p>}
      </div>

      {showPreview && value.trim() && (
        <div className="pt-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B7689] mb-2">
            Live Video Preview
          </div>
          <VideoPlayer url={value} title={label} />
        </div>
      )}
    </div>
  );
}
