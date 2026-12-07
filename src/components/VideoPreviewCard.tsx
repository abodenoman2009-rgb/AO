import React, { useEffect, useState } from 'react';
import { AlertCircle, Film, Play, Upload, X } from 'lucide-react';
import { formatTime } from '../audio/math';
import {
  formatFileSize,
  formatMediaTypeLabel,
  LARGE_VIDEO_WARNING_BYTES,
  MEDIA_FILE_ACCEPT,
} from '../audio/mediaImport';

export interface SelectedVideoState {
  file: File;
  url: string;
  mimeType: string;
  extension: string;
}

interface VideoPreviewCardProps {
  video: SelectedVideoState;
  processing: boolean;
  errorMessage: string;
  onStartProcessing: () => void;
  onReplaceFile: (file: File) => void;
  onCancel: () => void;
}

export const VideoPreviewCard: React.FC<VideoPreviewCardProps> = ({
  video,
  processing,
  errorMessage,
  onStartProcessing,
  onReplaceFile,
  onCancel,
}) => {
  const [durationSec, setDurationSec] = useState<number | null>(null);
  const [previewPlaybackError, setPreviewPlaybackError] = useState(false);

  useEffect(() => {
    setDurationSec(null);
    setPreviewPlaybackError(false);
  }, [video.url]);

  const isLargeFile = video.file.size >= LARGE_VIDEO_WARNING_BYTES;
  const typeLabel = formatMediaTypeLabel(video.extension, video.mimeType);

  return (
    <section
      data-testid="video-preview-card"
      className="mx-auto mt-4 max-w-2xl rounded-[22px] border border-[var(--line)] bg-[var(--pan)] p-5 sm:p-7"
      aria-label="معاينة الفيديو المختار"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--pan2)] text-[var(--acc)]">
            <Film className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[1.08rem] font-extrabold text-[var(--ink)]">
              معاينة الفيديو المختار
            </h1>
            <p className="text-xs text-[var(--mut)]">
              تحقق من الفيديو ثم ابدأ المعالجة لاستيراد الصوت إلى الاستوديو
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={processing}
          aria-label="إغلاق المعاينة"
          data-testid="video-preview-close"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--pan2)] text-[var(--ink)] transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)] bg-black">
        {previewPlaybackError ? (
          <div
            className="flex min-h-[180px] flex-col items-center justify-center gap-2 bg-[var(--pan2)] p-5 text-center"
            role="alert"
            data-testid="video-preview-playback-error"
          >
            <AlertCircle className="h-7 w-7 text-[var(--acc2)]" aria-hidden="true" />
            <p className="text-sm font-bold text-[var(--ink)]">
              تعذر عرض معاينة الفيديو في هذا المتصفح
            </p>
            <p className="max-w-md text-xs text-[var(--mut)]">
              قد يكون ترميز الفيديو غير مدعوم للمعاينة المباشرة على هذا الجهاز. يمكنك تجربة بدء المعالجة أو اختيار فيديو بصيغة MP4 أو MOV.
            </p>
          </div>
        ) : (
          <video
            key={video.url}
            src={video.url}
            controls
            playsInline
            preload="metadata"
            data-testid="video-preview-player"
            className="max-h-[340px] w-full bg-black object-contain"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) {
                setDurationSec(dur);
              }
            }}
            onError={() => {
              setPreviewPlaybackError(true);
            }}
          />
        )}
      </div>

      <dl
        className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-[var(--line)] bg-[var(--pan2)] p-3.5 text-sm sm:grid-cols-3"
        data-testid="video-file-meta"
      >
        <div className="min-w-0">
          <dt className="text-xs font-medium text-[var(--mut)]">اسم الفيديو</dt>
          <dd
            className="mt-0.5 truncate font-bold text-[var(--ink)]"
            title={video.file.name}
            data-testid="video-meta-name"
          >
            {video.file.name || 'فيديو مختار'}
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-[var(--mut)]">الحجم</dt>
          <dd
            className="mt-0.5 font-mono-tabular font-bold text-[var(--ink)]"
            data-testid="video-meta-size"
          >
            {formatFileSize(video.file.size)}
            {durationSec !== null ? ` · ${formatTime(durationSec)}` : ''}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium text-[var(--mut)]">النوع</dt>
          <dd
            className="mt-0.5 truncate font-mono-tabular font-bold text-[var(--ink)]"
            dir="ltr"
            title={typeLabel}
            data-testid="video-meta-type"
          >
            {typeLabel}
          </dd>
        </div>
      </dl>

      {isLargeFile && !errorMessage ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--pan2)] px-3.5 py-2.5 text-xs font-medium text-[var(--mut)]"
        >
          حجم الفيديو كبير نسبياً؛ قد تستغرق عملية استخراج الصوت بضع ثوانٍ إضافية حسب ذاكرة الجهاز.
        </p>
      ) : null}

      {errorMessage ? (
        <p
          role="alert"
          data-testid="video-preview-error"
          className="mt-3 rounded-xl border border-[var(--acc2)]/40 bg-[var(--pan2)] px-3.5 py-2.5 text-sm font-bold text-[var(--acc2)]"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onStartProcessing}
          disabled={processing}
          data-testid="start-video-processing-btn"
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--acc)] px-6 py-2.5 text-[0.95rem] font-bold text-[var(--on)] transition-opacity hover:opacity-95 disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-[var(--acc2)] focus-visible:outline-offset-2 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          <span>{processing ? 'جارٍ معالجة الفيديو...' : 'بدء المعالجة'}</span>
        </button>

        <div className="relative inline-flex shrink-0 rounded-xl focus-within:outline-3 focus-within:outline-[var(--acc2)] focus-within:outline-offset-2">
          <button
            type="button"
            tabIndex={-1}
            disabled={processing}
            className="pointer-events-none inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--pan2)] px-5 py-2.5 text-[0.95rem] font-bold text-[var(--ink)] transition-opacity whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>اختيار فيديو آخر</span>
          </button>
          <input
            type="file"
            accept={MEDIA_FILE_ACCEPT}
            disabled={processing}
            aria-label="اختيار فيديو آخر"
            title=""
            data-testid="replace-video-input"
            className="absolute inset-0 z-10 h-full w-full cursor-pointer rounded-xl opacity-0 text-[16px] disabled:cursor-not-allowed"
            onClick={(e) => {
              e.currentTarget.value = '';
            }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onReplaceFile(file);
              }
            }}
          />
        </div>
      </div>
    </section>
  );
};
