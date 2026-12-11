import { useEffect, useMemo, useState } from "react";
import { FileArchive, FileText, Loader2, Play, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  classifyAttachmentKind,
  formatAttachmentSize,
} from "@/lib/chat-message-payload";
import { cn } from "@/lib/utils";
import type { PendingChatAttachment } from "@/types/chat";

export function filePreviewKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function isVisualKind(kind: ReturnType<typeof classifyAttachmentKind>): boolean {
  return kind === "image" || kind === "gif" || kind === "video";
}

interface ChatAttachmentPreviewBarProps {
  items: PendingChatAttachment[];
  onRemove: (key: string) => void;
  isProcessing?: boolean;
}

export function ChatAttachmentPreviewBar({
  items,
  onRemove,
  isProcessing = false,
}: ChatAttachmentPreviewBarProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState("");

  const objectUrls = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      const key = item.key;
      const kind = classifyAttachmentKind(item.file.type, item.file.name);
      if (isVisualKind(kind)) {
        map.set(key, URL.createObjectURL(item.file));
      }
    }
    return map;
  }, [items]);

  useEffect(() => {
    return () => {
      for (const url of objectUrls.values()) {
        URL.revokeObjectURL(url);
      }
    };
  }, [objectUrls]);

  if (items.length === 0) return null;

  return (
    <>
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-700/50 bg-slate-800/60 p-2">
        {items.map((item) => {
          const { file, key, status, errorMessage } = item;
          const kind = classifyAttachmentKind(file.type, file.name);
          const objectUrl = objectUrls.get(key);
          const isCompressing = status === "compressing";
          const isUploading = status === "uploading" || isProcessing;
          const isBusy = isCompressing || isUploading;

          return (
            <div
              key={key}
              className={cn(
                "relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-slate-900 group",
                status === "error" ? "border-red-500/60" : "border-slate-600",
              )}
            >
              {kind === "image" || kind === "gif" ? (
                <button
                  type="button"
                  className="h-full w-full"
                  onClick={() => {
                    if (objectUrl) {
                      setPreviewUrl(objectUrl);
                      setPreviewTitle(file.name);
                    }
                  }}
                >
                  <img
                    src={objectUrl}
                    alt={file.name}
                    className="h-full w-full object-cover"
                  />
                </button>
              ) : kind === "video" && objectUrl ? (
                <button
                  type="button"
                  className="relative h-full w-full"
                  onClick={() => {
                    setPreviewUrl(objectUrl);
                    setPreviewTitle(file.name);
                  }}
                >
                  <video
                    src={objectUrl}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
                    <Play className="h-5 w-5 fill-white text-white drop-shadow" />
                  </span>
                </button>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-1">
                  {file.name.toLowerCase().endsWith(".zip") ? (
                    <FileArchive className="h-4 w-4 text-cyan-400" />
                  ) : (
                    <FileText className="h-4 w-4 text-emerald-400" />
                  )}
                  <p className="line-clamp-2 w-full text-center text-[8px] leading-tight text-slate-300">
                    {file.name}
                  </p>
                  <p className="text-[7px] text-muted-foreground">
                    {formatAttachmentSize(file.size)}
                  </p>
                </div>
              )}

              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                disabled={isBusy}
                onClick={() => onRemove(key)}
                className={cn(
                  "absolute right-1 top-1 z-10 rounded-full bg-black/70 p-1 text-white transition-colors hover:bg-red-500",
                  isUploading && "opacity-50",
                )}
              >
                <X className="h-3 w-3" />
              </button>

              {isBusy ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/50 px-1">
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                  <span className="text-center text-[7px] leading-tight text-emerald-200/90">
                    {isCompressing
                      ? item.statusLabel || "Optimizing…"
                      : "Uploading"}
                  </span>
                </div>
              ) : null}

              {status === "error" ? (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-red-950/90 px-0.5 py-0.5 text-center text-[7px] leading-tight text-red-200"
                  title={errorMessage}
                >
                  Failed
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(previewUrl)}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewUrl(null);
            setPreviewTitle("");
          }
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl border-slate-700 bg-slate-950 p-2">
          <DialogTitle className="sr-only">{previewTitle || "Attachment preview"}</DialogTitle>
          {previewUrl ? (
            previewTitle.match(/\.(mp4|mov|webm)(\?|$)/i) ? (
              <video src={previewUrl} controls className="max-h-[80vh] w-full rounded-lg" />
            ) : (
              <img
                src={previewUrl}
                alt={previewTitle}
                className="max-h-[80vh] w-full rounded-lg object-contain"
              />
            )
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
