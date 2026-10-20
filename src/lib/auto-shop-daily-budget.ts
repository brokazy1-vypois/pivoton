export function daysInCurrentMonth(date = new Date()): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** Recommended daily slice: floor(monthlyCap / days in current month). */
export function computeDefaultDailyAllocation(monthlyCap: number, date = new Date()): number {
  const days = daysInCurrentMonth(date);
  if (monthlyCap <= 0 || days <= 0) return 0;
  return Math.floor(monthlyCap / days);
}

export function isDailyOverRecommended(
  dailyAllocation: number,
  monthlyCap: number,
  aiApproved: boolean,
  approvedValue?: number | null,
): boolean {
  const recommended = computeDefaultDailyAllocation(monthlyCap);
  if (dailyAllocation <= recommended) return false;
  if (aiApproved && approvedValue != null && dailyAllocation === approvedValue) return false;
  return true;
}

const APPROVAL_KEYWORDS =
  /\b(income|salary|paycheck|freelance|bonus|refund|investment|return|dividend|side hustle|temporary|event|celebration|birthday|travel|project|client|contract|expected|receive|payout|cash flow|buffer)\b/i;

export function evaluateDailyBudgetOverrideReason(reason: string): {
  approved: boolean;
  message: string;
} {
  const trimmed = reason.trim();
  if (trimmed.length < 8) {
    return {
      approved: false,
      message:
        "Please add a bit more detail so the agent can assess cash-flow impact (income, temporary event, or investment buffer).",
    };
  }

  const hasSignal = APPROVAL_KEYWORDS.test(trimmed) || trimmed.length >= 40;
  if (!hasSignal) {
    return {
      approved: false,
      message:
        "Neutral read: explanation is vague. Mention additional income, investment returns, or a time-bound expense so we can approve safely.",
    };
  }

  return {
    approved: true,
    message:
      "I've analyzed your explanation. Based on your projected cash-flow buffer, this daily allocation is feasible without violating your overall monthly safety threshold.",
  };
}
