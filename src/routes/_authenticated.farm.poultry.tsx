import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { poultryBatches, eggMatrix, flockLifecycle } from "@/lib/mock-data";
import { Egg, Bird, Skull, TrendingUp, Plus, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, LineChart, Line, ReferenceLine } from "recharts";

export const Route = createFileRoute("/_authenticated/farm/poultry")({
  head: () => ({ meta: [{ title: "Poultry Lifecycle · AgriOS" }, { name: "description", content: "Full flock lifecycle, egg matrix, and silent-production analytics." }] }),
  component: PoultryPage,
});

const toneClasses: Record<string, string> = {
  honey: "bg-honey/15 text-honey-foreground border-honey/30",
  earth: "bg-earth/10 text-earth border-earth/30",
  warning: "bg-warning/15 text-warning-foreground border-warning/30",
  success: "bg-success/15 text-success border-success/30",
  primary: "bg-primary/10 text-primary border-primary/30",
  destructive: "bg-destructive/10 text-destructive border-destructive/30",
};

function PoultryPage() {
  const totalBirds = poultryBatches.reduce((s, b) => s + b.count, 0);
  const today = eggMatrix.at(-1)!;
  const avgMortality = (poultryBatches.reduce((s, b) => s + b.mortality, 0) / poultryBatches.length).toFixed(2);

  // Silent production: lay rate dropping while feed rises
  const recent = eggMatrix.slice(-4);
  const layAvg = recent.reduce((s, d) => s + d.layPct, 0) / recent.length;
  const feedAvg = recent.reduce((s, d) => s + d.feedKg, 0) / recent.length;
  const silentWarning = layAvg < today.expected - 5 && feedAvg >= 90;

  return (
    <AppShell>
      <PageHeader
        title="Poultry Lifecycle & Production"
        subtitle="Hatch → Brood → Rear → Lay · Egg matrix · silent-drop analytics"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />Daily Collection</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Birds" value={totalBirds.toLocaleString()} icon={Bird} tone="primary" />
        <StatCard label="Eggs Today" value={today.eggs.toString()} icon={Egg} tone="honey" delta={3.4} />
        <StatCard label="Lay Rate" value={`${today.layPct}%`} icon={TrendingUp} tone={today.layPct < today.expected ? "destructive" : "success"} hint={`target ${today.expected}%`} />
        <StatCard label="Avg Mortality" value={`${avgMortality}%`} icon={Skull} tone="destructive" delta={-0.3} />
      </div>

      {silentWarning && (
        <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-destructive text-destructive-foreground">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-semibold text-destructive">Silent Production Drop Detected</div>
            <div className="text-xs text-muted-foreground">
              Lay rate averaged {layAvg.toFixed(1)}% over the last 4 days (target {today.expected}%) while feed depletion stayed at {feedAvg.toFixed(0)} kg/day. Inspect for heat stress, mites, or coccidiosis in batch B-09.
            </div>
          </div>
          <Button size="sm" variant="outline" className="border-destructive/40 text-destructive">Investigate</Button>
        </div>
      )}

      <Tabs defaultValue="lifecycle" className="mt-6">
        <TabsList>
          <TabsTrigger value="lifecycle">Lifecycle</TabsTrigger>
          <TabsTrigger value="matrix">Egg Matrix</TabsTrigger>
          <TabsTrigger value="silent">Silent Analytics</TabsTrigger>
          <TabsTrigger value="batches">Active Flocks</TabsTrigger>
        </TabsList>

        <TabsContent value="lifecycle" className="mt-4">
          <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
            {flockLifecycle.map((s, i) => (
              <div key={s.stage} className={`relative rounded-2xl border p-4 ${toneClasses[s.tone]}`}>
                <div className="text-[10px] uppercase tracking-wider opacity-70">Stage {i + 1}</div>
                <div className="font-display text-sm font-semibold leading-tight">{s.stage}</div>
                <div className="mt-3 font-display text-3xl font-bold">{s.count.toLocaleString()}</div>
                <div className="text-xs opacity-70">birds</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {s.batches.length === 0 ? <span className="text-[10px] opacity-50">empty</span> : s.batches.map(b => <span key={b} className="rounded-full bg-background/40 px-1.5 py-0.5 text-[10px] font-medium">{b}</span>)}
                </div>
                {i < flockLifecycle.length - 1 && <ArrowRight className="absolute -right-2 top-1/2 hidden h-4 w-4 -translate-y-1/2 opacity-50 lg:block" />}
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="matrix" className="mt-4 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Egg Collection by Grade</h2>
              <span className="text-xs text-muted-foreground">14-day window</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eggMatrix} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="large" stackId="a" fill="var(--color-chart-2)" name="Large" />
                  <Bar dataKey="medium" stackId="a" fill="var(--color-chart-3)" name="Medium" />
                  <Bar dataKey="small" stackId="a" fill="var(--color-chart-4)" name="Small" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-3">Day</th>
                    <th className="px-3 py-3">Total</th>
                    <th className="px-3 py-3">Broken</th>
                    <th className="px-3 py-3">Large</th>
                    <th className="px-3 py-3">Medium</th>
                    <th className="px-3 py-3">Small</th>
                    <th className="px-3 py-3">Lay %</th>
                    <th className="px-3 py-3">Feed (kg)</th>
                  </tr>
                </thead>
                <tbody>
                  {eggMatrix.slice().reverse().map(d => (
                    <tr key={d.day} className="border-t border-border hover:bg-muted/30">
                      <td className="px-3 py-2 font-medium">{d.day}</td>
                      <td className="px-3 py-2">{d.eggs}</td>
                      <td className="px-3 py-2 text-destructive">{d.broken}</td>
                      <td className="px-3 py-2">{d.large}</td>
                      <td className="px-3 py-2">{d.medium}</td>
                      <td className="px-3 py-2">{d.small}</td>
                      <td className={`px-3 py-2 font-medium ${d.layPct < d.expected ? "text-destructive" : "text-success"}`}>{d.layPct}%</td>
                      <td className="px-3 py-2 text-muted-foreground">{d.feedKg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="silent" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Silent Production Analytics</h2>
            <p className="mt-1 text-xs text-muted-foreground">Lay-rate curve vs expected line · feed depletion. Divergence triggers a warning.</p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={eggMatrix} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} domain={[50, 95]} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} domain={[80, 110]} />
                  <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <ReferenceLine yAxisId="left" y={82} stroke="var(--color-muted-foreground)" strokeDasharray="4 4" label={{ value: "Target 82%", fontSize: 10, fill: "var(--color-muted-foreground)" }} />
                  <Line yAxisId="left" type="monotone" dataKey="layPct" stroke="var(--color-chart-1)" strokeWidth={2.5} name="Lay rate %" dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="feedKg" stroke="var(--color-chart-3)" strokeWidth={2} name="Feed (kg/day)" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="batches" className="mt-4">
          <div className="grid gap-4 md:grid-cols-3">
            {poultryBatches.map((b) => (
              <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-muted-foreground">Batch {b.id}</div>
                    <h3 className="font-display text-lg font-semibold">{b.type}</h3>
                  </div>
                  <Badge variant="outline">{b.status}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div><div className="text-xs text-muted-foreground">Birds</div><div className="font-display text-xl font-bold">{b.count.toLocaleString()}</div></div>
                  <div><div className="text-xs text-muted-foreground">Age</div><div className="font-display text-xl font-bold">{b.ageWeeks}w</div></div>
                  <div><div className="text-xs text-muted-foreground">Mortality</div><div className={`font-display text-xl font-bold ${b.mortality > 1 ? "text-destructive" : "text-success"}`}>{b.mortality}%</div></div>
                  <div><div className="text-xs text-muted-foreground">Feed / day</div><div className="font-display text-xl font-bold">{b.feedKgDay} kg</div></div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
