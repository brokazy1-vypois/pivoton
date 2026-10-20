import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const TYPING_MS = 45;
const ERASING_MS = 26;
const PAUSE_MS = 5000;

type Phase = "typing" | "pause" | "erasing";

function formatPrice(amount: number): string {
  return `$${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

function buildRotatingPhrases(input: {
  agentAutomationPercent: number;
  estimatedPrice: number | null;
  hasProducts: boolean;
}): string[] {
  const { agentAutomationPercent, estimatedPrice, hasProducts } = input;
  const pricePhrase =
    estimatedPrice != null
      ? `🏷️ Affordable! Only ${formatPrice(estimatedPrice)} to pursue`
      : hasProducts
        ? "🏷️ Attached SKUs — see your pursuit cost"
        : "🏷️ Set a target budget in Auto Shop";

  return [
    "✨ Good idea, never seen before!",
    "💡 Do you want to see the AI validation?",
    "🚀 Wanna know the steps to achieve this?",
    pricePhrase,
    `⚡ AI Evaluated: ${agentAutomationPercent}% Agent Automation Available`,
    "🌊 Siri-style plan — agent vs human split",
    "✅ Tap for your horizontal action flow",
    "🔮 Smart caps align with this hope",
  ];
}

export interface DynamicTypewriterBadgeProps {
  postId: string;
  postContent: string;
  agentAutomationPercent: number;
  estimatedPrice: number | null;
  hasAttachedProducts: boolean;
  onClick: () => void;
  className?: string;
}

export function DynamicTypewriterBadge({
  postId,
  postContent,
  agentAutomationPercent,
  estimatedPrice,
  hasAttachedProducts,
  onClick,
  className,
}: DynamicTypewriterBadgeProps) {
  const phrases = useMemo(
    () =>
      buildRotatingPhrases({
        agentAutomationPercent,
        estimatedPrice,
        hasProducts: hasAttachedProducts,
      }),
    [agentAutomationPercent, estimatedPrice, hasAttachedProducts],
  );

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [phase, setPhase] = useState<Phase>("typing");
  const [cursorVisible, setCursorVisible] = useState(true);

  const phraseIndexRef = useRef(phraseIndex);
  const phaseRef = useRef(phase);
  phraseIndexRef.current = phraseIndex;
  phaseRef.current = phase;

  const fullPhrase = phrases[phraseIndex] ?? phrases[0] ?? "";

  useEffect(() => {
    setPhraseIndex(0);
    setDisplayText("");
    setPhase("typing");
  }, [postId, postContent, phrases]);

  useEffect(() => {
    const blink = window.setInterval(() => {
      setCursorVisible((v) => !v);
    }, 530);
    return () => window.clearInterval(blink);
  }, []);

  const advancePhrase = useCallback(() => {
    setPhraseIndex((i) => (i + 1) % phrases.length);
    setDisplayText("");
    setPhase("typing");
  }, [phrases.length]);

  useEffect(() => {
    if (phrases.length === 0) return;

    const target = phrases[phraseIndexRef.current] ?? "";

    if (phaseRef.current === "typing") {
      if (displayText.length < target.length) {
        const t = window.setTimeout(() => {
          setDisplayText(target.slice(0, displayText.length + 1));
        }, TYPING_MS);
        return () => window.clearTimeout(t);
      }
      setPhase("pause");
      return;
    }

    if (phaseRef.current === "pause") {
      const t = window.setTimeout(() => setPhase("erasing"), PAUSE_MS);
      return () => window.clearTimeout(t);
    }

    if (phaseRef.current === "erasing") {
      if (displayText.length > 0) {
        const t = window.setTimeout(() => {
          setDisplayText((prev) => prev.slice(0, -1));
        }, ERASING_MS);
        return () => window.clearTimeout(t);
      }
      advancePhrase();
    }
  }, [displayText, phase, phrases, advancePhrase]);

  return (
    <motion.button
      type="button"
      data-post-id={postId}
      onClick={onClick}
      className={cn(
        "hope-idea-typewriter-badge group relative ml-auto max-w-[min(100%,20rem)] shrink-0 overflow-hidden rounded-full border border-emerald-500/45 bg-[#1E293B]/90 px-3 py-1.5 text-left text-[11px] font-medium leading-snug text-emerald-50 shadow-[0_0_16px_rgba(16,185,129,0.15)] backdrop-blur-sm transition-[box-shadow,border-color] hover:border-emerald-400 hover:shadow-[0_0_24px_rgba(16,185,129,0.35)] sm:ml-0",
        className,
      )}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.98 }}
      aria-label={`AI hint: ${fullPhrase}. Open AI Idea Evaluator.`}
    >
      <span className="hope-idea-hint-shimmer pointer-events-none absolute inset-0 opacity-40" aria-hidden />
      <span
        className="relative z-[1] inline-flex min-h-[1.25rem] items-center whitespace-nowrap"
        aria-live="polite"
      >
        <motion.span
          key={phraseIndex}
          initial={{ opacity: 0.85 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {displayText}
        </motion.span>
        <span
          className={cn(
            "ml-px inline-block w-[2px] translate-y-px bg-emerald-300",
            cursorVisible && phase !== "pause" ? "opacity-90" : "opacity-40",
          )}
          style={{ height: "0.85em" }}
          aria-hidden
        />
      </span>
    </motion.button>
  );
}
