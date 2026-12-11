import { useRef, useState } from "react";
import { CheckCircle2, Loader2, Lock, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getStepInstruction, getStepProofRequirement, GOAL_PROOF_ACCEPT } from "@/lib/goal-step-copy";
import {
  persistStepProofUrl,
  postProofToStepChat,
  uploadStepProof,
  verifyStepProof,
} from "@/services/hope-goals";
import type { GoalMilestone, GoalWithDetails } from "@/types/hope-goal";

export type SubStepUiStatus = "pending" | "verifying" | "passed" | "rejected" | "locked";

function resolveSubStepStatus(
  milestone: GoalMilestone,
  unlocked: boolean,
  verifying: boolean,
): SubStepUiStatus {
  if (!unlocked) return "locked";
  if (verifying) return "verifying";
  if (milestone.verification_status === "verified" || milestone.is_completed) return "passed";
  if (milestone.verification_status === "rejected") return "rejected";
  return "pending";
}

interface SubStepCardProps {
  milestone: GoalMilestone;
  stepNumber: number;
  unlocked: boolean;
  isOwnProfile: boolean;
  goal: GoalWithDetails;
  onGoalUpdate: (goal: GoalWithDetails) => void;
}

export function SubStepCard({
  milestone,
  stepNumber,
  unlocked,
  isOwnProfile,
  goal,
  onGoalUpdate,
}: SubStepCardProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [verifying, setVerifying] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const status = resolveSubStepStatus(milestone, unlocked, verifying);
  const isPassed = status === "passed";

  const patchMilestone = (next: GoalMilestone) => {
    onGoalUpdate({
      ...goal,
      milestones: goal.milestones.map((item) => (item.id === next.id ? next : item)),
    });
  };

  const runProofUpload = async (file: File) => {
    if (!isOwnProfile || !unlocked || verifying) return;
    setVerifying(true);
    try {
      const proofUrl = await uploadStepProof(goal.user_id, milestone.id, file);
      const saved = await persistStepProofUrl(milestone.id, proofUrl);
      patchMilestone(saved);
      await postProofToStepChat({
        milestoneId: milestone.id,
        proofUrl,
        file,
      });

      const { milestone: verifiedMilestone, result } = await verifyStepProof({
        milestone: saved,
        proofFile: file,
      });
      patchMilestone(verifiedMilestone);

      if (result.verified) {
        toast.success("Step verified!", { description: result.summary });
      } else {
        toast.error("Proof not accepted", { description: result.summary });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload proof.");
    } finally {
      setVerifying(false);
    }
  };

  const onFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void runProofUpload(file);
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border p-4 transition-all duration-500",
        isPassed
          ? "goal-step-passed-shimmer border-emerald-400/60 bg-gradient-to-r from-emerald-950/80 via-teal-900/60 to-emerald-950/80 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
          : status === "rejected"
            ? "border-red-500/40 bg-slate-900/80"
            : status === "locked"
              ? "border-slate-800/80 bg-slate-950/50 opacity-75"
              : "border-slate-800 bg-slate-900/80",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-400/80">
            Step {stepNumber}
          </p>
          <h4 className="mt-0.5 font-semibold text-slate-100">{milestone.title}</h4>
        </div>
        {isPassed ? (
          <span className="badge-sparkle shrink-0 rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-bold text-black">
            ✨ PASSED
          </span>
        ) : status === "verifying" ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
            <Loader2 className="h-3 w-3 animate-spin" />
            Verifying
          </span>
        ) : status === "locked" ? (
          <Lock className="h-4 w-4 shrink-0 text-slate-500" aria-label="Locked until prior step passes" />
        ) : null}
      </div>

      <p className="mt-2 text-sm font-normal not-italic text-slate-400">{getStepInstruction(milestone)}</p>
      <p className="mt-1 text-[11px] text-slate-500">{getStepProofRequirement(milestone)}</p>

      {milestone.proof_url && !isPassed ? (
        <div className="mt-3 overflow-hidden rounded-lg border border-slate-700/60">
          {/\.(png|jpe?g|gif|webp)(\?|$)/i.test(milestone.proof_url) ? (
            <img
              src={milestone.proof_url}
              alt="Uploaded proof"
              className="max-h-32 w-full object-cover"
            />
          ) : (
            <p className="p-2 text-xs text-emerald-300/90">Proof file uploaded — awaiting verification</p>
          )}
        </div>
      ) : null}

      {status === "rejected" ? (
        <p className="mt-2 text-[11px] text-red-400">Proof rejected — upload stronger evidence below.</p>
      ) : null}

      {!isPassed && unlocked && isOwnProfile ? (
        <div
          className={cn(
            "mt-3 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-3 py-5 text-center transition-colors",
            dragOver
              ? "border-emerald-400/60 bg-emerald-500/10"
              : "border-slate-700 bg-slate-950/40 hover:border-emerald-500/40 hover:bg-slate-950/70",
            verifying && "pointer-events-none opacity-60",
          )}
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            onFiles(event.dataTransfer.files);
          }}
          onClick={() => fileRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              fileRef.current?.click();
            }
          }}
        >
          <input
            ref={fileRef}
            type="file"
            accept={GOAL_PROOF_ACCEPT}
            className="hidden"
            onChange={(event) => {
              onFiles(event.target.files);
              event.target.value = "";
            }}
          />
          {verifying ? (
            <>
              <Loader2 className="mb-2 h-6 w-6 animate-spin text-emerald-400" />
              <p className="text-xs text-slate-300">AI is reviewing your proof…</p>
            </>
          ) : (
            <>
              <Upload className="mb-2 h-5 w-5 text-emerald-400/80" />
              <p className="text-xs font-medium text-slate-200">Drop proof here or click to upload</p>
              <p className="mt-1 text-[10px] text-slate-500">
                Images, video, PDF, DOCX, receipts
              </p>
            </>
          )}
        </div>
      ) : null}

      {!isPassed && unlocked && !isOwnProfile ? (
        <p className="mt-3 text-[11px] text-muted-foreground">Only the goal owner can upload proof.</p>
      ) : null}

      {isPassed ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Verified — milestone complete
        </p>
      ) : null}
    </div>
  );
}
