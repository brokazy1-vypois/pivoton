import type { GoalMilestone } from "@/types/hope-goal";

export const GOAL_PROOF_ACCEPT =
  "image/png,image/jpeg,image/webp,image/jpg,video/mp4,video/quicktime,.pdf,.doc,.docx,application/pdf";

export function getStepInstruction(milestone: GoalMilestone): string {
  const criteria = milestone.criteria?.trim();
  if (criteria && criteria !== milestone.title) {
    return criteria;
  }
  return `Take action on “${milestone.title}”, then upload clear proof (photo, receipt, screenshot, or document) that shows you completed it.`;
}

export function getStepProofRequirement(milestone: GoalMilestone): string {
  return `Required evidence: visual or document proof that matches “${milestone.title}”.`;
}
