import { useEffect, useState } from "react";
import {
  isLocalChatBlobUrl,
  localChatBlobId,
  readChatAttachmentBlob,
} from "@/lib/chat-attachment-blob-store";
import { Download, FileArchive, FileText, Film, ImageIcon, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  formatAttachmentSize,
  isRenderableAttachmentUrl,
  isStrippedAttachmentUrl,
  isVisualAttachmentKind,
  resolveAttachmentKind,
} from "@/lib/chat-message-payload";
import { cn } from "@/lib/utils";
import type { ChatMessageAttachment } from "@/types/chat";

interface MediaAttachmentPreviewProps {
  attachment: ChatMessageAttachment;
  className?: string;
  compact?: boolean;
}

function useAttachmentDisplayUrl(url: string): string {
  const [resolved, setResolved] = useState(url);

  useEffect(() => {
    if (!isLocalChatBlobUrl(url)) {
      setResolved(url);
      return;
    }

    const blobId = localChatBlobId(url);
    if (!blobId) {
      setResolved(url);
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;

    void readChatAttachmentBlob(blobId).then((blob) => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setResolved(objectUrl);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return resolved;
}

function DocumentIcon({ name }: { name: string }) {
  const lower = name.toLowerCase();
  if (lower.endsWith(".zip") || lower.endsWith(".rar")) {
    return <FileArchive className="h-5 w-5 text-cyan-400" />;
  }
  return <FileText className="h-5 w-5 text-emerald-400" />;
}

export function MediaAttachmentPreview({
  attachment,
  className,
  compact = false,
}: MediaAttachmentPreviewProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const displayUrl = useAttachmentDisplayUrl(attachment.url);
  const kind = resolveAttachmentKind(attachment);
  const isVisual = isVisualAttachmentKind(kind);
  const resolvingLocalBlob =
    isLocalChatBlobUrl(attachment.url) && isLocalChatBlobUrl(displayUrl);
  const canRender =
    isVisual &&
    isRenderableAttachmentUrl(attachment.url) &&
    !isStrippedAttachmentUrl(attachment.url) &&
    !resolvingLocalBlob;

  if (isVisual && !compact && resolvingLocalBlob) {
    return (
      <div
        className={cn(
          "flex h-40 max-w-[min(100%,20rem)] items-center justify-center rounded-2xl border border-slate-700/50 bg-slate-950/40",
          className,
        )}
      >
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (isVisual && !compact && canRender) {
    const isVideo = kind === "video";

    return (
      <>
        <div
          className={cn(
            "group relative max-w-full overflow-hidden rounded-2xl border border-slate-700/50 bg-slate-950/40",
            className,
          )}
        >
          {isVideo ? (
            <video
              src={displayUrl}
              controls
              playsInline
              preload="metadata"
              className="max-h-72 w-full max-w-[min(100%,20rem)] bg-black object-contain"
            />
          ) : (
            <button
              type="button"
              className="block w-full text-left"
              onClick={() => setLightboxOpen(true)}
              aria-label={`Open full-size preview of ${attachment.name}`}
            >
              <img
                src={displayUrl}
                alt={attachment.name}
                className="max-h-72 w-full max-w-[min(100%,20rem)] object-contain transition group-hover:opacity-95"
                loading="lazy"
              />
            </button>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 px-2 py-1.5">
            <p className="min-w-0 truncate text-[10px] text-muted-foreground">{attachment.name}</p>
            <a
              href={displayUrl}
              download={attachment.name}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300"
              onClick={(event) => event.stopPropagation()}
            >
              <Download className="h-3 w-3" />
              Save
            </a>
          </div>
        </div>

        {!isVideo ? (
          <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
            <DialogContent className="max-h-[92vh] max-w-4xl border-slate-700 bg-slate-950 p-2">
              <DialogTitle className="sr-only">{attachment.name}</DialogTitle>
              <img
                src={displayUrl}
                alt={attachment.name}
                className="max-h-[85vh] w-full rounded-lg object-contain"
              />
              <div className="flex justify-end pt-2">
                <Button asChild size="sm" variant="secondary">
                  <a href={attachment.url} download={attachment.name} target="_blank" rel="noopener noreferrer">
                    <Download className="mr-1.5 h-4 w-4" />
                    Download
                  </a>
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        ) : null}
      </>
    );
  }

  const stripped = isStrippedAttachmentUrl(attachment.url);

  return (
    <a
      href={stripped ? undefined : attachment.url}
      target={stripped ? undefined : "_blank"}
      rel={stripped ? undefined : "noopener noreferrer"}
      download={stripped ? undefined : attachment.name}
      className={cn(
        "flex max-w-[min(100%,20rem)] items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-950/60 px-3 py-2.5 transition",
        !stripped && "hover:border-emerald-500/40",
        stripped && "cursor-default opacity-80",
        className,
      )}
      onClick={stripped ? (event) => event.preventDefault() : undefined}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900">
        {kind === "video" ? (
          <Film className="h-5 w-5 text-cyan-400" />
        ) : kind === "document" ? (
          <DocumentIcon name={attachment.name} />
        ) : (
          <ImageIcon className="h-5 w-5 text-emerald-400" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-100">{attachment.name}</p>
        <p className="text-[11px] text-muted-foreground">
          {formatAttachmentSize(attachment.size)}
          {stripped ? " · Preview unavailable" : " · Download"}
        </p>
      </div>
    </a>
  );
}
