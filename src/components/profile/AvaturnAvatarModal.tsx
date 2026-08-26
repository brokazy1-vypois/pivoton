import { useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAvaturnUrl, parseAvaturnExportUrl } from "@/lib/avaturn-env";
import { Loader2 } from "lucide-react";

interface AvaturnAvatarModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: (avatarGlbUrl: string) => void;
}

export function AvaturnAvatarModal({ open, onOpenChange, onExport }: AvaturnAvatarModalProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const avaturnUrl = getAvaturnUrl();

  useEffect(() => {
    if (!open) return;

    const handleMessage = (event: MessageEvent) => {
      const glbUrl = parseAvaturnExportUrl(event.data);
      if (!glbUrl) return;
      onExport(glbUrl);
      onOpenChange(false);
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [open, onExport, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(92vh,820px)] max-w-5xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>Create 3D Avatar</DialogTitle>
          <DialogDescription>
            Take a selfie or customize your character. When you export, your avatar appears on the
            Contact Search map.
          </DialogDescription>
        </DialogHeader>

        <div className="relative min-h-0 flex-1 bg-[#0a0f18]">
          {!open ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <iframe
              ref={iframeRef}
              title="Avaturn 3D Avatar Creator"
              src={avaturnUrl}
              className="h-full w-full border-0"
              allow="camera; microphone; clipboard-write"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
