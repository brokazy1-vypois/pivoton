import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const PERSONA_PRESETS: { label: string; text: string }[] = [
  {
    label: "Friendly",
    text: "Warm and approachable. Short sentences, positive energy, occasional emoji when natural.",
  },
  {
    label: "Executive",
    text: "Professional investor tone. Decisive, concise, focus on outcomes and next steps.",
  },
  {
    label: "Concise",
    text: "Reply in one or two short sentences. No filler. Direct answers only.",
  },
  {
    label: "Technical",
    text: "Precise, technical co-founder voice. Clear terminology, structured reasoning, no hype.",
  },
];

interface ChatPersonaPromptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  value: string;
  onSave: (value: string) => void;
}

export function ChatPersonaPromptModal({
  open,
  onOpenChange,
  title,
  description,
  value,
  onSave,
}: ChatPersonaPromptModalProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  const appendPreset = (text: string) => {
    setDraft((current) => (current.trim() ? `${current.trim()}\n\n${text}` : text));
  };

  const handleSave = () => {
    onSave(draft.trim());
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-slate-800 bg-slate-950 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-slate-100">{title}</DialogTitle>
          <DialogDescription className="text-muted-foreground">{description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-1.5">
          {PERSONA_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => appendPreset(preset.text)}
              className={cn(
                "rounded-full border border-slate-700 bg-slate-900/80 px-2.5 py-0.5 text-[10px] font-medium text-cyan-300",
                "transition-colors hover:border-cyan-500/40 hover:bg-cyan-500/10",
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Describe how AI should act, tone, context, and key details to remember…"
          className="min-h-[160px] resize-y border-slate-700 bg-slate-900/80 text-sm text-slate-100"
        />

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            className="bg-emerald-600 hover:bg-emerald-500"
            onClick={handleSave}
          >
            Save persona
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PersonaPromptConfigureLink({
  children,
  onClick,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "mt-1 flex cursor-pointer items-center gap-1 text-xs text-cyan-400 underline transition-colors hover:text-cyan-300",
        className,
      )}
    >
      {children}
    </button>
  );
}
