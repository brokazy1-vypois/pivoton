import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HopeThreadSpinWheelProps {
  prizes: string[];
  disabled?: boolean;
  onBeforeSpin?: () => boolean;
  onSpinComplete: (prize: string) => void;
}

const SPIN_DURATION_MS = 3600;
const SPIN_EASING = "cubic-bezier(0.15, 0.9, 0.2, 1)";

const SEGMENT_FILLS = [
  "#059669",
  "#0d9488",
  "#047857",
  "#0f766e",
  "#10b981",
  "#14b8a6",
];

function normalizeSegments(prizes: string[]): string[] {
  if (prizes.length >= 4) return prizes.slice(0, 6);
  return [...prizes, "Try again", "5% off", "$1 fund"].slice(0, 6);
}

function mod360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function deltaToTarget(current: number, targetMod: number, minExtraTurns: number): number {
  const cur = mod360(current);
  let delta = targetMod - cur;
  if (delta < 0) delta += 360;
  return delta + minExtraTurns * 360;
}

function describeWedge(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const start = toRad(startDeg - 90);
  const end = toRad(endDeg - 90);
  const x1 = cx + r * Math.cos(start);
  const y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end);
  const y2 = cy + r * Math.sin(end);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

export function HopeThreadSpinWheel({
  prizes,
  disabled,
  onBeforeSpin,
  onSpinComplete,
}: HopeThreadSpinWheelProps) {
  const segments = useMemo(() => normalizeSegments(prizes), [prizes]);
  const segmentAngle = 360 / segments.length;
  const timeoutRef = useRef<number | null>(null);
  const pendingWinRef = useRef(0);

  const [discDeg, setDiscDeg] = useState(0);
  const [arrowDeg, setArrowDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winIndex, setWinIndex] = useState<number | null>(null);

  useEffect(() => {
    if (spinning) return;

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(48, now - last) / 1000;
      last = now;
      setDiscDeg((d) => d + dt * 16);
      setArrowDeg((a) => a - dt * 22);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [spinning]);

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  const spin = useCallback(() => {
    if (spinning || disabled) return;
    if (onBeforeSpin && !onBeforeSpin()) return;

    const index = Math.floor(Math.random() * segments.length);
    pendingWinRef.current = index;
    const winCenter = index * segmentAngle + segmentAngle / 2;
    const targetDiscMod = mod360(360 - winCenter);
    const targetArrowMod = mod360(targetDiscMod + winCenter);

    setSpinning(true);
    setWinIndex(null);

    setDiscDeg((prevDisc) => {
      const discDelta = deltaToTarget(prevDisc, targetDiscMod, 4 + Math.floor(Math.random() * 3));
      setArrowDeg((prevArrow) => {
        const arrowDelta = deltaToTarget(prevArrow, targetArrowMod, 5 + Math.floor(Math.random() * 2));
        return prevArrow + arrowDelta;
      });
      return prevDisc + discDelta;
    });

    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setSpinning(false);
      const win = pendingWinRef.current;
      setWinIndex(win);
      const prize = segments[win]!;
      onSpinComplete(prize);
      timeoutRef.current = null;
    }, SPIN_DURATION_MS);
  }, [disabled, onBeforeSpin, onSpinComplete, segmentAngle, segments, spinning]);

  const motionStyle = spinning
    ? { transition: `transform ${SPIN_DURATION_MS}ms ${SPIN_EASING}` }
    : { transition: "none" as const };

  return (
    <div className="flex w-full flex-col items-center gap-1.5">
      <div className="relative mx-auto h-[100px] w-[100px] shrink-0 overflow-hidden rounded-full">
        <div
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-500/45 shadow-[inset_0_0_12px_rgba(16,185,129,0.15)]"
          aria-hidden
        />

        <div
          className="absolute inset-[5px] will-change-transform"
          style={{ transform: `rotate(${discDeg}deg)`, ...motionStyle }}
        >
          <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-sm" aria-hidden>
            {segments.map((label, i) => {
              const start = i * segmentAngle;
              const end = start + segmentAngle;
              const mid = start + segmentAngle / 2;
              const midRad = ((mid - 90) * Math.PI) / 180;
              const lx = 50 + 26 * Math.cos(midRad);
              const ly = 50 + 26 * Math.sin(midRad);
              const isWinner = winIndex === i && !spinning;
              return (
                <g key={`${label}-${i}`}>
                  <path
                    d={describeWedge(50, 50, 48, start, end)}
                    fill={SEGMENT_FILLS[i % SEGMENT_FILLS.length]}
                    stroke={isWinner ? "#fbbf24" : "rgba(15,23,42,0.5)"}
                    strokeWidth={isWinner ? 2.5 : 0.75}
                    className={cn(isWinner && "animate-pulse")}
                    style={
                      isWinner
                        ? { filter: "drop-shadow(0 0 8px rgba(251,191,36,0.9))" }
                        : undefined
                    }
                  />
                  <text
                    x={lx}
                    y={ly}
                    fill="white"
                    fontSize="5.5"
                    fontWeight="600"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${mid}, ${lx}, ${ly})`}
                  >
                    {label.length > 12 ? `${label.slice(0, 11)}…` : label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div
          className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[44%] w-[44%] -translate-x-1/2 -translate-y-1/2 will-change-transform"
          style={{ transform: `translate(-50%, -50%) rotate(${arrowDeg}deg)`, ...motionStyle }}
        >
          <div className="absolute left-1/2 top-0 h-[90%] w-[2px] -translate-x-1/2 bg-gradient-to-b from-amber-200/90 to-amber-500 shadow-[0_0_8px_rgba(251,191,36,0.65)]" />
          <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-0.5">
            <span className="block h-0 w-0 border-x-[6px] border-x-transparent border-b-[10px] border-b-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.85)]" />
          </span>
        </div>

        <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-400/50 bg-[#0B132B]" />
      </div>

      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="h-7 w-full text-[10px]"
        disabled={disabled || spinning}
        onClick={spin}
      >
        <Sparkles className="mr-1 h-3 w-3" />
        {spinning ? "Spinning…" : "Spin to win"}
      </Button>
    </div>
  );
}
