import { useState } from "react";
import { Bot, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { evaluateDailyBudgetOverrideReason } from "@/lib/auto-shop-daily-budget";

interface AutoShopDailyBudgetApprovalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dailyInput: number;
  recommendedDaily: number;
  monthlyCap: number;
  onConfirmApproved: () => void;
  onResetToRecommended: () => void;
}

export function AutoShopDailyBudgetApprovalModal({
  open,
  onOpenChange,
  dailyInput,
  recommendedDaily,
  monthlyCap,
  onConfirmApproved,
  onResetToRecommended,
}: AutoShopDailyBudgetApprovalModalProps) {
  const [userReason, setUserReason] = useState("");
  const [aiStatus, setAiStatus] = useState<"idle" | "analyzing" | "approved" | "rejected">("idle");
  const [aiMessage, setAiMessage] = useState("");

  const handleEvaluate = () => {
    setAiStatus("analyzing");
    window.setTimeout(() => {
      const result = evaluateDailyBudgetOverrideReason(userReason);
      setAiMessage(result.message);
      setAiStatus(result.approved ? "approved" : "rejected");
    }, 650);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setUserReason("");
      setAiStatus("idle");
      setAiMessage("");
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md border-slate-800 bg-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="rounded-xl bg-emerald-500/10 p-2 text-emerald-400">
              <Bot className="h-4 w-4" />
            </span>
            AI Budget Reviewer
          </DialogTitle>
          <DialogDescription className="text-left text-xs leading-relaxed text-slate-400">
            Hello! I noticed you set your daily budget to{" "}
            <strong className="text-emerald-300">${dailyInput.toFixed(2)}</strong>, which exceeds
            the recommended{" "}
            <strong className="text-slate-200">${recommendedDaily.toFixed(2)}/day</strong> safety
            limit for your ${monthlyCap.toFixed(2)} monthly cap. Could you briefly explain why
            (additional income, investment returns, or a temporary event)?
          </DialogDescription>
        </DialogHeader>

        <Textarea
          value={userReason}
          onChange={(e) => {
            setUserReason(e.target.value);
            if (aiStatus !== "idle") {
              setAiStatus("idle");
              setAiMessage("");
            }
          }}
          placeholder="e.g. Received freelance payout this week / Planning a special celebration..."
          className="min-h-[5rem] border-slate-800 bg-slate-950 text-xs text-slate-200"
        />

        {aiStatus === "idle" && (
          <Button
            type="button"
            className="w-full bg-emerald-600 hover:bg-emerald-500"
            disabled={!userReason.trim()}
            onClick={handleEvaluate}
          >
            Evaluate request
          </Button>
        )}

        {aiStatus === "analyzing" && (
          <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyzing cash-flow justification…
          </div>
        )}

        {aiStatus === "rejected" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              {aiMessage}
            </div>
            <Button type="button" variant="outline" className="w-full" onClick={() => setAiStatus("idle")}>
              Revise explanation
            </Button>
          </div>
        )}

        {aiStatus === "approved" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              ✨ <strong>AI neutral assessment:</strong> {aiMessage} Confirm applying this change?
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 text-xs"
                onClick={() => {
                  onResetToRecommended();
                  handleOpenChange(false);
                }}
              >
                No, reset to ${recommendedDaily.toFixed(2)}
              </Button>
              <Button
                type="button"
                className="flex-1 bg-emerald-600 text-xs hover:bg-emerald-500"
                onClick={() => {
                  onConfirmApproved();
                  handleOpenChange(false);
                }}
              >
                Yes, apply ${dailyInput.toFixed(2)}/day
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
