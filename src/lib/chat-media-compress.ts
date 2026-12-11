import { classifyAttachmentKind } from "@/lib/chat-message-payload";
import { isSupabaseEnvConfigured } from "@/lib/supabase-env";

export const CHAT_IMAGE_MAX_BYTES_SUPABASE = 5 * 1024 * 1024;
export const CHAT_IMAGE_MAX_BYTES_INLINE = 256 * 1024;
export const CHAT_VIDEO_MAX_BYTES = 25 * 1024 * 1024;
/** Offline / local-only video target after compression (IndexedDB). */
export const CHAT_VIDEO_OFFLINE_TARGET_BYTES = 8 * 1024 * 1024;
export const CHAT_MAX_IMAGE_DIMENSION = 1920;

export type ChatMediaPreparePhase = "image" | "gif" | "video" | "skip";

export interface PrepareChatMediaResult {
  file: File;
  phase: ChatMediaPreparePhase;
  optimized: boolean;
  statusLabel: string | null;
}

function imageTargetBytes(): number {
  return isSupabaseEnvConfigured()
    ? CHAT_IMAGE_MAX_BYTES_SUPABASE
    : CHAT_IMAGE_MAX_BYTES_INLINE;
}

function replaceExtension(name: string, extension: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  return `${base || "attachment"}.${extension}`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image for compression."));
    };
    img.src = url;
  });
}

function scaleDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  const longest = Math.max(width, height, 1);
  if (longest <= maxDimension) return { width, height };
  const ratio = maxDimension / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Image compression failed."));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

async function compressRasterImage(file: File, targetMaxBytes: number): Promise<File> {
  if (file.size <= targetMaxBytes) {
    return file;
  }

  const img = await loadImageFromFile(file);
  let dimensionCap = CHAT_MAX_IMAGE_DIMENSION;
  let quality = 0.88;

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const { width, height } = scaleDimensions(img.naturalWidth, img.naturalHeight, dimensionCap);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available for image compression.");
    ctx.drawImage(img, 0, 0, width, height);

    const prefersWebp =
      file.type === "image/webp" || file.name.toLowerCase().endsWith(".webp");
    const mime = prefersWebp ? "image/webp" : "image/jpeg";
    const blob = await canvasToBlob(canvas, mime, quality);
    if (blob.size <= targetMaxBytes) {
      const ext = mime === "image/webp" ? "webp" : "jpg";
      return new File([blob], replaceExtension(file.name, ext), {
        type: mime,
        lastModified: Date.now(),
      });
    }

    if (quality > 0.42) {
      quality -= 0.08;
    } else {
      dimensionCap = Math.max(400, Math.floor(dimensionCap * 0.8));
      quality = 0.78;
    }
  }

  const { width, height } = scaleDimensions(img.naturalWidth, img.naturalHeight, 560);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available for image compression.");
  ctx.drawImage(img, 0, 0, width, height);
  const blob = await canvasToBlob(canvas, "image/jpeg", 0.5);
  return new File([blob], replaceExtension(file.name, "jpg"), {
    type: "image/jpeg",
    lastModified: Date.now(),
  });
}

