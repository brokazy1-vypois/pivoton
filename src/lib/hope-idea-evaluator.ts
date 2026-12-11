import type { ErpInventoryItem } from "@/types/erp";
import type { HopeIdeaEvaluation, IdeaFlowStep } from "@/types/hope-idea-evaluator";

function hashSeed(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function extractBudgetFromText(content: string): number | null {
  const match = content.match(/\$?\s*(\d{1,5}(?:\.\d{1,2})?)/);
  if (!match) return null;
  const value = Number.parseFloat(match[1] ?? "");
  return Number.isFinite(value) && value > 0 ? value : null;
}

function isValidProductPrice(price: number): boolean {
  return Number.isFinite(price) && price > 0;
}

/** Cheapest attached SKU (first in list when prices tie). */
function findCheapestAttachedProduct(
  attachedProducts: ErpInventoryItem[],
): ErpInventoryItem | null {
  let cheapest: ErpInventoryItem | null = null;
  for (const product of attachedProducts) {
    if (!isValidProductPrice(product.unit_price)) continue;
    if (!cheapest || product.unit_price < cheapest.unit_price) {
      cheapest = product;
    }
  }
  return cheapest;
}

function estimateTargetBudgetFromAttachments(
  attachedProducts: ErpInventoryItem[],
  hopeText: string,
): number | null {
  const prices = attachedProducts
    .map((product) => product.unit_price)
    .filter(isValidProductPrice);
  if (prices.length === 0) {
    return extractBudgetFromText(hopeText);
  }
  const minPrice = Math.min(...prices);
  return Math.round(minPrice * 100) / 100;
}

function inferAgentPercent(content: string, hasProducts: boolean, hasBudget: boolean): number {
  const lower = content.toLowerCase();
  let score = 42;

  if (hasProducts) score += 28;
  if (hasBudget) score += 12;
  if (/\b(buy|purchase|order|shop|sku|delivery)\b/.test(lower)) score += 14;
  if (/\b(save|budget|monthly|recurring|track)\b/.test(lower)) score += 10;
  if (/\b(decide|choose|negotiate|approve|strategy|plan with)\b/.test(lower)) score -= 12;

  const jitter = (hashSeed(content) % 9) - 4;
  return Math.min(92, Math.max(48, score + jitter));
}

export function evaluateHopeIdea(input: {
  hopeText: string;
  hopePostId: string;
  attachedProducts: ErpInventoryItem[];
}): HopeIdeaEvaluation {
  const { hopeText, hopePostId, attachedProducts } = input;
  const primary = findCheapestAttachedProduct(attachedProducts) ?? attachedProducts[0] ?? null;
  const estimatedTargetBudget = estimateTargetBudgetFromAttachments(
    attachedProducts,
    hopeText,
  );

  const agentAutomationPercent = inferAgentPercent(
    hopeText,
    attachedProducts.length > 0,
    estimatedTargetBudget != null,
  );

  const agentTasks = [
    "Automated budgeting against your monthly spending cap",
    "Price tracking and cashback-aware SKU monitoring",
    "Recurring savings triggers aligned to this hope",
    ...(primary
      ? [`Smart order placement queue for ${primary.title}`]
      : ["Catalog watchlist for matching partner SKUs"]),
  ];

  const humanTasks = [
    "Final purchase authorization before checkout",
    "Strategy adjustment when budget warnings fire",
    "Approve Auto Shop cap changes for locked hope goals",
  ];

  const sku = primary?.pivoton_sku ?? null;
  const connectBase = {
    tab: "auto-shop" as const,
    hopePostId,
    sku: sku ?? undefined,
    targetBudget: estimatedTargetBudget ?? undefined,
  };

  const flowSteps: IdeaFlowStep[] = [
    {
      id: "save",
      title: "Save Money",
      keywords: ["Budget", "Cap", "Reserve"],
      actionItems: [
        "Set monthly spending cap",
        "Allocate daily budget slice",
        ...(estimatedTargetBudget
          ? [`Lock ~$${estimatedTargetBudget.toFixed(2)} for this hope`]
          : ["Define a target reserve"]),
      ],
      kind: "agent",
      connectPair: {
        label: "Save money to purchase this item",
        action: "configure_auto_shop",
        ...connectBase,
      },
    },
    {
      id: "track",
      title: "Track Goal",
      keywords: ["Monitor", "Alerts", "Progress"],
      actionItems: [
        "Sync hope post to Auto Shop goal lock",
        "Daily in-app spending warnings",
        "Agent re-optimizes order timing",
      ],
      kind: "mixed",
      connectPair: {
        label: "Set spending cap",
        action: "set_spending_cap",
        ...connectBase,
      },
    },
    {
      id: "execute",
      title: "Execute Purchase",
      keywords: ["SKU", "Checkout", "Fulfillment"],
      actionItems: [
        primary ? `Target SKU: ${primary.pivoton_sku}` : "Match catalog when SKU is attached",
        "Agent stages one-click placement",
        "Human approves before funds move",
      ],
      kind: "human",
      connectPair: {
        label: "Configure Auto Shop",
        action: "approve_purchase",
        ...connectBase,
      },
    },
  ];

  const hintLabel =
    agentAutomationPercent >= 70
      ? `💡 AI Evaluated: ${agentAutomationPercent}% Agent Automation Available`
      : "✨ AI Insight: 1-Click Action Plan Ready";

  const summary =
    attachedProducts.length > 0
      ? `Neutral read: this hope maps to ${attachedProducts.length} catalog item(s). Agent workflows can handle budgeting and tracking; you retain approval on checkout.`
      : "Neutral read: attach a product SKU for tighter automation. Agent workflows can still propose caps and savings triggers from your hope text.";

  return {
    summary,
    agentAutomationPercent,
    agentTasks,
    humanTasks,
    flowSteps,
    hintLabel,
    estimatedTargetBudget,
    primarySku: sku,
  };
}
