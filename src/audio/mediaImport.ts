export const MAX_IMPORT_FILE_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB
export const LARGE_VIDEO_WARNING_BYTES = 150 * 1024 * 1024; // 150 MB

export const SUPPORTED_VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm', '3gp'] as const;
export const SUPPORTED_AUDIO_EXTENSIONS = [
  'mp3',
  'wav',
  'm4a',
  'aac',
  'ogg',
  'oga',
  'opus',
  'flac',
  'weba',
  'aif',
  'aiff',
  'caf',
] as const;

export const MEDIA_FILE_ACCEPT =
  'audio/*,video/*,.mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,.mov,.m4v,.webm,.3gp';

const EXTENSION_MIME_MAP: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/opus',
  flac: 'audio/flac',
  weba: 'audio/webm',
  aif: 'audio/aiff',
  aiff: 'audio/aiff',
  caf: 'audio/x-caf',
};

const SUPPORTED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/x-m4v',
  'video/webm',
  'video/3gpp',
  'video/3gpp2',
]);

export type MediaClassification =
  | {
      ok: true;
      kind: 'audio' | 'video';
      mimeType: string;
      extension: string;
    }
  | {
      ok: false;
      reason: 'empty' | 'too_large' | 'unsupported';
      error: string;
    };

export function getFileExtension(fileName: string): string {
  const trimmed = (fileName || '').trim();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === trimmed.length - 1) return '';
  return trimmed.slice(lastDot + 1).toLowerCase();
}

export function inferMimeType(file: Pick<File, 'name' | 'type'>): string {
  const rawType = (file.type || '').trim().toLowerCase();
  if (rawType && rawType !== 'application/octet-stream') {
    return rawType;
  }
  const ext = getFileExtension(file.name);
  return EXTENSION_MIME_MAP[ext] ?? rawType;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 بايت';
  if (bytes < 1024) return `${Math.round(bytes)} بايت`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} كيلوبايت`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} ميجابايت`;
  const gb = mb / 1024;
  return `${gb.toFixed(2)} جيجابايت`;
}

export function formatMediaTypeLabel(extension: string, mimeType: string): string {
  const upperExt = extension ? extension.toUpperCase() : '';
  if (upperExt && mimeType) return `${upperExt} (${mimeType})`;
  if (upperExt) return upperExt;
  if (mimeType) return mimeType;
  return 'فيديو';
}

export function classifyMediaFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
  maxBytes = MAX_IMPORT_FILE_SIZE_BYTES,
): MediaClassification {
  if (!file || !Number.isFinite(file.size) || file.size <= 0) {
    return {
      ok: false,
      reason: 'empty',
      error: 'الملف المختار فارغ أو تعذر الوصول إليه. تأكد من تنزيله على جهازك ثم أعد المحاولة.',
    };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      reason: 'too_large',
      error: `حجم الملف كبير جداً (${formatFileSize(file.size)}). الحد الأقصى المدعوم هو ${formatFileSize(maxBytes)}.`,
    };
  }

  const ext = getFileExtension(file.name);
  const mime = inferMimeType(file);

  const isVideoExt = (SUPPORTED_VIDEO_EXTENSIONS as readonly string[]).includes(ext);
  const isAudioExt = (SUPPORTED_AUDIO_EXTENSIONS as readonly string[]).includes(ext);

  if (isVideoExt || SUPPORTED_VIDEO_MIMES.has(mime) || (!ext && mime.startsWith('video/'))) {
    return {
      ok: true,
      kind: 'video',
      mimeType: mime || EXTENSION_MIME_MAP[ext] || 'video/mp4',
      extension: ext || (mime === 'video/quicktime' ? 'mov' : 'mp4'),
    };
  }

  if (isAudioExt || mime.startsWith('audio/')) {
    return {
      ok: true,
      kind: 'audio',
      mimeType: mime || EXTENSION_MIME_MAP[ext] || 'audio/mpeg',
      extension: ext,
    };
  }

  const descriptor = ext ? `.${ext}` : mime || 'غير معروف';
  return {
    ok: false,
    reason: 'unsupported',
    error: `صيغة الملف غير مدعومة (${descriptor}). الصيغ المدعومة للفيديو: MP4 وMOV وM4V وWebM، وللصوت: MP3 وWAV وM4A وAAC وOGG.`,
  };
}

