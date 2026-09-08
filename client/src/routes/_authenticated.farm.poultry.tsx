import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useEggCollections, useFlocks } from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import type { FlockStage } from "@/lib/api-types";
import { Egg, Bird, Skull, TrendingUp, Plus, AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend, LineChart, Line, ReferenceLine } from "recharts";

export const Route = createFileRoute("/_authenticated/farm/poultry")({
  head: () => ({ meta: [{ title: "Poultry Lifecycle · AgriOS" }, { name: "description", content: "Full flock lifecycle, egg matrix, and silent-production analytics." }] }),
  component: PoultryPage,
});

/** Lifecycle rail, in the order birds move through it. */
const LIFECYCLE: Array<{ stage: FlockStage; label: string; tone: string }> = [
  { stage: "arrival", label: "Hatch / Arrival", tone: "honey" },
  { stage: "brooding", label: "Brooding (0-3w)", tone: "earth" },
  { stage: "rearing", label: "Rearing (Pullets)", tone: "warning" },
  { stage: "laying", label: "Laying", tone: "success" },
  { stage: "grow_out", label: "Broiler Grow-out", tone: "primary" },
  { stage: "molt", label: "Molt / Cull", tone: "destructive" },
];

const toneClasses: Record<string, string> = {
  honey: "bg-honey/15 text-honey-foreground border-honey/30",
  earth: "bg-earth/10 text-earth border-earth/30",
  warning: "bg-warning/15 text-warning-foreground border-warning/30",
  success: "bg-success/15 text-success border-success/30",
  primary: "bg-primary/10 text-primary border-primary/30",
  destructive: "bg-destructive/10 text-destructive border-destructive/30",
};

/** Target lay rate for a healthy laying flock, as a percentage of hens. */
const TARGET_LAY_PCT = 82;

