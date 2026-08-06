import { createFileRoute } from "@tanstack/react-router";
import { IdCard, ScanFace, FileText, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/loans")({
  head: () => ({
    meta: [
      { title: "Margin Loans — Pivoton Salary-Backed Credit" },
      {
        name: "description",
        content:
          "Request a margin loan of up to one month's salary with ID, face-scan and labor-contract verification, then track how much is spent versus invested inside Pivoton.",
      },
      { property: "og:title", content: "Pivoton Margin Loans" },
      {
        property: "og:description",
        content: "Salary-backed credit with full KYC and a spend-versus-invested management view.",
      },
    ],
  }),
  component: Loans,
});

const steps = [
  { icon: IdCard, title: "Government ID", note: "Front and back, unexpired", done: true },
  { icon: ScanFace, title: "Face scan", note: "Liveness check against your ID", done: true },
  { icon: FileText, title: "Labor contract", note: "Confirms employment and salary", done: false },
];

const allocation = [
  { label: "Under investment in Pivoton", amount: 2100, tone: "bg-primary" },
  { label: "Spent via POS / partners", amount: 640, tone: "bg-gold" },
  { label: "Available", amount: 460, tone: "bg-secondary" },
];

function Loans() {
  const total = allocation.reduce((s, a) => s + a.amount, 0);

  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="text-4xl font-semibold sm:text-5xl">Margin loans</h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
        Borrow up to one month of verified salary. Verification is required before disbursement, and
        every dollar is tracked after it lands.
      </p>

      <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="panel p-8">
          <h2 className="text-lg font-semibold">Verification</h2>
          <div className="mt-7 space-y-6">
            {steps.map((s) => (
              <div key={s.title} className="flex items-start gap-4">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${
                    s.done ? "border-primary/50 bg-primary/10 text-primary" : "border-border text-muted-foreground"
                  }`}
                >
                  {s.done ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
                </span>
                <div>
                  <div className="text-sm font-medium">{s.title}</div>
                  <p className="text-xs text-muted-foreground">{s.note}</p>
                </div>
                {s.done && (
                  <Badge variant="secondary" className="ml-auto">
                    Verified
                  </Badge>
                )}
              </div>
            ))}
          </div>
          <Button className="mt-8 w-full" onClick={() => toast("Document upload coming soon")}>
            Upload labor contract
          </Button>
        </div>

        <div className="panel p-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Disbursed loan</h2>
            <span className="font-display text-2xl font-semibold text-primary">
              ${total.toLocaleString()}
            </span>
          </div>

          <div className="mt-7 flex h-2.5 overflow-hidden rounded-full">
            {allocation.map((a) => (
              <span
                key={a.label}
                className={a.tone}
                style={{ width: `${(a.amount / total) * 100}%` }}
              />
            ))}
          </div>

          <ul className="mt-7 space-y-4">
            {allocation.map((a) => (
              <li key={a.label} className="flex items-center gap-3 text-sm">
                <span className={`h-2 w-2 rounded-full ${a.tone}`} />
                <span className="text-muted-foreground">{a.label}</span>
                <span className="ml-auto font-medium">${a.amount.toLocaleString()}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 space-y-2 border-t border-border pt-6">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Repayment cycle</span>
              <span className="text-foreground">18 of 30 days</span>
            </div>
            <Progress value={60} />
          </div>

          <Button
            variant="secondary"
            className="mt-7 w-full"
            onClick={() => toast("Card repayment coming soon")}
          >
            Repay early
          </Button>
        </div>
      </div>
    </div>
  );
}
