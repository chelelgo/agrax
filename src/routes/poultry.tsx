import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { poultryBatches, eggCollection } from "@/lib/mock-data";
import { Egg, Bird, Skull, TrendingUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";

export const Route = createFileRoute("/poultry")({
  head: () => ({ meta: [{ title: "Poultry · AgriOS" }, { name: "description", content: "Flock tracking, egg grading and mortality." }] }),
  component: PoultryPage,
});

function PoultryPage() {
  const totalBirds = poultryBatches.reduce((s, b) => s + b.count, 0);
  const totalEggsToday = eggCollection[eggCollection.length - 1].large + eggCollection[eggCollection.length - 1].medium + eggCollection[eggCollection.length - 1].small;
  const avgMortality = (poultryBatches.reduce((s, b) => s + b.mortality, 0) / poultryBatches.length).toFixed(2);

  return (
    <AppShell>
      <PageHeader
        title="Poultry Operations"
        subtitle="Batch flocks, daily collection and mortality"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Batch</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Birds" value={totalBirds.toLocaleString()} icon={Bird} tone="primary" />
        <StatCard label="Eggs Today" value={`${totalEggsToday}`} icon={Egg} tone="honey" delta={3.4} />
        <StatCard label="Avg Mortality" value={`${avgMortality}%`} icon={Skull} tone="destructive" delta={-0.3} />
        <StatCard label="Lay Rate" value="82%" icon={TrendingUp} tone="success" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Egg Collection by Grade</h2>
            <span className="text-xs text-muted-foreground">This week</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={eggCollection} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="large" stackId="a" fill="var(--color-chart-2)" name="Large" radius={[0, 0, 0, 0]} />
                <Bar dataKey="medium" stackId="a" fill="var(--color-chart-3)" name="Medium" />
                <Bar dataKey="small" stackId="a" fill="var(--color-chart-4)" name="Small" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 font-display text-lg font-semibold">Today's Tally</h2>
          <ul className="space-y-3">
            {[
              { k: "Large", v: eggCollection.at(-1)!.large, tone: "bg-chart-2" },
              { k: "Medium", v: eggCollection.at(-1)!.medium, tone: "bg-chart-3" },
              { k: "Small", v: eggCollection.at(-1)!.small, tone: "bg-chart-4" },
            ].map((g) => (
              <li key={g.k} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm"><span className={`h-2.5 w-2.5 rounded-full ${g.tone}`} style={{ background: `var(--color-${g.tone.replace("bg-", "")})` }} />{g.k}</span>
                <span className="font-display text-lg font-bold">{g.v}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Active Flocks</h2>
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
    </AppShell>
  );
}
