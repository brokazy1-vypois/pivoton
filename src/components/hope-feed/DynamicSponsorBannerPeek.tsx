import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DISPLAY_MS = 20_000;
const REST_MS = 10_000;

interface DynamicSponsorBannerPeekProps {
  children: ReactNode;
  /** Number of rotatable creatives — advances on each re-show. */
  creativeCount?: number;
  onCreativeIndexChange?: (index: number) => void;
  onLayoutChange?: () => void;
  className?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function DynamicSponsorBannerPeek({
  children,
  creativeCount = 1,
  onCreativeIndexChange,
  onLayoutChange,
  className,
}: DynamicSponsorBannerPeekProps) {
  const reducedMotion = useRef(prefersReducedMotion());
  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const creativeIndexRef = useRef(0);

  const notifyLayout = useCallback(() => {
    requestAnimationFrame(() => onLayoutChange?.());
  }, [onLayoutChange]);

  useEffect(() => {
    if (reducedMotion.current) return;
    notifyLayout();
  }, [isVisible, notifyLayout]);

  useEffect(() => {
    if (reducedMotion.current || isHovered) return;

    const delay = isVisible ? DISPLAY_MS : REST_MS;
    const timer = window.setTimeout(() => {
      if (isVisible) {
        setIsVisible(false);
      } else {
        if (creativeCount > 1) {
          creativeIndexRef.current = (creativeIndexRef.current + 1) % creativeCount;
          onCreativeIndexChange?.(creativeIndexRef.current);
        }
        setIsVisible(true);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [creativeCount, isHovered, isVisible, onCreativeIndexChange]);

  const dismissForCycle = () => {
    setIsVisible(false);
  };

  if (reducedMotion.current) {
    return <div className={cn("relative mt-4 w-full", className)}>{children}</div>;
  }

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden transition-all duration-[600ms] ease-in-out",
        isVisible
          ? "mt-4 max-h-[720px] translate-y-0 opacity-100"
          : "pointer-events-none mt-0 max-h-0 -translate-y-4 opacity-0",
        className,
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-hidden={!isVisible}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute right-2 top-2 z-20 h-7 w-7 rounded-full bg-black/40 text-slate-300 hover:bg-black/60 hover:text-white"
        aria-label="Collapse sponsor banner for this cycle"
        onClick={(event) => {
          event.stopPropagation();
          dismissForCycle();
        }}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
      {children}
    </div>
  );
}