function PoultryPage() {
  const flocks = useFlocks();
  const collections = useEggCollections();

  const flockList = flocks.data ?? [];
  const collectionList = collections.data ?? [];

  const totalBirds = flockList.reduce((s, f) => s + f.currentCount, 0);

  // Mortality is derived from placement vs current headcount.
  const placed = flockList.reduce((s, f) => s + f.initialCount, 0);
  const alive = flockList.reduce((s, f) => s + f.currentCount, 0);
  const avgMortality = placed > 0 ? ((placed - alive) / placed) * 100 : 0;

  // Hens that could be laying, used to turn egg counts into a lay rate.
  const layingHens = flockList
    .filter((f) => f.stage === "laying")
    .reduce((s, f) => s + f.currentCount, 0);

  // Newest collections last, so the chart reads left-to-right in time.
  const series = useMemo(
    () =>
      collectionList
        .slice()
        .sort((a, b) => a.collectedAt.localeCompare(b.collectedAt))
        .slice(-14)
        .map((c) => ({
          day: c.collectedAt.slice(5, 10),
          eggs: c.totalEggs,
          large: c.large,
          medium: c.medium,
          small: c.small,
          broken: c.broken,
          feedKg: toNumber(c.feedKg),
          layPct: layingHens > 0 ? Math.round((c.totalEggs / layingHens) * 100) : 0,
          expected: TARGET_LAY_PCT,
        })),
    [collectionList, layingHens],
  );

  const today = series.at(-1);

  // A silent drop is a sustained lay-rate shortfall while feed intake holds up —
  // birds are eating normally but producing less, which points at heat stress,
  // mites or coccidiosis rather than underfeeding.
  const recent = series.slice(-4);
  const layAvg = recent.length ? recent.reduce((s, d) => s + d.layPct, 0) / recent.length : 0;
  const feedAvg = recent.length ? recent.reduce((s, d) => s + d.feedKg, 0) / recent.length : 0;
  const feedBaseline = series.length
    ? series.reduce((s, d) => s + d.feedKg, 0) / series.length
    : 0;
  const silentWarning =
    recent.length >= 4 && layingHens > 0 && layAvg < TARGET_LAY_PCT - 5 && feedAvg >= feedBaseline * 0.95;

  const loading = flocks.isLoading || collections.isLoading;

  return (
    <AppShell>
      <PageHeader
        title="Poultry Lifecycle & Production"
        subtitle="Hatch → Brood → Rear → Lay · Egg matrix · silent-drop analytics"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />Daily Collection</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Birds" value={totalBirds.toLocaleString()} icon={Bird} tone="primary" />
        <StatCard label="Eggs (latest)" value={today ? today.eggs.toLocaleString() : "—"} icon={Egg} tone="honey" />
        <StatCard
          label="Lay Rate"
          value={today && layingHens > 0 ? `${today.layPct}%` : "—"}
          icon={TrendingUp}
          tone={today && today.layPct < TARGET_LAY_PCT ? "destructive" : "success"}
          hint={`target ${TARGET_LAY_PCT}%`}
        />
        <StatCard label="Avg Mortality" value={`${avgMortality.toFixed(2)}%`} icon={Skull} tone="destructive" />
      </div>

      {silentWarning && today && (
        <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-destructive text-destructive-foreground">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-sm font-semibold text-destructive">Silent Production Drop Detected</div>
            <div className="text-xs text-muted-foreground">
              Lay rate averaged {layAvg.toFixed(1)}% over the last 4 collections (target {TARGET_LAY_PCT}%)
              while feed intake held at {feedAvg.toFixed(0)} kg/day. Inspect for heat stress, mites or coccidiosis.
            </div>
          </div>
          <Button size="sm" variant="outline" className="border-destructive/40 text-destructive">Investigate</Button>
        </div>
      )}

      <Tabs defaultValue="lifecycle" className="mt-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="lifecycle">Lifecycle</TabsTrigger>
          <TabsTrigger value="matrix">Egg Matrix</TabsTrigger>
          <TabsTrigger value="silent">Silent Analytics</TabsTrigger>
          <TabsTrigger value="batches">Active Flocks</TabsTrigger>
        </TabsList>

        <TabsContent value="lifecycle" className="mt-4">
          <AsyncState
            isLoading={flocks.isLoading}
            error={flocks.error}
            isEmpty={flockList.length === 0}
            emptyMessage="No flocks recorded"
            emptyHint="Create a flock to track it through the lifecycle."
          >
            <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
              {LIFECYCLE.map((s, i) => {
                const inStage = flockList.filter((f) => f.stage === s.stage);
                const count = inStage.reduce((sum, f) => sum + f.currentCount, 0);
                return (
                  <div key={s.stage} className={`relative rounded-2xl border p-4 ${toneClasses[s.tone]}`}>
                    <div className="text-[10px] uppercase tracking-wider opacity-70">Stage {i + 1}</div>
                    <div className="font-display text-sm font-semibold leading-tight">{s.label}</div>
                    <div className="mt-3 font-display text-3xl font-bold">{count.toLocaleString()}</div>
                    <div className="text-xs opacity-70">birds</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {inStage.length === 0 ? (
                        <span className="text-[10px] opacity-50">empty</span>
                      ) : (
                        inStage.map((f) => (
                          <span key={f.id} className="rounded-full bg-background/40 px-1.5 py-0.5 text-[10px] font-medium">
                            {f.code}
                          </span>
                        ))
                      )}
                    </div>
                    {i < LIFECYCLE.length - 1 && (
                      <ArrowRight className="absolute -right-2 top-1/2 hidden h-4 w-4 -translate-y-1/2 opacity-50 lg:block" />
                    )}
                  </div>
                );
              })}
            </div>
          </AsyncState>
        </TabsContent>

        <TabsContent value="matrix" className="mt-4 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Egg Collection by Grade</h2>
              <span className="text-xs text-muted-foreground">last {series.length} collections</span>
            </div>
            <div className="h-64">
              <AsyncState
                isLoading={collections.isLoading}
                error={collections.error}
                isEmpty={series.length === 0}
                emptyMessage="No egg collections"
                emptyHint="Record a daily collection to build the matrix."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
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
              </AsyncState>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={collections.isLoading}
              error={collections.error}
              isEmpty={series.length === 0}
              emptyMessage="No collections to list"
            >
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
                    {series.slice().reverse().map((d, i) => (
                      <tr key={`${d.day}-${i}`} className="border-t border-border hover:bg-muted/30">
                        <td className="px-3 py-2 font-medium">{d.day}</td>
                        <td className="px-3 py-2">{d.eggs}</td>
                        <td className="px-3 py-2 text-destructive">{d.broken}</td>
                        <td className="px-3 py-2">{d.large}</td>
                        <td className="px-3 py-2">{d.medium}</td>
                        <td className="px-3 py-2">{d.small}</td>
                        <td className={`px-3 py-2 font-medium ${d.layPct < d.expected ? "text-destructive" : "text-success"}`}>
                          {layingHens > 0 ? `${d.layPct}%` : "—"}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">{d.feedKg}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="silent" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-semibold">Silent Production Analytics</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Lay-rate curve vs the {TARGET_LAY_PCT}% target, against feed intake. Divergence triggers a warning.
            </p>
            <div className="mt-4 h-72">
              <AsyncState
                isLoading={loading}
                error={collections.error}
                isEmpty={series.length === 0 || layingHens === 0}
                emptyMessage="Not enough data"
                emptyHint="Needs a laying flock and recorded egg collections."
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                    <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <ReferenceLine yAxisId="left" y={TARGET_LAY_PCT} stroke="var(--color-muted-foreground)" strokeDasharray="4 4" label={{ value: `Target ${TARGET_LAY_PCT}%`, fontSize: 10, fill: "var(--color-muted-foreground)" }} />
                    <Line yAxisId="left" type="monotone" dataKey="layPct" stroke="var(--color-chart-1)" strokeWidth={2.5} name="Lay rate %" dot={false} />
                    <Line yAxisId="right" type="monotone" dataKey="feedKg" stroke="var(--color-chart-3)" strokeWidth={2} name="Feed (kg/day)" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </AsyncState>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="batches" className="mt-4">
          <AsyncState
            isLoading={flocks.isLoading}
            error={flocks.error}
            isEmpty={flockList.length === 0}
            emptyMessage="No active flocks"
            emptyHint="Create a flock to track birds, mortality and feed."
          >
            <div className="grid gap-4 md:grid-cols-3">
              {flockList.map((b) => {
                const mortality =
                  b.initialCount > 0 ? ((b.initialCount - b.currentCount) / b.initialCount) * 100 : 0;
                const ageWeeks = b.arrivedAt
                  ? Math.floor((Date.now() - new Date(b.arrivedAt).getTime()) / (7 * 86_400_000))
                  : null;
                return (
                  <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs text-muted-foreground">Batch {b.code}</div>
                        <h3 className="font-display text-lg font-semibold capitalize">{b.flockType}</h3>
                      </div>
                      <Badge variant="outline" className="capitalize">{b.stage.replace(/_/g, " ")}</Badge>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-muted-foreground">Birds</div>
                        <div className="font-display text-xl font-bold">{b.currentCount.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Age</div>
                        <div className="font-display text-xl font-bold">{ageWeeks !== null ? `${ageWeeks}w` : "—"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Mortality</div>
                        <div className={`font-display text-xl font-bold ${mortality > 1 ? "text-destructive" : "text-success"}`}>
                          {mortality.toFixed(2)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Feed / day</div>
                        <div className="font-display text-xl font-bold">{toNumber(b.feedKgPerDay)} kg</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </AsyncState>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
