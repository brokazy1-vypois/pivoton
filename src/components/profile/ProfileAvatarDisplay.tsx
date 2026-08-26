import { useEffect, useRef, useState } from "react";
import {
  defaultAvatarCrop,
  fitScaleForViewport,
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

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const update = () => setContainerSize(node.clientWidth || 64);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const crop = avatarCrop ?? defaultAvatarCrop();
  const hasMedia = Boolean(avatarImageUrl);
  const fitScale =
    naturalSize.width && naturalSize.height
      ? fitScaleForViewport(naturalSize.width, naturalSize.height, containerSize)
      : 1;
  const displayScale = fitScale * crop.scale;
  const drawWidth = naturalSize.width * displayScale;
  const drawHeight = naturalSize.height * displayScale;
  const ratio = containerSize / CROP_VIEWPORT;

  const mediaStyle =
    naturalSize.width && naturalSize.height
      ? {
          width: drawWidth,
          height: drawHeight,
          transform: `translate(calc(-50% + ${crop.offsetX * ratio}px), calc(-50% + ${crop.offsetY * ratio}px))`,
        }
      : {
          width: "100%",
          height: "100%",
          objectFit: "cover" as const,
        };

  return (
    <span
      ref={containerRef}
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-primary font-bold text-primary-foreground",
        className,
      )}
    >
      {hasMedia ? (
        avatarMediaType === "video" ? (
          <video
            src={avatarImageUrl!}
            className="absolute left-1/2 top-1/2 max-w-none select-none"
            style={mediaStyle}
            autoPlay
            loop
            muted
            playsInline
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              setNaturalSize({ width: video.videoWidth, height: video.videoHeight });
            }}
          />
        ) : (
          <img
            src={avatarImageUrl!}
            alt=""
            draggable={false}
            className="absolute left-1/2 top-1/2 max-w-none select-none"
            style={mediaStyle}
            onLoad={(event) => {
              const image = event.currentTarget;
              setNaturalSize({ width: image.naturalWidth, height: image.naturalHeight });
            }}
          />
        )
      ) : (
        initials
      )}
    </span>
  );
}