export function createPreviewObjectUrl(file: File, inferredMime: string): string {
  const needsMimeSlice =
    !file.type || file.type.trim().toLowerCase() === 'application/octet-stream';
  const blob = needsMimeSlice && inferredMime ? file.slice(0, file.size, inferredMime) : file;
  return URL.createObjectURL(blob);
}

export async function verifyFileReadable(file: File): Promise<boolean> {
  try {
    const sampleSize = Math.min(64, Math.max(1, file.size));
    const slice = file.slice(0, sampleSize);
    const buf = await slice.arrayBuffer();
    return buf.byteLength > 0;
  } catch {
    return false;
  }
}

export function decodeAudioBufferCompat(
  ctx: BaseAudioContext,
  arrayBuffer: ArrayBuffer,
): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      const maybePromise = ctx.decodeAudioData(
        arrayBuffer,
        (decoded) => resolve(decoded),
        (err) => reject(err ?? new Error('decodeAudioData failed')),
      );
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(resolve, reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function captureAudioViaVideoElement(
  file: File,
  mimeType: string,
  ctx: AudioContext,
): Promise<AudioBuffer> {
  const url = createPreviewObjectUrl(file, mimeType);
  const video = document.createElement('video');
  video.preload = 'auto';
  video.playsInline = true;
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject(new Error('Video element failed to load'));
      };
      const cleanup = () => {
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('error', onError);
      };
      video.addEventListener('loadedmetadata', onLoaded);
      video.addEventListener('error', onError);
    });

    const captureFn =
      (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream ??
      (video as HTMLVideoElement & { mozCaptureStream?: () => MediaStream }).mozCaptureStream;

    if (typeof captureFn !== 'function' || typeof MediaRecorder === 'undefined') {
      throw new Error('Browser does not support captureStream fallback');
    }

    const stream = captureFn.call(video);
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      throw new Error('NO_AUDIO_TRACK');
    }

    const audioStream = new MediaStream(audioTracks);
    const recorder = new MediaRecorder(audioStream);
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const recordedBlob = await new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => resolve(new Blob(chunks));
      recorder.onerror = () => reject(new Error('MediaRecorder error'));
      video.onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
      video.onerror = () => {
        if (recorder.state !== 'inactive') recorder.stop();
        reject(new Error('Video playback failed during extraction'));
      };
      recorder.start();
      video.play().catch((err) => {
        if (recorder.state !== 'inactive') recorder.stop();
        reject(err);
      });
    });

    const recordedBuf = await recordedBlob.arrayBuffer();
    return await decodeAudioBufferCompat(ctx, recordedBuf);
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function extractAudioFromVideoFile(
  file: File,
  mimeType: string,
  ctx: AudioContext,
): Promise<AudioBuffer> {
  const readable = await verifyFileReadable(file);
  if (!readable) {
    throw new Error('تعذر قراءة ملف الفيديو من الجهاز. تأكد من توفره محلياً ثم أعد المحاولة.');
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    return await decodeAudioBufferCompat(ctx, arrayBuffer);
  } catch (directErr) {
    // Fallback for browsers where decodeAudioData rejects a container that <video> can play
    try {
      return await captureAudioViaVideoElement(file, mimeType, ctx);
    } catch (fallbackErr) {
      if (fallbackErr instanceof Error && fallbackErr.message === 'NO_AUDIO_TRACK') {
        throw new Error('الفيديو المختار لا يحتوي على مسار صوتي قابل للمعالجة.');
      }
      if (
        directErr instanceof DOMException &&
        directErr.name === 'EncodingError'
      ) {
        throw new Error(
          'تعذر فك ترميز الصوت داخل هذا الفيديو في المتصفح الحالي. جرّب صيغة MP4 أو MOV بترميز صوت AAC.',
        );
      }
      throw new Error(
        'تعذر استخراج الصوت من الفيديو. قد يكون حجم الفيديو كبيراً على ذاكرة المتصفح أو ترميز الصوت غير مدعوم.',
      );
    }
  }
}
