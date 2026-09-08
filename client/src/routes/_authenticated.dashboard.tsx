import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { StatCard, PageHeader } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  Wallet, TrendingUp, Beef, Sprout, Hexagon, Egg, Gauge, AlertTriangle,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, LineChart, Line, Legend,
} from "recharts";
import {
  useAnimalHealthLogs,
  useAnimalProduction,
  useCropCycles,
  useDashboardReport,
  useFinancialSummary,
  useInventoryValuation,
} from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import { downloadCsv } from "@/lib/api";
import { toast } from "sonner";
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

const fmt = (n: number) => `$${Math.round(n).toLocaleString()}`;

/** Last 90 days, as the ISO dates the report endpoints expect. */
function lastNDays(n: number) {
  const end = new Date();
  const start = new Date(end.getTime() - n * 86_400_000);
  return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
}

function Dashboard() {
  const range = lastNDays(90);

  const dashboard = useDashboardReport(range);
  const finance = useFinancialSummary(range);
  const cycles = useCropCycles();
  const healthLogs = useAnimalHealthLogs();
  const production = useAnimalProduction(lastNDays(14));
  const inventory = useInventoryValuation();

  const totalExpenses = dashboard.data?.finance.expense ?? 0;
  const netProfit = dashboard.data?.finance.netProfit ?? 0;
  const income = dashboard.data?.finance.income ?? 0;
  const animals = dashboard.data?.operations.animals ?? 0;
  const activeWorkers = dashboard.data?.operations.activeWorkers ?? 0;

  // Active acreage is the area under crop cycles that have not finished.
  const activeAcreage = (cycles.data ?? [])
    .filter((c) => !["harvested", "failed"].includes(c.stage))
    .reduce((sum, c) => sum + toNumber(c.plantedAreaHectares), 0);

  const monthly = finance.data?.monthly ?? [];

  // Roll the raw production records into a per-day series for the chart.
  const productionByDay = new Map<string, { day: string; eggs: number; milkLiters: number }>();
  for (const record of production.data ?? []) {
    const day = record.recordedAt.slice(0, 10);
    const entry = productionByDay.get(day) ?? { day, eggs: 0, milkLiters: 0 };
    const qty = toNumber(record.quantity);
    if (record.productionType === "eggs") entry.eggs += qty;
    if (record.productionType === "milk") entry.milkLiters += qty;
    productionByDay.set(day, entry);
  }
  const dailyProduction = [...productionByDay.values()].sort((a, b) => a.day.localeCompare(b.day));

  // Crop cycles carry no health score, so the chart shows planted area by field
  // for cycles that are still running.
  const cycleArea = (cycles.data ?? [])
    .filter((c) => !["harvested", "failed"].includes(c.stage))
    .map((c) => ({
      name: c.field?.name?.split(" ")[0] ?? "Field",
      area: toNumber(c.plantedAreaHectares),
    }))
    .filter((c) => c.area > 0);

  const openAlerts = healthLogs.data ?? [];
  const overdueTasks = dashboard.data?.tasks.overdue ?? 0;

  const eggsToday = dailyProduction.at(-1)?.eggs ?? 0;
  const milkToday = dailyProduction.at(-1)?.milkLiters ?? 0;

  const organizationId = dashboard.organizationId;

  async function exportTransactions() {
    try {
      await downloadCsv("financial-transactions", { organizationId });
      toast.success("Export downloaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Farm Health & Profitability"
        subtitle="Live figures across all modules · last 90 days"
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportTransactions}>Export</Button>
            <Button size="sm">New Entry</Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Total Expenses (90d)" value={fmt(totalExpenses)} icon={Wallet} tone="earth" />
        <StatCard label="Income (90d)" value={fmt(income)} icon={TrendingUp} tone="success" />
        <StatCard label="Livestock Count" value={`${animals}`} icon={Beef} tone="primary" hint="All species" />
        <StatCard label="Active Crop Area" value={`${activeAcreage.toFixed(1)} ha`} icon={Sprout} tone="success" />
        <StatCard label="Inventory Value" value={fmt(dashboard.data?.operations.inventoryValue ?? 0)} icon={Hexagon} tone="honey" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Cash Flow</h2>
              <p className="text-xs text-muted-foreground">Income vs. expenses, monthly</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${netProfit >= 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
              Net {netProfit >= 0 ? "+" : "−"}{fmt(Math.abs(netProfit))}
            </span>
          </div>
          <div className="h-64">
            <AsyncState
              isLoading={finance.isLoading}
              error={finance.error}
              isEmpty={monthly.length === 0}
              emptyMessage="No transactions in this period"
              emptyHint="Record income or expenses to see cash flow."
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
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
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                  <Area type="monotone" dataKey="income" stroke="var(--color-chart-1)" strokeWidth={2} fill="url(#rev)" />
                  <Area type="monotone" dataKey="expense" stroke="var(--color-chart-3)" strokeWidth={2} fill="url(#exp)" />
                </AreaChart>
              </ResponsiveContainer>
            </AsyncState>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary to-primary/85 p-5 text-primary-foreground">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-primary-foreground/70">Profit Margin</span>
            <Gauge className="h-5 w-5 text-primary-foreground/80" />
          </div>
          <div className="mt-3 font-display text-5xl font-bold">
            {(finance.data?.totals.profitMargin ?? 0).toFixed(0)}%
          </div>
          <div className="mt-1 text-sm text-primary-foreground/80">
            {netProfit >= 0 ? "Profitable this period" : "Operating at a loss"}
          </div>
          <div className="mt-4">
            <Progress
              value={Math.max(0, Math.min(100, finance.data?.totals.profitMargin ?? 0))}
              className="h-2 bg-primary-foreground/15 [&>div]:bg-honey"
            />
            <div className="mt-1 flex justify-between text-[11px] text-primary-foreground/70">
              <span>0%</span><span>100%</span>
            </div>
          </div>
          <ul className="mt-4 space-y-1.5 text-xs text-primary-foreground/85">
            <li>· {dashboard.data?.operations.cropCycles ?? 0} crop cycles tracked</li>
            <li>· {activeWorkers} active workers</li>
            <li>· {inventory.data?.totals.lowStockCount ?? 0} items below reorder level</li>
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
            <AsyncState
              isLoading={production.isLoading}
              error={production.error}
              isEmpty={dailyProduction.length === 0}
              emptyMessage="No production recorded"
              emptyHint="Log milk or egg output against an animal to populate this chart."
            >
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
            </AsyncState>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <h2 className="font-display text-lg font-semibold">Attention Needed</h2>
          </div>
          <AsyncState
            isLoading={healthLogs.isLoading}
            error={healthLogs.error}
            isEmpty={openAlerts.length === 0}
            emptyMessage="Nothing needs attention"
            emptyHint="Animal health events will appear here."
          >
            <ul className="space-y-3 text-sm">
              {openAlerts.slice(0, 4).map((l) => (
                <li key={l.id} className="flex gap-3">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-warning" />
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">
                      {l.animal?.tagNumber ?? "Animal"} · {l.logType}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {l.diagnosis || l.treatment || l.notes || "—"}
                    </div>
                    <div className="text-[11px] text-muted-foreground/70">
                      {l.loggedAt.slice(0, 10)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </AsyncState>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Planted Area by Field</h2>
            <span className="text-xs text-muted-foreground">{cycleArea.length} active</span>
          </div>
          <div className="h-56">
            <AsyncState
              isLoading={cycles.isLoading}
              error={cycles.error}
              isEmpty={cycleArea.length === 0}
              emptyMessage="No active crop cycles"
              emptyHint="Plant a crop cycle on a field to chart its area."
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cycleArea} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="area" name="Hectares" fill="var(--color-chart-1)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </AsyncState>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Module Snapshot</h2>
            <Egg className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Eggs (latest day)", value: eggsToday ? `${Math.round(eggsToday)}` : "—" },
              { label: "Milk (latest day)", value: milkToday ? `${Math.round(milkToday)} L` : "—" },
              { label: "Low stock items", value: `${inventory.data?.totals.lowStockCount ?? 0}` },
              { label: "Overdue tasks", value: `${overdueTasks}` },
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
