import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, PageHeader } from "@/components/ui-bits";
import {
  Wallet, TrendingUp, Beef, Sprout, Hexagon, Egg, Gauge, AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, LineChart, Line, Legend,
} from "recharts";
import { kpis, cashFlow90Days, dailyProduction, healthLogs, plots } from "@/lib/mock-data";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · AgriOS" },
      { name: "description", content: "Farm health and profitability overview across all modules." },
    ],
  }),
  component: Dashboard,
});

const fmt = (n: number) => `$${n.toLocaleString()}`;

function Dashboard() {
  const score = kpis.creditScore;
  const scorePct = Math.round(((score - 300) / 550) * 100);

  return (
    <AppShell>
      <PageHeader
        title="Farm Health & Profitability"
        subtitle="Greenfields Family Farm · Nakuru, Kenya · 142 acres"
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm">Export</Button>
            <Button size="sm">New Entry</Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Total Expenses (90d)" value={fmt(kpis.totalExpenses)} delta={-4.2} icon={Wallet} tone="earth" />
        <StatCard label="Projected Revenue" value={fmt(kpis.projectedRevenue)} delta={12.6} icon={TrendingUp} tone="success" />
        <StatCard label="Livestock Count" value={`${kpis.livestockCount}`} delta={2.3} icon={Beef} tone="primary" hint="Cows, goats, sheep" />
        <StatCard label="Active Crop Acreage" value={`${kpis.activeAcreage} ac`} delta={0} icon={Sprout} tone="success" />
        <StatCard label="Active Hives" value={`${kpis.hiveCount}`} delta={8.4} icon={Hexagon} tone="honey" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">90-Day Cash Flow Projection</h2>
              <p className="text-xs text-muted-foreground">Revenue vs. expenses, weekly</p>
            </div>
            <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">Net +$76,180</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashFlow90Days} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="exp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-3)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--color-chart-3)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#rev)" />
                <Area type="monotone" dataKey="expenses" stroke="var(--color-chart-3)" strokeWidth={2} fill="url(#exp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary to-primary/85 p-5 text-primary-foreground">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-primary-foreground/70">Agri-Credit Score</span>
            <Gauge className="h-5 w-5 text-primary-foreground/80" />
          </div>
          <div className="mt-3 font-display text-5xl font-bold">{score}</div>
          <div className="mt-1 text-sm text-primary-foreground/80">Excellent · Top 12% of region</div>
          <div className="mt-4">
            <Progress value={scorePct} className="h-2 bg-primary-foreground/15 [&>div]:bg-honey" />
            <div className="mt-1 flex justify-between text-[11px] text-primary-foreground/70">
              <span>300</span><span>850</span>
            </div>
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-primary-foreground/85">
            <li>· 14 cycles of consistent yield</li>
            <li>· Expense ratio 0.38 (healthy)</li>
            <li>· Diversified across 4 modules</li>
          </ul>
          <Button variant="secondary" className="mt-5 w-full bg-honey text-honey-foreground hover:bg-honey/90">
            Request Input Loan
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Daily Production</h2>
            <span className="text-xs text-muted-foreground">Eggs & Milk (last 14 days)</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyProduction} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="eggs" stroke="var(--color-chart-2)" strokeWidth={2.5} dot={false} name="Eggs (units)" />
                <Line type="monotone" dataKey="milkLiters" stroke="var(--color-chart-1)" strokeWidth={2.5} dot={false} name="Milk (L)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <h2 className="font-display text-lg font-semibold">Attention Needed</h2>
          </div>
          <ul className="space-y-3 text-sm">
            {healthLogs.slice(0, 4).map((l) => (
              <li key={l.id} className="flex gap-3">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-warning" />
                <div className="min-w-0">
                  <div className="font-medium text-foreground">{l.animal} · {l.type}</div>
                  <div className="truncate text-xs text-muted-foreground">{l.note}</div>
                  <div className="text-[11px] text-muted-foreground/70">{l.date}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Plot Health</h2>
            <span className="text-xs text-muted-foreground">{plots.length} active</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={plots.map(p => ({ name: p.name.split(' ')[0], health: p.health }))} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} domain={[60, 100]} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="health" fill="var(--color-chart-1)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Module Snapshot</h2>
            <Egg className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Eggs today", value: "562", tone: "honey" },
              { label: "Milk today", value: "98 L", tone: "primary" },
              { label: "Hives healthy", value: "22 / 24", tone: "success" },
              { label: "Active alerts", value: "3", tone: "warning" },
            ].map((m) => (
              <div key={m.label} className="rounded-xl bg-muted/40 p-4">
                <div className="text-xs text-muted-foreground">{m.label}</div>
                <div className="mt-1 font-display text-2xl font-bold">{m.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
