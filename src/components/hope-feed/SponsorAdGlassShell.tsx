import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Looping abstract fluid/chrome clips (CDN). Falls back to CSS mesh if unavailable. */
const SPONSOR_AD_VIDEO_SOURCES = [
  "https://assets.mixkit.co/videos/preview/mixkit-purple-and-blue-ink-in-water-1416-large.mp4",
  "https://assets.mixkit.co/videos/preview/mixkit-ink-in-water-203-large.mp4",
] as const;

interface SponsorAdGlassShellProps {
  children: ReactNode;
  className?: string;
}

/** 3D liquid/chrome ambient layer — video + mesh + ribbed highlights. */
export function SponsorAdFluidMeshBackground({ className }: { className?: string }) {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden bg-[#050810]", className)} aria-hidden>
      {!videoFailed ? (
        <video
          className={cn(
            "absolute inset-0 h-full w-full scale-105 object-cover transition-opacity duration-700",
            videoReady ? "opacity-85" : "opacity-0",
          )}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onLoadedData={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
        >
          {SPONSOR_AD_VIDEO_SOURCES.map((src) => (
            <source key={src} src={src} type="video/mp4" />
          ))}
        </video>
      ) : null}

      <div
        className={cn(
          "sponsor-ad-chrome-mesh absolute inset-0",
          videoReady && !videoFailed ? "opacity-45 mix-blend-soft-light" : "opacity-95",
        )}
      />
      <div className="sponsor-ad-siri-blob sponsor-ad-siri-blob--a absolute -left-[20%] top-[8%] h-[55%] w-[55%] rounded-full bg-emerald-500/35 blur-3xl mix-blend-screen" />
      <div className="sponsor-ad-siri-blob sponsor-ad-siri-blob--b absolute -right-[15%] top-[30%] h-[50%] w-[50%] rounded-full bg-violet-500/40 blur-3xl mix-blend-color-dodge" />
      <div className="sponsor-ad-siri-blob sponsor-ad-siri-blob--c absolute bottom-[0%] left-[15%] h-[48%] w-[48%] rounded-full bg-fuchsia-600/35 blur-2xl mix-blend-screen" />
      <div className="sponsor-ad-ribbed-light absolute inset-0 opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/25 via-[#0a0818]/40 to-purple-950/35" />
    </div>
  );
}

export function SponsorAdGlassShell({ children, className }: SponsorAdGlassShellProps) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-3xl",
        "border border-white/20",
        "shadow-[0_20px_50px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)]",
        className,
      )}
    >
      <SponsorAdFluidMeshBackground />
      <div className="sponsor-ad-glass-panel relative z-[1] text-foreground">
        <div className="sponsor-ad-glass-grain pointer-events-none absolute inset-0 z-[2] rounded-[inherit]" aria-hidden />
        <div className="relative z-[3]">{children}</div>
      </div>
    </div>
  );
}
