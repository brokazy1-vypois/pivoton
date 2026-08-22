import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HoverMagnifierThumbnail } from "@/components/hope-feed/ImageCursorMagnifier";
import { HopeImageLightbox } from "@/components/hope-feed/HopeImageLightbox";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HopeImageCarouselProps {
  images: string[];
}

const VISIBLE_FRAMES = 5;
const CENTER_FRAME_INDEX = 2;
const DRAG_CLICK_THRESHOLD_PX = 6;

/** Width/height ratio weights — matches w-9 : w-12 : w-16 showroom template. */
const FRAME_SLOTS = [
  { weight: 9, opacity: 0.6, zIndex: 1 },
  { weight: 12, opacity: 1, zIndex: 2 },
  { weight: 16, opacity: 1, zIndex: 4 },
  { weight: 12, opacity: 1, zIndex: 2 },
  { weight: 9, opacity: 0.6, zIndex: 1 },
] as const;

const GRID_TEMPLATE = FRAME_SLOTS.map((slot) => `minmax(0,${slot.weight}fr)`).join(" ");
const LOW_COUNT_WEIGHTS = [16, 12, 9, 9] as const;

function clampScrollOffset(offset: number, imageCount: number): number {
  const max = Math.max(0, imageCount - 1 - (VISIBLE_FRAMES - 1 - CENTER_FRAME_INDEX));
  return Math.max(0, Math.min(max, offset));
}

function initialScrollOffset(imageCount: number): number {
  return Math.min(CENTER_FRAME_INDEX, Math.max(0, imageCount - 1));
}

