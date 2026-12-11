import { Bot } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ChatPersonaToggleProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  compact?: boolean;
}

export function ChatPersonaToggle({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  compact = false,
}: ChatPersonaToggleProps) {
  const shellClass = cn(
    "flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors",
    checked && !disabled
      ? "border-cyan-500/35 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 shadow-[0_0_14px_rgba(16,185,129,0.28)]"
      : "border-slate-800 bg-slate-950/40",
    disabled && "opacity-50",
  );

  return (
    <TooltipProvider delayDuration={200}>
      <div className={shellClass}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
              disabled={disabled}
            >
              <Bot
                className={cn(
                  "h-4 w-4 shrink-0",
                  checked && !disabled ? "text-emerald-400" : "text-slate-500",
                )}
              />
              {!compact ? (
                <span className="truncate text-xs font-medium text-slate-200">{label}</span>
              ) : (
                <span className="sr-only">{label}</span>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs bg-slate-900 text-slate-100">
            When active, AI impersonates your profile to auto-reply in chats.
          </TooltipContent>
        </Tooltip>
        <Switch
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          aria-label={label}
          className={cn(
            "shrink-0 data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-slate-700",
            checked && !disabled && "shadow-[0_0_10px_rgba(34,211,238,0.35)]",
          )}
        />
      </div>
    </TooltipProvider>
  );
}
