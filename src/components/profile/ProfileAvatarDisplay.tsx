import { useEffect, useRef, useState } from "react";
import {
  computeAvatarCropLayout,
  defaultAvatarCrop,
  isDefaultAvatarCrop,
  type ProfileAvatarCrop,
  type ProfileAvatarMediaType,
} from "@/lib/profile-avatar-media";
import { cn } from "@/lib/utils";

interface ProfileAvatarDisplayProps {
  initials: string;
  avatarImageUrl?: string | null;
  avatarMediaType?: ProfileAvatarMediaType | null;
  avatarCrop?: ProfileAvatarCrop | null;
  className?: string;
}

const CROP_VIEWPORT = 280;

export function ProfileAvatarDisplay({
  initials,
  avatarImageUrl,
  avatarMediaType,
  avatarCrop,
  className,
}: ProfileAvatarDisplayProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [containerSize, setContainerSize] = useState(64);
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [videoFailed, setVideoFailed] = useState(false);

  const crop = avatarCrop ?? defaultAvatarCrop();
  const posterUrl = crop.posterUrl ?? null;
  const isVideo = avatarMediaType === "video" && !videoFailed;
  const isGif = avatarMediaType === "gif";
  const displayUrl =
    isVideo || isGif ? avatarImageUrl : videoFailed && posterUrl ? posterUrl : avatarImageUrl;
  const hasMedia = Boolean(displayUrl);

  const hasMetrics = naturalSize.width > 0 && naturalSize.height > 0;
  const needsLiveCrop =
    (isVideo || isGif) && !isDefaultAvatarCrop(crop) && hasMetrics && containerSize > 0;

  useEffect(() => {
    setVideoFailed(false);
    setNaturalSize({ width: 0, height: 0 });
  }, [avatarImageUrl, avatarMediaType]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const update = () => setContainerSize(node.clientWidth || 64);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const ratio = containerSize / CROP_VIEWPORT;
  const layout = needsLiveCrop
    ? computeAvatarCropLayout(naturalSize.width, naturalSize.height, crop, CROP_VIEWPORT)
    : null;

  const cropMediaStyle = layout
    ? {
        width: layout.drawWidth * ratio,
        height: layout.drawHeight * ratio,
        left: layout.left * ratio,
        top: layout.top * ratio,
      }
    : undefined;

  const coverMediaClass =
    "absolute inset-0 h-full w-full select-none object-cover object-center";

  const cropMediaClass = "absolute max-w-none select-none";

  return (
    <span
      ref={containerRef}
      className={cn(
        "relative aspect-square block size-full shrink-0 overflow-hidden rounded-full",
        hasMedia
          ? "bg-[#0a0f18] ring-1 ring-border/40"
          : "grid place-items-center bg-primary font-bold text-primary-foreground",
        className,
      )}
    >
      {hasMedia ? (
        isVideo ? (
          <video
            key={displayUrl ?? "avatar-video"}
            src={displayUrl!}
            className={needsLiveCrop ? cropMediaClass : coverMediaClass}
            style={needsLiveCrop ? cropMediaStyle : undefined}
            autoPlay
            loop
            muted
            playsInline
            onLoadedMetadata={(event) => {
              setNaturalSize({
                width: event.currentTarget.videoWidth,
                height: event.currentTarget.videoHeight,
              });
            }}
            onError={() => setVideoFailed(true)}
          />
        ) : (
          <img
            key={displayUrl ?? "avatar-image"}
            src={displayUrl!}
            alt=""
            draggable={false}
            className={needsLiveCrop ? cropMediaClass : coverMediaClass}
            style={needsLiveCrop ? cropMediaStyle : undefined}
            onLoad={(event) => {
              if (isGif && !isDefaultAvatarCrop(crop)) {
                setNaturalSize({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                });
              }
            }}
          />
        )
      ) : (
        initials
      )}
    </span>
  );
}
