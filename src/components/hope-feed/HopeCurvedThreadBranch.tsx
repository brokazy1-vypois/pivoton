import { cn } from "@/lib/utils";

interface HopeCurvedBranchConnectorProps {
  /** Draw vertical trunk below this node (more siblings follow). */
  continuesBelow: boolean;
  tone?: "hope" | "sponsor";
  className?: string;
}

const toneStyles = {
  hope: {
    curve: "border-emerald-500/40",
    trunk: "bg-emerald-500/35",
    node: "bg-emerald-400/90 shadow-[0_0_6px_rgba(52,211,153,0.35)]",
  },
  sponsor: {
    curve: "border-amber-500/45",
    trunk: "bg-amber-500/40",
    node: "bg-amber-400/95 shadow-[0_0_6px_rgba(251,191,36,0.35)]",
  },
} as const;

/** Organic curved branch (root-tree) from trunk into a nested comment/reply card. */
export function HopeCurvedBranchConnector({
  continuesBelow,
  tone = "hope",
  className,
}: HopeCurvedBranchConnectorProps) {
  const colors = toneStyles[tone];

  if (!continuesBelow) {
    return (
      <div
        className={cn("pointer-events-none absolute -left-[30px] top-[15px] h-[28px] w-[30px]", className)}
        aria-hidden
      >
        <div
          className={cn(
            "absolute left-[11px] top-[3px] h-[26px] w-[22px] rounded-bl-[18px] border-b-[1.5px] border-l-[1.5px]",
            colors.curve,
          )}
        />
        <span className={cn("absolute left-[8px] top-0 h-2 w-2 rounded-full", colors.node)} />
      </div>
    );
  }

  return (
    <div
      className={cn("pointer-events-none absolute -left-[30px] top-0 bottom-0 w-[30px]", className)}
      aria-hidden
    >
      <div
        className={cn("absolute left-[11px] top-[22px] bottom-0 w-[1.5px] rounded-full", colors.trunk)}
      />
      <div
        className={cn(
          "absolute left-[11px] top-[18px] h-[26px] w-[22px] rounded-bl-[18px] border-b-[1.5px] border-l-[1.5px]",
          colors.curve,
        )}
      />
      <span className={cn("absolute left-[8px] top-[15px] h-2 w-2 rounded-full", colors.node)} />
    </div>
  );
}

interface HopeCurvedReplyDraftConnectorProps {
  tone?: "hope" | "sponsor";
  className?: string;
}

/** Small curved spur for inline reply composer under a comment. */
export function HopeCurvedReplyDraftConnector({
  tone = "hope",
  className,
}: HopeCurvedReplyDraftConnectorProps) {
  const colors = toneStyles[tone];

  return (
    <div className={cn("pointer-events-none absolute -left-[30px] top-0 h-[22px] w-[30px]", className)} aria-hidden>
      <div
        className={cn(
          "absolute left-[11px] top-0 h-[20px] w-[20px] rounded-bl-[14px] border-b-[1.5px] border-l-[1.5px]",
          colors.curve,
        )}
      />
    </div>
  );
}
