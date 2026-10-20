import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AutoShopDailyBudgetApprovalModal } from "@/components/shop/AutoShopDailyBudgetApprovalModal";
import {
  computeDefaultDailyAllocation,
  isDailyOverRecommended,
} from "@/lib/auto-shop-daily-budget";
import { cn } from "@/lib/utils";

interface AutoShopDailyBudgetFieldProps {
  monthlyCap: number;
  dailyAllocation: number;
  dailyAllocationAiApproved?: boolean;
  aiApprovedDailyAllocation?: number | null;
  onChange: (next: {
    dailyAllocation: number;
    dailyAllocationAiApproved?: boolean;
    aiApprovedDailyAllocation?: number | null;
  }) => void;
}

export function AutoShopDailyBudgetField({
  monthlyCap,
  dailyAllocation,
  dailyAllocationAiApproved = false,
  aiApprovedDailyAllocation = null,
  onChange,
}: AutoShopDailyBudgetFieldProps) {
  const [chatOpen, setChatOpen] = useState(false);

  const recommendedDaily = useMemo(
    () => computeDefaultDailyAllocation(monthlyCap),
    [monthlyCap],
  );

  const isApprovedForCurrent =
    dailyAllocationAiApproved &&
    aiApprovedDailyAllocation != null &&
    dailyAllocation === aiApprovedDailyAllocation;

  const isExceeded = isDailyOverRecommended(
    dailyAllocation,
    monthlyCap,
    dailyAllocationAiApproved,
    aiApprovedDailyAllocation,
  );

  return (
    <div className="relative flex flex-col gap-1.5 pt-2">
      {isExceeded ? (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="auto-shop-daily-warning-banner mb-1 w-full rounded-lg border border-white/20 px-3 py-1.5 text-left text-[11px] font-bold text-white shadow-[0_0_15px_rgba(244,63,94,0.4)] transition-transform hover:scale-[1.02] sm:absolute sm:-top-10 sm:right-0 sm:mb-0 sm:w-auto"
        >
          ⚠️ Exceeds recommended cap (${recommendedDaily.toFixed(2)}/day). Click to request AI
          approval ✨
        </button>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="daily-budget">Daily budget allocation</Label>
        {isApprovedForCurrent ? (
          <span className="text-[10px] font-semibold text-emerald-400">✅ AI Approved Daily Cap</span>
        ) : (
          <span className="text-[10px] text-muted-foreground">
            Recommended ${recommendedDaily.toFixed(2)}/day
          </span>
        )}
      </div>

      <Input
        id="daily-budget"
        type="number"
        min={0}
        step={1}
        value={dailyAllocation}
        onChange={(e) => {
          const value = Number.parseFloat(e.target.value) || 0;
          onChange({
            dailyAllocation: value,
            dailyAllocationAiApproved: false,
            aiApprovedDailyAllocation: null,
          });
        }}
        className={cn(isExceeded && "border-rose-500/70 focus-visible:ring-rose-500/40")}
      />

      <AutoShopDailyBudgetApprovalModal
        open={chatOpen}
        onOpenChange={setChatOpen}
        dailyInput={dailyAllocation}
        recommendedDaily={recommendedDaily}
        monthlyCap={monthlyCap}
        onConfirmApproved={() => {
          onChange({
            dailyAllocation,
            dailyAllocationAiApproved: true,
            aiApprovedDailyAllocation: dailyAllocation,
          });
        }}
        onResetToRecommended={() => {
          onChange({
            dailyAllocation: recommendedDaily,
            dailyAllocationAiApproved: false,
            aiApprovedDailyAllocation: null,
          });
        }}
      />
    </div>
  );
}
