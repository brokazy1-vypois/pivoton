import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bot, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { HopeFeedGoalLocksSection } from "@/components/shop/HopeFeedGoalLocksSection";
import {
  DailyScheduledPurchasesCarousel,
  type DailyScheduledPurchasesCarouselHandle,
} from "@/components/shop/DailyScheduledPurchasesCarousel";
import { buildScheduledPurchaseCarousel } from "@/lib/auto-shop-scheduled-engine";
import {
  readSavingsPool,
  reconcileGoalPauses,
  syncSavingsPoolWithBudget,
} from "@/services/auto-shop-savings-pool";
import { AutoShopDailyBudgetField } from "@/components/shop/AutoShopDailyBudgetField";
import { computeDefaultDailyAllocation } from "@/lib/auto-shop-daily-budget";
import type { ErpInventoryItem } from "@/types/erp";
import { useAuth } from "@/context/AuthContext";
import { useUserBalance } from "@/context/UserBalanceContext";
import {
  buildAutoShopOptimizationSummary,
  computeBudgetHealth,
  readAutoShopSettings,
  removeHopeGoalLock,
  saveAutoShopSettings,
  upsertHopeGoalLock,
  type AutoShopBudgetSettings,
  type HopeGoalLock,
} from "@/services/auto-shop-budget";
import { cn } from "@/lib/utils";

export interface AutoShopDeepLinkContext {
  action?: string;
  targetBudget?: number;
  sku?: string;
  hopePostId?: string;
}

interface AutoShopPanelProps {
  deepLink?: AutoShopDeepLinkContext;
  onConsumedDeepLink?: () => void;
  catalog?: ErpInventoryItem[];
  catalogLoading?: boolean;
  onViewProduct?: (item: ErpInventoryItem) => void;
  onCheckout?: (item: ErpInventoryItem) => void;
}

const REMAINING_HEALTH_BAR: Record<"green" | "amber" | "red", string> = {
  green: "bg-[#10B981]",
  amber: "bg-[#F59E0B]",
  red: "bg-[#EF4444]",
};