async function compressVideoFile(file: File, targetMaxBytes: number): Promise<File> {
  if (file.size <= targetMaxBytes) return file;
  if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Could not read video for compression."));
    });

    const duration = Math.min(Math.max(video.duration || 0, 0.5), 90);
    const bitrateSteps = [1_200_000, 750_000, 450_000, 250_000, 120_000];

    for (const videoBitsPerSecond of bitrateSteps) {
      const maxDim = videoBitsPerSecond <= 450_000 ? 640 : 960;
      const { width, height } = scaleDimensions(
        video.videoWidth || 640,
        video.videoHeight || 360,
        maxDim,
      );
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;

      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "";

      if (!mime) break;

      const stream = canvas.captureStream(18);
      const chunks: Blob[] = [];

      const outBlob = await new Promise<Blob>((resolve, reject) => {
        let stopped = false;
        const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond });

        const stopAll = () => {
          if (stopped) return;
          stopped = true;
          try {
            if (recorder.state !== "inactive") recorder.stop();
          } catch {
            // ignore
          }
          video.pause();
        };

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunks.push(event.data);
        };
        recorder.onerror = () => reject(new Error("Video compression failed."));
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: "video/webm" }));
        };

        recorder.start(200);
        video.currentTime = 0;

        const drawFrame = () => {
          if (stopped) return;
          if (video.ended || video.currentTime >= duration - 0.05) {
            stopAll();
            return;
          }
          try {
            ctx.drawImage(video, 0, 0, width, height);
          } catch {
            // ignore single-frame draw errors
          }
          requestAnimationFrame(drawFrame);
        };

        void video
          .play()
          .then(() => {
            drawFrame();
            window.setTimeout(stopAll, Math.ceil(duration * 1000) + 800);
          })
          .catch(reject);
      });

      const outFile = new File([outBlob], replaceExtension(file.name, "webm"), {
        type: "video/webm",
        lastModified: Date.now(),
      });

      if (outFile.size <= targetMaxBytes || videoBitsPerSecond === bitrateSteps.at(-1)) {
        return outFile;
      }

      video.pause();
      video.currentTime = 0;
    }

    if (file.size <= targetMaxBytes * 1.25) return file;
    throw new Error(
      "Video is still too large after compression. Try a shorter clip or enable Supabase storage.",
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Prepare a chat attachment for upload: downscale/compress images and videos when over size limits.
 */
export async function prepareChatMediaFileForUpload(file: File): Promise<PrepareChatMediaResult> {
  const kind = classifyAttachmentKind(file.type, file.name);
  const supabase = isSupabaseEnvConfigured();

  if (kind === "document") {
    const inlineMax = CHAT_IMAGE_MAX_BYTES_INLINE;
    if (!supabase && file.size > inlineMax) {
      throw new Error(
        "This document is too large for offline chat. Enable Supabase storage or use a smaller file.",
      );
    }
    return { file, phase: "skip", optimized: false, statusLabel: null };
  }

  if (kind === "video") {
    if (file.size > CHAT_VIDEO_MAX_BYTES) {
      throw new Error(
        `Video must be under ${Math.round(CHAT_VIDEO_MAX_BYTES / (1024 * 1024))}MB.`,
      );
    }

    const target = supabase
      ? CHAT_VIDEO_MAX_BYTES
      : CHAT_VIDEO_OFFLINE_TARGET_BYTES;

    if (file.size <= target && (supabase || file.size <= CHAT_IMAGE_MAX_BYTES_INLINE)) {
      return { file, phase: "video", optimized: false, statusLabel: null };
    }

    const optimized = await compressVideoFile(file, target);
    return {
      file: optimized,
      phase: "video",
      optimized: optimized.size < file.size || optimized !== file,
      statusLabel: "Compressing video…",
    };
  }

  if (kind === "gif") {
    const target = imageTargetBytes();
    if (file.size <= target) {
      return { file, phase: "gif", optimized: false, statusLabel: null };
    }
    if (supabase) {
      return { file, phase: "gif", optimized: false, statusLabel: null };
    }
    const optimized = await compressRasterImage(file, target);
    return {
      file: optimized,
      phase: "gif",
      optimized: optimized.size < file.size,
      statusLabel: "Optimizing GIF…",
    };
  }

  if (kind === "image") {
    const target = imageTargetBytes();
    if (file.size <= target) {
      return { file, phase: "image", optimized: false, statusLabel: null };
    }
    const optimized = await compressRasterImage(file, target);
    return {
      file: optimized,
      phase: "image",
      optimized: optimized.size < file.size,
      statusLabel: "Optimizing image…",
    };
  }

  return { file, phase: "skip", optimized: false, statusLabel: null };
}

export function compressStatusLabelForFile(file: File): string | null {
  const kind = classifyAttachmentKind(file.type, file.name);
  const target = imageTargetBytes();
  if (kind === "image" && file.size > target) return "Optimizing image…";
  if (kind === "gif" && file.size > target && !isSupabaseEnvConfigured()) return "Optimizing GIF…";
  if (kind === "video" && file.size > CHAT_IMAGE_MAX_BYTES_INLINE) return "Compressing video…";
  return null;
}
