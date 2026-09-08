import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  useAccounts,
  useDashboardReport,
  useFinancialSummary,
  useLoans,
} from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import { computeCreditScore } from "@/lib/credit-score";
import { Gauge, Banknote, FileCheck, TrendingUp, Landmark, ShieldCheck, Tractor, Wheat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/business/agri-finance")({
  head: () => ({
    meta: [
      { title: "Agrax Agri-Finance" },
      { name: "description", content: "Farm credit scoring, input loans and partner financing." },
    ],
  }),
  component: AgriFinancePage,
});

/** Lending partners are a static directory, not farm data. */
const partners = [
  { name: "Equity Agri-Business", product: "Input loan — up to $8,000 @ 9.8%", icon: Landmark },
  { name: "KCB Mkulima", product: "Equipment finance — up to $40,000 @ 12.5%", icon: Tractor },
  { name: "APA Agri Insurance", product: "Crop cover — indexed to yield", icon: ShieldCheck },
  { name: "Agrax Marketplace Credit", product: "Buyer-backed advance on listed harvests", icon: Wheat },
];

function statusTone(s: string) {
  const v = s.toLowerCase();
  if (v === "paid" || v === "active") return "bg-success/15 text-success border-success/30";
  if (v === "pending") return "bg-honey/15 text-honey-foreground border-honey/30";
  if (v === "default") return "bg-destructive/15 text-destructive border-destructive/30";
  return "bg-muted text-muted-foreground border-border";
}

const money = (n: number) => `$${Math.round(n).toLocaleString()}`;

function compact(n: number) {
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(1)}k`;
  return money(n);
}

function lastNDays(n: number) {
  const end = new Date();
  const start = new Date(end.getTime() - n * 86_400_000);
  return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

function AgriFinancePage() {
  const range = lastNDays(90);
  const finance = useFinancialSummary(range);
  const dashboard = useDashboardReport(range);
  const loans = useLoans();
  const accounts = useAccounts();

  const credit = computeCreditScore(finance.data, dashboard.data, loans.data);

  const loanList = loans.data ?? [];
  const outstanding = loanList.reduce((sum, l) => sum + toNumber(l.outstandingPrincipal), 0);

  // Cash on hand = balances of asset-side accounts.
  const cashOnHand = (accounts.data ?? [])
    .filter((a) => ["cash", "bank", "asset"].includes(a.accountType.toLowerCase()))
    .reduce((sum, a) => sum + toNumber(a.currentBalance), 0);

  const netProfit = finance.data?.totals.netProfit ?? 0;
  const income = finance.data?.totals.income ?? 0;
  const monthly = finance.data?.monthly ?? [];

  return (
    <AppShell>
      <PageHeader
        title="Agrax Agri-Finance"
        subtitle="Automated farm credit built from your operational data"
        action={
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => toast.success("Application drafted", {
              description: credit.hasData
                ? `Scored ${credit.score} (${credit.band}) from your recorded data`
                : "Record income and expenses to be scored",
            })}>
            Apply for financing
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Credit score card */}
        <div className="rounded-2xl border border-border bg-[var(--navy)] p-6 text-[var(--navy-foreground)] lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider opacity-75">Agri-Credit Score</span>
            <Gauge className="h-5 w-5 opacity-80" />
          </div>
          <AsyncState
            isLoading={finance.isLoading || dashboard.isLoading}
            error={finance.error ?? dashboard.error}
            isEmpty={!credit.hasData}
            emptyMessage="Not enough data to score yet"
            emptyHint="Record transactions, crops or livestock to build a score."
          >
            <>
              <div className="mt-4 font-display text-6xl font-bold leading-none">{credit.score}</div>
              <div className="mt-2 text-sm opacity-90">{credit.band} · derived from your data</div>
              <Progress value={credit.percent} className="mt-5 h-2 bg-white/15 [&>div]:bg-honey" />
              <div className="mt-1 flex justify-between text-[11px] opacity-70"><span>300</span><span>850</span></div>
            </>
          </AsyncState>
          <Button
            className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => toast.success("Loan request initiated", {
              description: `Outstanding principal ${money(outstanding)}`,
            })}
          >
            Request Input Loan
          </Button>
        </div>

        {/* Score composition */}
        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Score composition</h2>
          <p className="text-xs text-muted-foreground">
            Weighted from figures your farm has recorded over the last 90 days.
          </p>
          <ul className="mt-5 space-y-4">
            {credit.factors.map((f) => (
              <li key={f.label}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-foreground">
                    {f.label}
                    <span className="ml-2 text-xs text-muted-foreground">
                      ×{f.weight.toFixed(2)}
                    </span>
                  </span>
                  <span className="font-medium text-muted-foreground">{f.value}/100</span>
                </div>
                <Progress value={f.value} className="h-2" />
                <div className="mt-1 text-[11px] text-muted-foreground/70">{f.detail}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Income (90d)" value={compact(income)} icon={Banknote} tone="success" />
        <StatCard label="Outstanding debt" value={compact(outstanding)} icon={FileCheck} tone="primary" />
        <StatCard label="Net profit (90d)" value={compact(netProfit)} icon={TrendingUp} tone={netProfit >= 0 ? "success" : "earth"} />
        <StatCard label="Cash on hand" value={compact(cashOnHand)} icon={Banknote} tone="honey" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Cash flow */}
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-semibold">Cash flow (90 days)</h2>
          <div className="h-64">
            <AsyncState
              isLoading={finance.isLoading}
              error={finance.error}
              isEmpty={monthly.length === 0}
              emptyMessage="No transactions in this period"
              emptyHint="Record income or expenses to chart cash flow."
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rev-af" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 10, fontSize: 12 }} />
                  <Area type="monotone" dataKey="income" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#rev-af)" />
                  <Area type="monotone" dataKey="expense" stroke="var(--color-chart-3)" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </AsyncState>
          </div>
        </div>

        {/* Partners */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 font-display text-lg font-semibold">Partner institutions</h2>
          <ul className="space-y-3">
            {partners.map((p) => (
              <li key={p.name} className="flex items-start gap-3 rounded-lg border border-border/70 p-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <p.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.product}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Loans */}
      <div className="mt-6 rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-5">
          <div>
            <h2 className="font-display text-lg font-semibold">Loans</h2>
            <p className="text-xs text-muted-foreground">Financing recorded against this organization.</p>
          </div>
          <Badge variant="outline">{loanList.length} total</Badge>
        </div>
        <AsyncState
          isLoading={loans.isLoading}
          error={loans.error}
          isEmpty={loanList.length === 0}
          emptyMessage="No loans recorded"
          emptyHint="Add a loan to track principal, interest and repayment."
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loan no.</TableHead>
                <TableHead>Lender</TableHead>
                <TableHead>Principal</TableHead>
                <TableHead>Outstanding</TableHead>
                <TableHead>Rate</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead>Start</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loanList.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-mono text-xs">{l.loanNumber}</TableCell>
                  <TableCell className="text-sm">{l.lender}</TableCell>
                  <TableCell className="font-mono-tight text-sm">{money(toNumber(l.principalAmount))}</TableCell>
                  <TableCell className="font-mono-tight text-sm">{money(toNumber(l.outstandingPrincipal))}</TableCell>
                  <TableCell className="text-sm">{toNumber(l.interestRate).toFixed(2)}%</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{l.purpose ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{l.startDate?.slice(0, 10)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusTone(l.status)}>{l.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </AsyncState>
      </div>
    </AppShell>
  );
}
