export type IdeaFlowLinkAction =
  | "configure_auto_shop"
  | "set_spending_cap"
  | "track_goal"
  | "approve_purchase";

export interface IdeaFlowStep {
  id: string;
  title: string;
  keywords: string[];
  actionItems: string[];
  kind: "agent" | "human" | "mixed";
  /** When set, clicking the step navigates to Auto Shop with these query hints. */
  connectPair?: {
    label: string;
    tab: "auto-shop";
    action: IdeaFlowLinkAction;
    targetBudget?: number;
    sku?: string;
    hopePostId?: string;
  };
}

export interface HopeIdeaEvaluation {
  summary: string;
  agentAutomationPercent: number;
  agentTasks: string[];
  humanTasks: string[];
  flowSteps: IdeaFlowStep[];
  hintLabel: string;
  estimatedTargetBudget: number | null;
  primarySku: string | null;
}
