import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { plots, harvestBatches, landPrep, cropLifecycle, vegetativeLogs, acreMatrix } from "@/lib/mock-data";
import { Sprout, Layers, QrCode, Package, MapPin, CalendarDays, Plus, Check, Clock, ArrowRight, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/farm/crops/fields")({
  head: () => ({ meta: [{ title: "Crops & Acres · AgriOS" }, { name: "description", content: "Land prep, lifecycle pipeline, and acre-level financial tracking." }] }),
  component: CropsPage,
});

const stageTone: Record<string, string> = {
  Seedbed: "bg-honey/20 text-honey-foreground",
  Growth: "bg-success/15 text-success",
  Harvested: "bg-earth/15 text-earth",
  Sold: "bg-muted text-muted-foreground",
};
const stages = ["Seedbed", "Growth", "Harvested", "Sold"] as const;

function CropsPage() {
  const totalAcres = plots.reduce((s, p) => s + p.acres, 0);

  return (
    <AppShell>
      <PageHeader
        title="Crops & Acres"
        subtitle="Land preparation · 5-phase lifecycle · acre matrix"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Plot</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Active Plots" value={`${plots.length}`} icon={Layers} tone="primary" />
        <StatCard label="Total Acreage" value={`${totalAcres} ac`} icon={Sprout} tone="success" />
        <StatCard label="Batches Tagged" value={`${harvestBatches.length}`} icon={QrCode} tone="honey" />
        <StatCard label="Listed for Sale" value={`${harvestBatches.filter(b => b.listed).length}`} icon={Package} tone="earth" />
      </div>

      <Tabs defaultValue="matrix" className="mt-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="matrix">Acre Matrix</TabsTrigger>
          <TabsTrigger value="lifecycle">Lifecycle Pipeline</TabsTrigger>
          <TabsTrigger value="landprep">Land Prep</TabsTrigger>
          <TabsTrigger value="plots">Plots</TabsTrigger>
          <TabsTrigger value="batches">Harvest & QR</TabsTrigger>
        </TabsList>

        {/* === ACRE MATRIX === */}
        <TabsContent value="matrix" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Acre Matrix Overview</h2>
                <p className="text-xs text-muted-foreground">Live cost-per-acre · days to harvest</p>
              </div>
              <Grid3x3 className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {acreMatrix.map((a) => {
                const fallow = a.crop === "Fallow";
                return (
                  <div key={a.id} className={`relative rounded-xl border p-3 transition ${fallow ? "border-dashed border-border bg-muted/30 text-muted-foreground" : "border-border bg-card hover:border-primary/40"}`}>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{a.id}</div>
                    <div className="mt-0.5 truncate text-sm font-semibold">{a.crop}</div>
                    {!fallow && (
                      <>
                        <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />{a.days > 0 ? `${a.days}d` : "Ready"}
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-earth">${a.cost}/ac</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* === LIFECYCLE PIPELINE === */}
        <TabsContent value="lifecycle" className="mt-4 space-y-4">
          <div className="grid gap-3 md:grid-cols-5">
            {cropLifecycle.map((p, i) => (
              <div key={p.phase} className="relative rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-2">
                  <div className="grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">{i + 1}</div>
                  <div className="font-display text-sm font-semibold leading-tight">{p.phase}</div>
                </div>
                <div className="mt-3 font-display text-2xl font-bold">{p.count}</div>
                <div className="text-xs text-muted-foreground">active groups</div>
                <ul className="mt-3 space-y-1 text-xs">
                  {p.crops.length === 0 ? (
                    <li className="text-muted-foreground italic">— empty —</li>
                  ) : p.crops.map((c) => (
                    <li key={c} className="truncate text-muted-foreground">· {c}</li>
                  ))}
                </ul>
                {i < cropLifecycle.length - 1 && (
                  <ArrowRight className="absolute -right-2.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-muted-foreground md:block" />
                )}
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-3 font-display text-base font-semibold">Recent Vegetative Activities</h3>
            <ul className="divide-y divide-border">
              {vegetativeLogs.map((v, i) => (
                <li key={i} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-2.5 text-sm">
                  <Badge variant="outline">{v.plot}</Badge>
                  <div>
                    <div className="font-medium">{v.activity}</div>
                    <div className="text-xs text-muted-foreground">{v.operator}</div>
                  </div>
                  <span className="text-xs text-muted-foreground">{v.date}</span>
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>

        {/* === LAND PREP === */}
        <TabsContent value="landprep" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {landPrep.map((lp) => {
              const done = lp.steps.filter(s => s.done).length;
              const pct = Math.round((done / lp.steps.length) * 100);
              return (
                <div key={lp.plot} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold">{lp.plot}</h3>
                    <span className="text-xs text-muted-foreground">{done}/{lp.steps.length}</span>
                  </div>
                  <Progress value={pct} className="mt-2 h-2" />
                  <ol className="mt-4 space-y-2">
                    {lp.steps.map((s, i) => (
                      <li key={i} className="flex items-start gap-3 rounded-lg border border-border p-2.5 text-sm">
                        <div className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${s.done ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>
                          {s.done ? <Check className="h-3 w-3" /> : <span className="text-[10px]">{i + 1}</span>}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium">{s.name}</div>
                          <div className="text-xs text-muted-foreground">{s.note || "Pending"}</div>
                          {s.date && <div className="text-[11px] text-muted-foreground/70">{s.date}</div>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </TabsContent>

        {/* === PLOTS === */}
        <TabsContent value="plots" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plots.map((p) => (
              <div key={p.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{p.id}</div>
                    <h3 className="font-display text-lg font-semibold truncate">{p.name}</h3>
                    <div className="text-sm text-muted-foreground">{p.crop} · {p.acres} ac</div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${stageTone[p.stage]}`}>{p.stage}</span>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Plot health</span><span>{p.health}%</span>
                </div>
                <Progress value={p.health} className="mt-1 h-2" />
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />Planted {p.planted}</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />Harvest {p.expectedHarvest}</span>
                </div>
                <div className="mt-4 flex items-center gap-1.5">
                  {stages.map((s, i) => {
                    const active = stages.indexOf(p.stage as typeof stages[number]) >= i;
                    return <div key={s} className={`h-1.5 flex-1 rounded-full ${active ? "bg-primary" : "bg-muted"}`} />;
                  })}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* === BATCHES === */}
        <TabsContent value="batches" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {harvestBatches.map((b) => (
              <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{b.id}</div>
                    <h3 className="font-display text-lg font-semibold truncate">{b.crop}</h3>
                    <div className="text-sm text-muted-foreground">{b.weightKg.toLocaleString()} kg · {b.harvested}</div>
                  </div>
                  <div
                    className="shrink-0 grid h-16 w-16 place-items-center rounded-lg bg-foreground text-background"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(0deg, currentColor 0 2px, transparent 2px 4px), repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 4px)",
                    }}
                    aria-label="QR code preview"
                  />
                </div>
                <div className="mt-3 font-mono text-xs text-muted-foreground break-all">{b.qr}</div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">View Trace</Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => toast.success(`Batch ${b.id} ${b.listed ? "updated" : "listed"} on marketplace`)}
                  >
                    {b.listed ? "Listed ✓" : "List for Sale"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
