import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  HTC_WEATHER_VIDEO_SRC,
  SHOP_WEATHER_BG,
  WEATHER_CROSSFADE_MS,
  WEATHER_VIDEO_SEGMENTS,
  type WeatherVideoSegment,
} from "@/components/shop/weather-video/weather-video-playlist";
import { useScrollWeatherTrigger } from "@/components/shop/weather-video/useScrollWeatherTrigger";
import { useWeatherVideoPlayback } from "@/components/shop/weather-video/useWeatherVideoPlayback";

interface ShoppingWeatherVideoBackgroundProps {
  enabled?: boolean;
  className?: string;
}

function WeatherVideoSlot({
  segment,
  opacity,
  onError,
}: {
  segment: WeatherVideoSegment;
  opacity: number;
  onError: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;

    const seekAndPlay = () => {
      if (cancelled) return;
      video.currentTime = segment.startSec;
      void video.play().catch(onError);
    };

    if (video.readyState >= 1) {
      seekAndPlay();
    } else {
      video.addEventListener("loadedmetadata", seekAndPlay, { once: true });
    }

    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", seekAndPlay);
    };
  }, [segment.id, segment.startSec, onError]);

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 h-full w-full object-cover"
      style={{
        opacity,
        transition: `opacity ${WEATHER_CROSSFADE_MS}ms ease-in-out`,
      }}
      src={HTC_WEATHER_VIDEO_SRC}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      onError={onError}
    />
  );
}

/**
 * HTC Sense 3.0 dual-video cross-fade using `public/videos/htc-weather-transition.mp4`.
 * Mode A: auto-advance segment every 10s when idle.
 * Mode B: scroll advances segment + resets idle timer.
 */
export function ShoppingWeatherVideoBackground({
  enabled = true,
  className,
}: ShoppingWeatherVideoBackgroundProps) {
  const { slotOpacity, slotSceneIndex, advanceScene, resetIdleTimer, markVideoError, useFallback } =
    useWeatherVideoPlayback(enabled);

  const handleScrollTrigger = useCallback(() => {
    advanceScene();
    resetIdleTimer();
  }, [advanceScene, resetIdleTimer]);

  useScrollWeatherTrigger({
    enabled: enabled && !useFallback,
    onTrigger: handleScrollTrigger,
  });

  useEffect(() => {
    if (!enabled) return;

    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "video";
    link.href = HTC_WEATHER_VIDEO_SRC;
    document.head.appendChild(link);

    return () => link.remove();
  }, [enabled]);

  if (!enabled) return null;

  if (useFallback) {
    return (
      <div
        aria-hidden
        className={cn("pointer-events-none fixed inset-0 z-0", className)}
        style={{
          background: `radial-gradient(120% 80% at 50% 0%, #132035 0%, ${SHOP_WEATHER_BG} 55%, #070b14 100%)`,
        }}
      />
    );
  }

  const slotA = WEATHER_VIDEO_SEGMENTS[slotSceneIndex[0] ?? 0]!;
  const slotB = WEATHER_VIDEO_SEGMENTS[slotSceneIndex[1] ?? 0]!;

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none fixed inset-0 z-0 overflow-hidden", className)}
      style={{ backgroundColor: SHOP_WEATHER_BG }}
    >
      <WeatherVideoSlot segment={slotA} opacity={slotOpacity[0]} onError={markVideoError} />
      <WeatherVideoSlot segment={slotB} opacity={slotOpacity[1]} onError={markVideoError} />

      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[4px]" />
    </div>
  );
}
