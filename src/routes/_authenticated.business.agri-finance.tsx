import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { kpis, cashFlow90Days } from "@/lib/mock-data";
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

const loanApplications = [
  { id: "LA-2026-041", type: "Input loan", amount: 4800, purpose: "Fertiliser + certified maize seed", partner: "Equity Agri-Business", status: "Approved", submitted: "2026-06-14" },
  { id: "LA-2026-039", type: "Equipment", amount: 12500, purpose: "Sprayer + irrigation pump", partner: "KCB Mkulima", status: "Under Review", submitted: "2026-06-22" },
  { id: "LA-2026-036", type: "Crop insurance", amount: 900, purpose: "Season A maize 24 acres", partner: "APA Agri", status: "Disbursed", submitted: "2026-05-30" },
];

const partners = [
  { name: "Equity Agri-Business", product: "Input loan — up to $8,000 @ 9.8%", icon: Landmark },
  { name: "KCB Mkulima", product: "Equipment finance — up to $40,000 @ 12.5%", icon: Tractor },
  { name: "APA Agri Insurance", product: "Crop cover — indexed to yield", icon: ShieldCheck },
  { name: "Agrax Marketplace Credit", product: "Buyer-backed advance on listed harvests", icon: Wheat },
];

function statusTone(s: string) {
  if (s === "Approved" || s === "Disbursed") return "bg-success/15 text-success border-success/30";
  if (s === "Under Review") return "bg-honey/15 text-honey-foreground border-honey/30";
  return "bg-muted text-muted-foreground border-border";
}

function AgriFinancePage() {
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
      <PageHeader
        title="Agrax Agri-Finance"
        subtitle="Automated farm credit built from your operational data"
        action={
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => toast.success("Application drafted", { description: "Pre-qualified up to $18,400 at 9.8% APR" })}>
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
          <div className="mt-4 font-display text-6xl font-bold leading-none">{score}</div>
          <div className="mt-2 text-sm opacity-90">Excellent · Top 12% in Nakuru region</div>
          <Progress value={pct} className="mt-5 h-2 bg-white/15 [&>div]:bg-honey" />
          <div className="mt-1 flex justify-between text-[11px] opacity-70"><span>300</span><span>850</span></div>
          <Button
            className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => toast.success("Loan request initiated", { description: "Pre-qualified up to $18,400 at 9.8% APR" })}
          >
            Request Input Loan
          </Button>
        </div>

        {/* Score composition */}
        <div className="rounded-2xl border border-border bg-card p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Score composition</h2>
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

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pre-qualified" value="$18.4k" icon={Banknote} tone="success" />
        <StatCard label="Outstanding" value="$4.8k" icon={FileCheck} tone="primary" />
        <StatCard label="Projected EBITDA" value="$76.2k" icon={TrendingUp} tone="success" delta={12.6} />
        <StatCard label="Cash on hand" value="$24.1k" icon={Banknote} tone="honey" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Cash flow */}
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-semibold">90-day cash flow</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashFlow90Days} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev-af" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#rev-af)" />
                <Area type="monotone" dataKey="expenses" stroke="var(--color-chart-3)" strokeWidth={2} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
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

      {/* Applications */}
      <div className="mt-6 rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-5">
          <div>
            <h2 className="font-display text-lg font-semibold">Loan applications</h2>
            <p className="text-xs text-muted-foreground">All financing requests submitted via Agrax.</p>
          </div>
          <Badge variant="outline">{loanApplications.length} total</Badge>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Purpose</TableHead>
              <TableHead>Partner</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loanApplications.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-mono text-xs">{l.id}</TableCell>
                <TableCell className="text-sm">{l.type}</TableCell>
                <TableCell className="font-mono-tight text-sm">${l.amount.toLocaleString()}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{l.purpose}</TableCell>
                <TableCell className="text-sm">{l.partner}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{l.submitted}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusTone(l.status)}>{l.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
