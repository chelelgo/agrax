import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { kpis, cashFlow90Days } from "@/lib/mock-data";
import { Gauge, Banknote, FileCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/business/finances/revenue")({
  head: () => ({ meta: [{ title: "Agri-Finance · AgriOS" }, { name: "description", content: "Agri-credit scoring, cash flow and input loans." }] }),
  component: FinancePage,
});

function FinancePage() {
  const score = kpis.creditScore;
  const pct = Math.round(((score - 300) / 550) * 100);
  const factors = [
    { label: "Yield consistency (14 cycles)", value: 92 },
    { label: "Expense ratio", value: 78 },
    { label: "Module diversification", value: 88 },
    { label: "Repayment history", value: 95 },
    { label: "Data completeness", value: 70 },
  ];

  return (
    <AppShell>
      <PageHeader title="Agri-Finance" subtitle="Automated credit scoring built from your operational data" />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary to-primary/85 p-6 text-primary-foreground lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider opacity-75">Agri-Credit Score</span>
            <Gauge className="h-5 w-5 opacity-80" />
          </div>
          <div className="mt-4 font-display text-6xl font-bold leading-none">{score}</div>
          <div className="mt-2 text-sm opacity-90">Excellent · Top 12% in Nakuru region</div>
          <Progress value={pct} className="mt-5 h-2 bg-primary-foreground/15 [&>div]:bg-honey" />
          <div className="mt-1 flex justify-between text-[11px] opacity-70"><span>300</span><span>850</span></div>
          <Button
            className="mt-6 w-full bg-honey text-honey-foreground hover:bg-honey/90"
            onClick={() => toast.success("Loan request initiated", { description: "Pre-qualified up to $18,400 at 9.8% APR" })}
          >
            Request Input Loan
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Score Composition</h2>
          <p className="text-xs text-muted-foreground">Calculated from your operational data over the last 12 months.</p>
          <ul className="mt-5 space-y-4">
            {factors.map((f) => (
              <li key={f.label}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-foreground">{f.label}</span>
                  <span className="font-medium text-muted-foreground">{f.value}/100</span>
                </div>
                <Progress value={f.value} className="h-2" />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pre-qualified" value="$18.4k" icon={Banknote} tone="success" />
        <StatCard label="Outstanding" value="$0" icon={FileCheck} tone="primary" />
        <StatCard label="Projected EBITDA" value="$76.2k" icon={TrendingUp} tone="success" delta={12.6} />
        <StatCard label="Cash on Hand" value="$24.1k" icon={Banknote} tone="earth" />
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 font-display text-lg font-semibold">90-Day Cash Flow</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={cashFlow90Days} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="rev2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#rev2)" />
              <Area type="monotone" dataKey="expenses" stroke="var(--color-chart-3)" strokeWidth={2} fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </AppShell>
  );
}