function FixedFrameSlot({
  slot,
  slotIndex,
  scrollOffset,
  images,
  onOpen,
  suppressClick,
  animate,
  frameRef,
}: {
  slot: (typeof FRAME_SLOTS)[number];
  slotIndex: number;
  scrollOffset: number;
  images: string[];
  onOpen: (index: number) => void;
  suppressClick?: () => boolean;
  animate: boolean;
  frameRef?: RefObject<HTMLDivElement | null>;
}) {
  const imageIndexFloat = scrollOffset + (slotIndex - CENTER_FRAME_INDEX);
  const prevIndex = Math.floor(imageIndexFloat);
  const nextIndex = prevIndex + 1;
  const blend = imageIndexFloat - prevIndex;

  const prevUrl = prevIndex >= 0 && prevIndex < images.length ? images[prevIndex] : null;
  const nextUrl = nextIndex >= 0 && nextIndex < images.length ? images[nextIndex] : null;

  return (
    <div className="flex min-w-0 items-center justify-center">
      <div
        ref={frameRef}
        className="relative aspect-square w-full overflow-hidden rounded-md border border-border/40 bg-surface-2/50"
        style={{
          opacity: slot.opacity,
          zIndex: slot.zIndex,
        }}
        aria-label={`Attachment frame ${slotIndex + 1}`}
      >
        <div
          className={cn(
            "flex h-full w-[200%] will-change-transform",
            animate && "transition-transform duration-200 ease-out",
          )}
          style={{ transform: `translateX(${-blend * 50}%)` }}
        >
          <div className="h-full w-1/2 shrink-0">
            {prevUrl ? (
              <HoverMagnifierThumbnail
                src={prevUrl}
                size={slot.weight * 8}
                alt={`Attachment ${prevIndex + 1}`}
                onClick={() => {
                  if (suppressClick?.()) return;
                  onOpen(prevIndex);
                }}
                className="h-full w-full rounded-md object-cover"
              />
            ) : null}
          </div>
          <div className="h-full w-1/2 shrink-0">
            {nextUrl ? (
              <HoverMagnifierThumbnail
                src={nextUrl}
                size={slot.weight * 8}
                alt={`Attachment ${nextIndex + 1}`}
                onClick={() => {
                  if (suppressClick?.()) return;
                  onOpen(nextIndex);
                }}
                className="h-full w-full rounded-md object-cover"
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function CompactThumbnail({
  url,
  index,
  weight,
  onOpen,
}: {
  url: string;
  index: number;
  weight: number;
  onOpen: () => void;
}) {
  return (
    <div
      className="aspect-square shrink-0 overflow-hidden rounded-md border border-border/40"
      style={{ width: `${weight * 4}px`, maxWidth: "28%" }}
    >
      <HoverMagnifierThumbnail
        src={url}
        size={weight * 8}
        alt={`Attachment ${index + 1}`}
        onClick={onOpen}
        className="h-full w-full rounded-md object-cover"
      />
    </div>
  );
}

export function HopeImageCarousel({ images }: HopeImageCarouselProps) {
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startOffset: 0,
    moved: false,
  });
  const centerFrameRef = useRef<HTMLDivElement>(null);
  const [dragPxPerIndex, setDragPxPerIndex] = useState(72);

  const isCompact = images.length < VISIBLE_FRAMES;
  const [scrollOffset, setScrollOffset] = useState(() => initialScrollOffset(images.length));
  const [isDragging, setIsDragging] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const maxOffset = Math.max(0, images.length - 1 - (VISIBLE_FRAMES - 1 - CENTER_FRAME_INDEX));
  const canScrollLeft = scrollOffset > 0;
  const canScrollRight = scrollOffset < maxOffset;

  useLayoutEffect(() => {
    if (isCompact) return;
    const node = centerFrameRef.current;
    if (!node) return;

    const measure = () => {
      const width = node.clientWidth;
      if (width > 0) setDragPxPerIndex(width);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isCompact, images.length]);

  useEffect(() => {
    setScrollOffset((current) => clampScrollOffset(current, images.length));
  }, [images.length]);

  const suppressClick = useCallback(() => dragStateRef.current.moved, []);

  const openLightbox = useCallback((index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }, []);

  const nudgeOffset = useCallback(
    (direction: -1 | 1) => {
      setScrollOffset((current) => clampScrollOffset(current + direction, images.length));
    },
    [images.length],
  );

  const handleWheel = useCallback(
    (event: ReactWheelEvent<HTMLDivElement>) => {
      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      const horizontalIntent = absX > absY * 0.5 || (event.shiftKey && absY > 0);
      if (!horizontalIntent) return;

      event.preventDefault();
      const delta = absX > 0 ? event.deltaX : event.deltaY;
      setScrollOffset((current) =>
        clampScrollOffset(current + delta / dragPxPerIndex, images.length),
      );
    },
    [dragPxPerIndex, images.length],
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      dragStateRef.current = {
        active: true,
        pointerId: event.pointerId,
        startX: event.clientX,
        startOffset: scrollOffset,
        moved: false,
      };
      setIsDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [scrollOffset],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag.active || event.pointerId !== drag.pointerId) return;

      const deltaX = event.clientX - drag.startX;
      if (Math.abs(deltaX) > DRAG_CLICK_THRESHOLD_PX) {
        drag.moved = true;
      }

      const nextOffset = drag.startOffset - deltaX / dragPxPerIndex;
      setScrollOffset(clampScrollOffset(nextOffset, images.length));
    },
    [dragPxPerIndex, images.length],
  );

  const endDrag = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || event.pointerId !== drag.pointerId) return;

    drag.active = false;
    setIsDragging(false);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    setScrollOffset((current) => clampScrollOffset(Math.round(current), images.length));

    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  }, []);

  if (images.length === 0) return null;

  if (isCompact) {
    return (
      <div className="relative min-w-0 w-full max-w-full pb-1">
        <div className="flex w-full items-end justify-start gap-2">
          {images.map((url, index) => (
            <CompactThumbnail
              key={`${index}-${url.slice(0, 48)}`}
              url={url}
              index={index}
              weight={LOW_COUNT_WEIGHTS[Math.min(index, LOW_COUNT_WEIGHTS.length - 1)]}
              onOpen={() => openLightbox(index)}
            />
          ))}
        </div>

        <HopeImageLightbox
          images={images}
          initialIndex={lightboxIndex}
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full min-w-0 max-w-full pb-1">
      {canScrollLeft && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="absolute -left-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 rounded-full bg-surface/90 shadow-md"
          onClick={() => nudgeOffset(-1)}
          aria-label="Scroll images left"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      )}

      {canScrollRight && (
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="absolute -right-1 top-1/2 z-10 h-7 w-7 -translate-y-1/2 rounded-full bg-surface/90 shadow-md"
          onClick={() => nudgeOffset(1)}
          aria-label="Scroll images right"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      )}

      <div
        className={cn(
          "grid w-full items-center gap-1.5",
          isDragging ? "cursor-grabbing select-none" : "cursor-grab",
        )}
        style={{
          gridTemplateColumns: GRID_TEMPLATE,
          touchAction: "pan-y",
        }}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {FRAME_SLOTS.map((slot, slotIndex) => (
          <FixedFrameSlot
            key={slotIndex}
            slot={slot}
            slotIndex={slotIndex}
            scrollOffset={scrollOffset}
            images={images}
            onOpen={openLightbox}
            suppressClick={suppressClick}
            animate={!isDragging}
            frameRef={slotIndex === CENTER_FRAME_INDEX ? centerFrameRef : undefined}
          />
        ))}
      </div>

      <HopeImageLightbox
        images={images}
        initialIndex={lightboxIndex}
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
      />
    </div>
  );
}
