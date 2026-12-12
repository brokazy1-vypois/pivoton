import { useMemo, useState } from "react";
import { AlertCircle, Monitor } from "lucide-react";
import { buildRunnableSrcDoc } from "@/lib/prototype-sandbox";
import type { IdeationCodeBundle } from "@/types/ideation";
import { cn } from "@/lib/utils";

interface PrototypeSandboxProps {
  html?: string;
  codeBundle?: IdeationCodeBundle | null;
  envVars?: Record<string, string>;
<<<<<<< HEAD
  /** Same-origin v0 preview proxy (preferred when v0 generates Next/React apps) */
  previewSrc?: string | null;
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  title?: string;
  className?: string;
  emptyMessage?: string;
}

export function PrototypeSandbox({
  html = "",
  codeBundle = null,
  envVars = {},
<<<<<<< HEAD
  previewSrc = null,
=======
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  title = "Prototype preview",
  className,
  emptyMessage = "No runnable preview yet.",
}: PrototypeSandboxProps) {
  const [frameKey, setFrameKey] = useState(0);

  const srcDoc = useMemo(
<<<<<<< HEAD
    () => (previewSrc ? "" : buildRunnableSrcDoc(html, envVars, codeBundle)),
    [codeBundle, envVars, html, previewSrc],
=======
    () => buildRunnableSrcDoc(html, envVars, codeBundle),
    [codeBundle, envVars, html],
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
  );

  const refresh = () => setFrameKey((k) => k + 1);

<<<<<<< HEAD
  if (!previewSrc && !srcDoc) {
=======
  if (!srcDoc) {
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
    return (
      <div
        className={cn(
          "flex h-full flex-col items-center justify-center gap-3 p-8 text-center",
          className,
        )}
      >
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-dashed border-slate-700 bg-slate-900">
          <Monitor className="h-6 w-6 text-slate-600" />
        </div>
        <p className="max-w-xs text-sm text-slate-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full", className)}>
      <iframe
<<<<<<< HEAD
        key={previewSrc ? `${frameKey}-${previewSrc}` : `${frameKey}-${srcDoc.length}`}
        id="prototype-sandbox-frame"
        title={title}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        {...(previewSrc ? { src: previewSrc } : { srcDoc })}
=======
        key={`${frameKey}-${srcDoc.length}`}
        id="prototype-sandbox-frame"
        title={title}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        srcDoc={srcDoc}
>>>>>>> a7550bc7261f125830e394d316e9cc1f475c14b2
        className="absolute inset-0 h-full w-full border-0 bg-slate-950"
        onLoad={() => {
          /* force visibility after load */
        }}
      />
      <button
        type="button"
        className="sr-only"
        onClick={refresh}
        aria-label="Refresh sandbox"
      />
    </div>
  );
}

export function PrototypeSandboxError({ message }: { message: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <AlertCircle className="h-8 w-8 text-amber-400" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}