export function AutoShopPanel({
  deepLink,
  onConsumedDeepLink,
  catalog = [],
  catalogLoading = false,
  onViewProduct,
  onCheckout,
}: AutoShopPanelProps) {
  const { user } = useAuth();
  const { balance } = useUserBalance();
  const cashFlow = useMemo(
    () => ({ availableBalance: balance?.available_balance }),
    [balance?.available_balance],
  );
  const [settings, setSettings] = useState<AutoShopBudgetSettings>(() =>
    readAutoShopSettings(user?.id),
  );
  const [lockPendingUnlock, setLockPendingUnlock] = useState<HopeGoalLock | null>(null);
  const [savingsPool, setSavingsPool] = useState(() => readSavingsPool(user?.id));
  const carouselRef = useRef<DailyScheduledPurchasesCarouselHandle>(null);

  useEffect(() => {
    setSettings(readAutoShopSettings(user?.id));
    setSavingsPool(readSavingsPool(user?.id));
  }, [user?.id]);

  const health = useMemo(
    () => computeBudgetHealth(settings, cashFlow),
    [settings, cashFlow],
  );

  useEffect(() => {
    let pool = syncSavingsPoolWithBudget({
      userId: user?.id,
      dayKey: settings.dayKey,
      spentToday: settings.spentToday,
      dailyAllocation: settings.dailyAllocation,
      overDaily: health.overDaily,
    });
    pool = reconcileGoalPauses({
      userId: user?.id,
      hopeLocks: settings.hopeLocks,
      pool,
      spendingBlocked: health.overDaily || health.overMonthly,
    });
    setSavingsPool(pool);
  }, [
    health.overDaily,
    health.overMonthly,
    settings.dayKey,
    settings.dailyAllocation,
    settings.hopeLocks,
    settings.spentToday,
    user?.id,
  ]);

  const scheduledPlan = useMemo(
    () =>
      buildScheduledPurchaseCarousel({
        catalog,
        hopeLocks: settings.hopeLocks,
        dailyAllocation: settings.dailyAllocation,
        savingsPool,
        overDaily: health.overDaily,
        overMonthly: health.overMonthly,
      }),
    [
      catalog,
      health.overDaily,
      health.overMonthly,
      savingsPool,
      settings.dailyAllocation,
      settings.hopeLocks,
    ],
  );
  const optimizationCopy = useMemo(
    () => buildAutoShopOptimizationSummary(settings, cashFlow),
    [settings, cashFlow],
  );

  const forecastMarkerPercent =
    settings.monthlyCap > 0
      ? Math.min(100, (health.systemForecastMaxLimit / settings.monthlyCap) * 100)
      : 0;

  const persist = useCallback(
    (next: AutoShopBudgetSettings) => {
      const saved = saveAutoShopSettings(user?.id, next);
      setSettings(saved);
      return saved;
    },
    [user?.id],
  );

  const appliedDeepLinkRef = useRef<string | null>(null);

  useEffect(() => {
    if (!deepLink?.action) return;

    const signature = [
      deepLink.action,
      deepLink.hopePostId ?? "",
      deepLink.sku ?? "",
      deepLink.targetBudget ?? "",
    ].join("|");
    if (appliedDeepLinkRef.current === signature) return;
    appliedDeepLinkRef.current = signature;

    let next = readAutoShopSettings(user?.id);

    if (deepLink.targetBudget != null && deepLink.targetBudget > 0) {
      const suggestedDaily = Math.max(
        5,
        Math.round((deepLink.targetBudget / 14) * 100) / 100,
      );
      if (deepLink.action === "set_spending_cap" || deepLink.action === "configure_auto_shop") {
        next = {
          ...next,
          monthlyCap: Math.max(next.monthlyCap, Math.ceil(deepLink.targetBudget * 1.2)),
          dailyAllocation: Math.max(next.dailyAllocation, suggestedDaily),
        };
      }
    }

    if (deepLink.hopePostId && deepLink.targetBudget != null) {
      next = upsertHopeGoalLock(user?.id, {
        hopePostId: deepLink.hopePostId,
        label: deepLink.sku ? `Hope lock · ${deepLink.sku}` : "Hope Feed goal lock",
        targetBudget: deepLink.targetBudget,
        sku: deepLink.sku ?? null,
      });
    } else {
      next = saveAutoShopSettings(user?.id, next);
    }

    setSettings(next);

    const linkHealth = computeBudgetHealth(next, cashFlow);
    if (linkHealth.overDaily || linkHealth.overMonthly) {
      toast.warning("Budget limit reached", {
        description: "Auto Shop agent paused placements until caps are adjusted.",
      });
    } else if (deepLink.action === "configure_auto_shop") {
      toast.success("Auto Shop configured from Hope Feed", {
        description: "Caps updated and hope goal lock synced.",
      });
    }

    onConsumedDeepLink?.();
  }, [cashFlow, deepLink, onConsumedDeepLink, user?.id]);

  return (
    <div className="mt-6 space-y-6">
      {onViewProduct && onCheckout ? (
        <DailyScheduledPurchasesCarousel
          ref={carouselRef}
          userId={user?.id}
          items={scheduledPlan.items}
          accumulatedSurplus={scheduledPlan.accumulatedSurplus}
          effectiveDailyPool={scheduledPlan.effectiveDailyPool}
          scheduledTotal={scheduledPlan.scheduledTotal}
          eligibleGoalCount={scheduledPlan.eligibleGoalCount}
          catalog={catalog}
          loading={catalogLoading}
          onViewProduct={onViewProduct}
          onCheckout={onCheckout}
        />
      ) : null}

      <div className="panel overflow-hidden p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-400" />
              <h2 className="text-xl font-semibold">Auto Shop</h2>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              AI spending optimization tracks smart order placements, enforces your caps, and aligns
              purchases with Hope Feed savings locks.
            </p>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "border-emerald-500/30",
              health.overMonthly || health.overDaily
                ? "text-amber-200"
                : "text-emerald-200",
            )}
          >
            {health.overMonthly || health.overDaily ? "Enforcement active" : "Agent monitoring"}
          </Badge>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="monthly-cap">Maximum monthly spending cap</Label>
            <Input
              id="monthly-cap"
              type="number"
              min={0}
              step={10}
              value={settings.monthlyCap}
              onChange={(e) => {
                const monthlyCap = Number.parseFloat(e.target.value) || 0;
                const recommended = computeDefaultDailyAllocation(monthlyCap);
                const keepCustom =
                  settings.dailyAllocationAiApproved &&
                  settings.aiApprovedDailyAllocation != null;
                persist({
                  ...settings,
                  monthlyCap,
                  dailyAllocation: keepCustom ? settings.dailyAllocation : recommended,
                  ...(keepCustom
                    ? {}
                    : {
                        dailyAllocationAiApproved: false,
                        aiApprovedDailyAllocation: null,
                      }),
                });
              }}
            />
          </div>
          <AutoShopDailyBudgetField
            monthlyCap={settings.monthlyCap}
            dailyAllocation={settings.dailyAllocation}
            dailyAllocationAiApproved={settings.dailyAllocationAiApproved}
            aiApprovedDailyAllocation={settings.aiApprovedDailyAllocation}
            onChange={(next) => {
              persist({
                ...settings,
                dailyAllocation: next.dailyAllocation,
                dailyAllocationAiApproved: next.dailyAllocationAiApproved ?? false,
                aiApprovedDailyAllocation: next.aiApprovedDailyAllocation ?? null,
              });
            }}
          />
        </div>

        <div className="my-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Used this month
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-slate-100">
                ${settings.spentThisMonth.toFixed(2)}
              </span>
              <span className="text-xs tabular-nums text-slate-400">
                / ${settings.monthlyCap.toFixed(2)} cap
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Current utilization out of ${settings.monthlyCap.toFixed(2)} monthly cap
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Remaining available budget
            </p>
            <p
              className={cn(
                "mt-2 text-2xl font-bold tabular-nums",
                health.overMonthly
                  ? "text-[#EF4444]"
                  : health.remainingHealth === "amber"
                    ? "text-[#F59E0B]"
                    : "text-emerald-400",
              )}
            >
              ${health.monthlyRemaining.toFixed(2)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-slate-400">
              ${health.monthlyRemaining.toFixed(2)} remaining out of $
              {settings.monthlyCap.toFixed(2)} cap
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Amount available to spend for the rest of this month
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#334155]/50 bg-[#0f172a]/40 px-3 py-2">
          <Badge
            variant="outline"
            className="border-cyan-500/30 bg-cyan-500/5 text-[10px] font-normal text-cyan-100/90"
          >
            🤖 AI Forecasted Safe Cap: ${health.systemForecastMaxLimit.toFixed(2)}
          </Badge>
          {health.capExceedsForecast ? (
            <p className="text-[11px] text-amber-200/85">
              Your monthly cap exceeds the AI safety forecast — agent may throttle placements.
            </p>
          ) : (
            <p className="text-[11px] text-slate-500">
              Based on wallet cash flow, hope locks, and days left in the month.
            </p>
          )}
        </div>

        <div className="mt-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/90">Monthly utilization</span>
            <span className="tabular-nums">
              Spent: ${settings.spentThisMonth.toFixed(2)} | Remaining: $
              {health.monthlyRemaining.toFixed(2)} | Max cap: ${settings.monthlyCap.toFixed(2)}
            </span>
          </div>
          <div
            className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#334155]/60"
            role="progressbar"
            aria-valuenow={health.utilizationPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Monthly budget utilization"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                REMAINING_HEALTH_BAR[health.remainingHealth],
                health.overMonthly && "animate-pulse",
              )}
              style={{ width: `${health.utilizationPercent}%` }}
            />
            {settings.monthlyCap > 0 && forecastMarkerPercent > 0 && forecastMarkerPercent < 100 ? (
              <div
                className="pointer-events-none absolute inset-y-0 z-[1] w-0 border-l-2 border-dashed border-violet-300/90"
                style={{ left: `${forecastMarkerPercent}%` }}
                title={`AI forecast cap $${health.systemForecastMaxLimit.toFixed(2)}`}
                aria-hidden
              />
            ) : null}
          </div>
          <p className="text-[10px] text-muted-foreground">
            Dashed marker = AI system forecast cap (${health.systemForecastMaxLimit.toFixed(2)})
          </p>
          <div className="flex justify-between pt-1 text-xs text-muted-foreground">
            <span>Today</span>
            <span className="tabular-nums">
              ${settings.spentToday.toFixed(2)} / ${settings.dailyAllocation.toFixed(2)}
            </span>
          </div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#334155]/40">
            <div
              className="h-full rounded-full bg-emerald-500/70 transition-all duration-500"
              style={{
                width: `${
                  settings.dailyAllocation > 0
                    ? Math.min(
                        100,
                        Math.round((settings.spentToday / settings.dailyAllocation) * 100),
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-6"
          onClick={() => {
            persist({
              ...settings,
              lastWarningAt: new Date().toISOString(),
            });
            toast.message("Spending check", {
              description: `Remaining today: $${health.dailyRemaining.toFixed(2)} · month: $${health.monthlyRemaining.toFixed(2)}`,
            });
          }}
        >
          Run daily spending check
        </Button>
      </div>

      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6">
        <div className="flex items-start gap-3">
          <Bot className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-emerald-100">AI spending optimization</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{optimizationCopy}</p>
            {(health.overDaily || health.overMonthly) && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                Daily or monthly cap hit — in-app warnings are active and agent checkout is blocked.
              </div>
            )}
          </div>
        </div>
      </div>

      <HopeFeedGoalLocksSection
        locks={settings.hopeLocks}
        eligibleByHopePostId={scheduledPlan.eligibleByHopePostId}
        onRequestUnlock={setLockPendingUnlock}
        onFocusEligibleGoal={(hopePostId) => {
          carouselRef.current?.focusGoalCard(hopePostId);
        }}
      />

      <AlertDialog
        open={Boolean(lockPendingUnlock)}
        onOpenChange={(open) => {
          if (!open) setLockPendingUnlock(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unlock reserved budget?</AlertDialogTitle>
            <AlertDialogDescription>
              {lockPendingUnlock
                ? `Are you sure you want to unlock this $${lockPendingUnlock.targetBudget.toFixed(2)} reserved budget? It will return to your remaining available monthly pool.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-500"
              onClick={(event) => {
                event.preventDefault();
                if (!lockPendingUnlock) return;
                const next = removeHopeGoalLock(user?.id, lockPendingUnlock.hopePostId);
                setSettings(next);
                setLockPendingUnlock(null);
                toast.success("Budget unlocked", {
                  description: `$${lockPendingUnlock.targetBudget.toFixed(2)} returned to your monthly allowance.`,
                });
              }}
            >
              Unlock
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
