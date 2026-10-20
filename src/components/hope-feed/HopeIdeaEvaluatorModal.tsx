import { useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Bot, ChevronRight, UserRound } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { evaluateHopeIdea } from "@/lib/hope-idea-evaluator";
import type { ErpInventoryItem } from "@/types/erp";
import type { HopePost } from "@/types/hope-post";
import type { IdeaFlowStep } from "@/types/hope-idea-evaluator";

interface HopeIdeaEvaluatorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: HopePost;
  attachedProducts: ErpInventoryItem[];
}

function FlowConnector({ active }: { active: boolean }) {
  return (
    <motion.div
      className="flex shrink-0 items-center px-1 sm:px-2"
      initial={{ opacity: 0, scaleX: 0.4 }}
      animate={{ opacity: 1, scaleX: 1 }}
      transition={{ duration: 0.35 }}
      aria-hidden
    >
      <div
        className={cn(
          "h-0.5 w-6 sm:w-10",
          active
            ? "bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]"
            : "border-t border-dashed border-muted-foreground/40 bg-transparent",
        )}
      />
      <ArrowRight
        className={cn(
          "h-4 w-4 shrink-0",
          active ? "text-emerald-400" : "text-muted-foreground/50",
        )}
      />
    </motion.div>
  );
}

function FlowStepCard({
  step,
  index,
  onNavigate,
}: {
  step: IdeaFlowStep;
  index: number;
  onNavigate: (step: IdeaFlowStep) => void;
}) {
  return (
    <motion.div
      className="flex min-w-[200px] max-w-[220px] flex-col rounded-xl border border-border/80 bg-surface-2/80 p-4 shadow-sm backdrop-blur-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.35 }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{step.title}</p>
        <Badge variant="outline" className="text-[9px] uppercase tracking-wide">
          {step.kind === "agent" ? "Agent" : step.kind === "human" ? "HITL" : "Mixed"}
        </Badge>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {step.keywords.map((kw) => (
          <span
            key={kw}
            className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary"
          >
            {kw}
          </span>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5 text-[11px] leading-snug text-muted-foreground">
        {step.actionItems.map((item) => (
          <li key={item}>· {item}</li>
        ))}
      </ul>
      {step.connectPair ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-3 h-auto justify-between px-2 py-1.5 text-[11px] text-emerald-300 hover:bg-emerald-500/10 hover:text-emerald-200"
          onClick={() => onNavigate(step)}
        >
          <span className="text-left">{step.connectPair.label}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </Button>
      ) : null}
    </motion.div>
  );
}

export function HopeIdeaEvaluatorModal({
  open,
  onOpenChange,
  post,
  attachedProducts,
}: HopeIdeaEvaluatorModalProps) {
  const navigate = useNavigate();

  const evaluation = useMemo(
    () =>
      evaluateHopeIdea({
        hopeText: post.content,
        hopePostId: post.id,
        attachedProducts,
      }),
    [post.content, post.id, attachedProducts],
  );

  const handleFlowNavigate = (step: IdeaFlowStep) => {
    const pair = step.connectPair;
    if (!pair) return;

    onOpenChange(false);
    void navigate({
      to: "/shop",
      search: {
        tab: "auto-shop",
        action: pair.action,
        ...(pair.targetBudget != null
          ? { target_budget: String(Math.round(pair.targetBudget * 100) / 100) }
          : {}),
        ...(pair.sku ? { sku: pair.sku } : {}),
        hope_post_id: pair.hopePostId ?? post.id,
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto border-border/80 bg-[#0f172a]/95">
        <DialogHeader>
          <DialogTitle className="text-xl">AI Idea Evaluator</DialogTitle>
          <DialogDescription className="text-left text-sm leading-relaxed">
            {evaluation.summary}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge className="bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/20">
            {evaluation.agentAutomationPercent}% agent automation
          </Badge>
          {evaluation.estimatedTargetBudget != null ? (
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-100/90">
              Target ~${evaluation.estimatedTargetBudget.toFixed(2)}
            </Badge>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-cyan-100">
              <Bot className="h-4 w-4 text-cyan-300" />
              Agent tasks
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
              {evaluation.agentTasks.map((t) => (
                <li key={t}>· {t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-100">
              <UserRound className="h-4 w-4 text-violet-300" />
              Human tasks (HITL)
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted-foreground">
              {evaluation.humanTasks.map((t) => (
                <li key={t}>· {t}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Action plan flow
          </p>
          <div className="mt-3 flex items-stretch overflow-x-auto pb-2 pt-1">
            {evaluation.flowSteps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <FlowStepCard step={step} index={index} onNavigate={handleFlowNavigate} />
                {index < evaluation.flowSteps.length - 1 ? (
                  <FlowConnector active={index < evaluation.flowSteps.length - 1} />
                ) : null}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            className="bg-emerald-600 hover:bg-emerald-500"
            onClick={() => handleFlowNavigate(evaluation.flowSteps[0]!)}
          >
            Open Auto Shop
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
