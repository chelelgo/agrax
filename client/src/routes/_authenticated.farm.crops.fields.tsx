import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useCropCycles, useFields, useHarvests } from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import type { CropCycle, CropCycleStage } from "@/lib/api-types";
import { Sprout, Layers, QrCode, Package, MapPin, CalendarDays, Plus, Check, Clock, ArrowRight, Grid3x3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/farm/crops/fields")({
  head: () => ({ meta: [{ title: "Crops & Acres · AgriOS" }, { name: "description", content: "Land prep, lifecycle pipeline, and field-level tracking." }] }),
  component: CropsPage,
});

const stageTone: Record<string, string> = {
  planned: "bg-muted text-muted-foreground",
  planted: "bg-honey/20 text-honey-foreground",
  emerged: "bg-honey/20 text-honey-foreground",
  vegetative: "bg-success/15 text-success",
  flowering: "bg-success/15 text-success",
  fruiting: "bg-success/15 text-success",
  mature: "bg-primary/10 text-primary",
  harvested: "bg-earth/15 text-earth",
  failed: "bg-destructive/10 text-destructive",
};

/** Stage order, used for the progress rail on each field card. */
const STAGE_ORDER: CropCycleStage[] = [
  "planned", "planted", "emerged", "vegetative", "flowering", "fruiting", "mature", "harvested",
];

/** The five display phases the pipeline collapses the nine stages into. */
const PIPELINE: Array<{ phase: string; stages: CropCycleStage[] }> = [
  { phase: "Planned / Nursery", stages: ["planned"] },
  { phase: "Planted / Emerged", stages: ["planted", "emerged"] },
  { phase: "Growth & Vegetative", stages: ["vegetative", "flowering"] },
  { phase: "Maturing", stages: ["fruiting", "mature"] },
  { phase: "Harvested", stages: ["harvested"] },
];

/** Standard land-prep steps, matched against recorded crop activities. */
const PREP_STEPS = ["soil_test", "tilling", "fertilizing", "irrigation"];
const PREP_LABEL: Record<string, string> = {
  soil_test: "Soil Testing",
  tilling: "Tilling / Ploughing",
  fertilizing: "Basal Fertilizer",
  irrigation: "Irrigation Setup",
};

function daysUntilHarvest(cycle: CropCycle): number | null {
  const maturity = cycle.variety?.daysToMaturity;
  const start = cycle.plantedAt ?? cycle.plannedPlantDate;
  if (!maturity || !start) return null;
  const due = new Date(start).getTime() + maturity * 86_400_000;
  return Math.round((due - Date.now()) / 86_400_000);
}

/**
 * Crop cycles carry no health score, so field progress is shown as position
 * through the stage sequence instead.
 */
function stageProgress(cycle: CropCycle): number {
  const i = STAGE_ORDER.indexOf(cycle.stage);
  if (i < 0) return 0;
  return Math.round(((i + 1) / STAGE_ORDER.length) * 100);
}

function CropsPage() {
  const fields = useFields();
  const cycles = useCropCycles();
  const harvests = useHarvests();

  const fieldList = fields.data ?? [];
  const cycleList = cycles.data ?? [];
  const harvestList = harvests.data ?? [];

  // The most recent unfinished cycle per field drives the matrix and plot cards.
  const activeByField = useMemo(() => {
    const map = new Map<string, CropCycle>();
    for (const c of cycleList) {
      if (c.stage === "harvested" || c.stage === "failed") continue;
      const existing = map.get(c.fieldId);
      if (!existing || c.createdAt > existing.createdAt) map.set(c.fieldId, c);
    }
    return map;
  }, [cycleList]);

  const totalHectares = fieldList.reduce((s, f) => s + toNumber(f.areaHectares), 0);
  const totalHarvested = harvestList.reduce((s, h) => s + toNumber(h.quantity), 0);
  const soldHarvests = harvestList.filter((h) => (h.sales?.length ?? 0) > 0).length;

  const activityCost = (cycle: CropCycle) =>
    (cycle.activities ?? []).reduce((s, a) => s + toNumber(a.cost), 0);

  return (
    <AppShell>
      <PageHeader
        title="Crops & Acres"
        subtitle="Land preparation · lifecycle pipeline · field matrix"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Field</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Fields" value={`${fieldList.length}`} icon={Layers} tone="primary" />
        <StatCard label="Total Area" value={`${totalHectares.toFixed(1)} ha`} icon={Sprout} tone="success" />
        <StatCard label="Harvest Batches" value={`${harvestList.length}`} icon={QrCode} tone="honey" />
        <StatCard label="Batches Sold" value={`${soldHarvests}`} icon={Package} tone="earth" />
      </div>

      <Tabs defaultValue="matrix" className="mt-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="matrix">Field Matrix</TabsTrigger>
          <TabsTrigger value="lifecycle">Lifecycle Pipeline</TabsTrigger>
          <TabsTrigger value="landprep">Land Prep</TabsTrigger>
          <TabsTrigger value="plots">Fields</TabsTrigger>
          <TabsTrigger value="batches">Harvest & QR</TabsTrigger>
        </TabsList>

        {/* === FIELD MATRIX === */}
        <TabsContent value="matrix" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Field Matrix Overview</h2>
                <p className="text-xs text-muted-foreground">Recorded activity cost · days to harvest</p>
              </div>
              <Grid3x3 className="h-5 w-5 text-muted-foreground" />
            </div>
            <AsyncState
              isLoading={fields.isLoading || cycles.isLoading}
              error={fields.error ?? cycles.error}
              isEmpty={fieldList.length === 0}
              emptyMessage="No fields yet"
              emptyHint="Add a field to a farm to see it in the matrix."
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {fieldList.map((f) => {
                  const cycle = activeByField.get(f.id);
                  const fallow = !cycle;
                  const days = cycle ? daysUntilHarvest(cycle) : null;
                  const area = toNumber(f.areaHectares);
                  const cost = cycle ? activityCost(cycle) : 0;
                  return (
                    <div key={f.id} className={`relative rounded-xl border p-3 transition ${fallow ? "border-dashed border-border bg-muted/30 text-muted-foreground" : "border-border bg-card hover:border-primary/40"}`}>
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground truncate">{f.name}</div>
                      <div className="mt-0.5 truncate text-sm font-semibold">
                        {cycle?.variety?.name ?? "Fallow"}
                      </div>
                      {!fallow && (
                        <>
                          <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {days === null ? cycle!.stage : days > 0 ? `${days}d` : "Ready"}
                          </div>
                          <div className="mt-0.5 text-[11px] font-medium text-earth">
                            {area > 0 ? `$${(cost / area).toFixed(0)}/ha` : `$${cost.toFixed(0)}`}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </AsyncState>
          </div>
        </TabsContent>

        {/* === LIFECYCLE PIPELINE === */}
        <TabsContent value="lifecycle" className="mt-4 space-y-4">
          <AsyncState
            isLoading={cycles.isLoading}
            error={cycles.error}
            isEmpty={cycleList.length === 0}
            emptyMessage="No crop cycles"
            emptyHint="Start a crop cycle on a field to populate the pipeline."
          >
            <div className="grid gap-3 md:grid-cols-5">
              {PIPELINE.map((p, i) => {
                const inPhase = cycleList.filter((c) => p.stages.includes(c.stage));
                return (
                  <div key={p.phase} className="relative rounded-2xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2">
                      <div className="grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">{i + 1}</div>
                      <div className="font-display text-sm font-semibold leading-tight">{p.phase}</div>
                    </div>
                    <div className="mt-3 font-display text-2xl font-bold">{inPhase.length}</div>
                    <div className="text-xs text-muted-foreground">active cycles</div>
                    <ul className="mt-3 space-y-1 text-xs">
                      {inPhase.length === 0 ? (
                        <li className="text-muted-foreground italic">— empty —</li>
                      ) : inPhase.slice(0, 4).map((c) => (
                        <li key={c.id} className="truncate text-muted-foreground">
                          · {c.variety?.name ?? "Crop"} ({c.field?.name ?? "field"})
                        </li>
                      ))}
                    </ul>
                    {i < PIPELINE.length - 1 && (
                      <ArrowRight className="absolute -right-2.5 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-muted-foreground md:block" />
                    )}
                  </div>
                );
              })}
            </div>
          </AsyncState>

          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-3 font-display text-base font-semibold">Recent Activities</h3>
            <AsyncState
              isLoading={cycles.isLoading}
              error={cycles.error}
              isEmpty={cycleList.every((c) => (c.activities ?? []).length === 0)}
              emptyMessage="No activities logged"
              emptyHint="Weeding, spraying and feeding events appear here."
            >
              <ul className="divide-y divide-border">
                {cycleList
                  .flatMap((c) => (c.activities ?? []).map((a) => ({ ...a, cycle: c })))
                  .sort((a, b) => b.performedAt.localeCompare(a.performedAt))
                  .slice(0, 12)
                  .map((v) => (
                    <li key={v.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-2.5 text-sm">
                      <Badge variant="outline">{v.cycle.field?.name ?? "Field"}</Badge>
                      <div>
                        <div className="font-medium capitalize">
                          {v.activityType.replace(/_/g, " ")}
                          {v.description ? ` — ${v.description}` : ""}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {v.performer?.fullName ?? "Unassigned"}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground">{v.performedAt.slice(0, 10)}</span>
                    </li>
                  ))}
              </ul>
            </AsyncState>
          </div>
        </TabsContent>

        {/* === LAND PREP === */}
        <TabsContent value="landprep" className="mt-4">
          <AsyncState
            isLoading={cycles.isLoading}
            error={cycles.error}
            isEmpty={cycleList.length === 0}
            emptyMessage="No crop cycles to prepare"
            emptyHint="Land prep is tracked as activities against a cycle."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {cycleList.map((c) => {
                const activities = c.activities ?? [];
                const steps = PREP_STEPS.map((key) => {
                  const match = activities.find((a) =>
                    a.activityType.toLowerCase().includes(key.split("_")[0]),
                  );
                  return {
                    key,
                    name: PREP_LABEL[key],
                    done: !!match,
                    note: match?.description ?? "",
                    date: match?.performedAt.slice(0, 10) ?? "",
                  };
                });
                const done = steps.filter((s) => s.done).length;
                return (
                  <div key={c.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold truncate">
                        {c.field?.name ?? "Field"} · {c.variety?.name ?? "Crop"}
                      </h3>
                      <span className="text-xs text-muted-foreground">{done}/{steps.length}</span>
                    </div>
                    <Progress value={Math.round((done / steps.length) * 100)} className="mt-2 h-2" />
                    <ol className="mt-4 space-y-2">
                      {steps.map((s, i) => (
                        <li key={s.key} className="flex items-start gap-3 rounded-lg border border-border p-2.5 text-sm">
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
          </AsyncState>
        </TabsContent>

        {/* === FIELDS === */}
        <TabsContent value="plots" className="mt-4">
          <AsyncState
            isLoading={fields.isLoading}
            error={fields.error}
            isEmpty={fieldList.length === 0}
            emptyMessage="No fields yet"
            emptyHint="Add a field to a farm to track crops on it."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {fieldList.map((f) => {
                const cycle = activeByField.get(f.id);
                const progress = cycle ? stageProgress(cycle) : 0;
                const stageIndex = cycle ? STAGE_ORDER.indexOf(cycle.stage) : -1;
                return (
                  <div key={f.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-muted-foreground">{f.farm?.name ?? "Farm"}</div>
                        <h3 className="font-display text-lg font-semibold truncate">{f.name}</h3>
                        <div className="text-sm text-muted-foreground">
                          {cycle?.variety?.name ?? "Fallow"} · {toNumber(f.areaHectares).toFixed(1)} ha
                        </div>
                      </div>
                      {cycle && (
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${stageTone[cycle.stage]}`}>
                          {cycle.stage}
                        </span>
                      )}
                    </div>
                    {cycle && (
                      <>
                        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                          <span>Cycle progress</span><span className="capitalize">{cycle.stage}</span>
                        </div>
                        <Progress value={progress} className="mt-1 h-2" />
                        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          {cycle.plantedAt && (
                            <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />Planted {cycle.plantedAt.slice(0, 10)}</span>
                          )}
                          {f.soilType && (
                            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{f.soilType}</span>
                          )}
                        </div>
                        <div className="mt-4 flex items-center gap-1.5">
                          {STAGE_ORDER.map((s, i) => (
                            <div key={s} className={`h-1.5 flex-1 rounded-full ${stageIndex >= i ? "bg-primary" : "bg-muted"}`} />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </AsyncState>
        </TabsContent>

        {/* === BATCHES === */}
        <TabsContent value="batches" className="mt-4">
          <AsyncState
            isLoading={harvests.isLoading}
            error={harvests.error}
            isEmpty={harvestList.length === 0}
            emptyMessage="No harvests recorded"
            emptyHint="Record a harvest against a crop cycle to generate a traceable batch."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {harvestList.map((b) => {
                const sold = (b.sales?.length ?? 0) > 0;
                const traceCode = `AGR-${b.harvestedAt.slice(0, 10).replace(/-/g, "")}-${b.id.slice(0, 6).toUpperCase()}`;
                return (
                  <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-muted-foreground">{b.field?.name ?? "Field"}</div>
                        <h3 className="font-display text-lg font-semibold truncate">
                          {b.cropCycle?.variety?.name ?? "Harvest"}
                        </h3>
                        <div className="text-sm text-muted-foreground">
                          {toNumber(b.quantity).toLocaleString()} {b.unit} · {b.harvestedAt.slice(0, 10)}
                        </div>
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
                    <div className="mt-3 font-mono text-xs text-muted-foreground break-all">{traceCode}</div>
                    <div className="mt-4 flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1">View Trace</Button>
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => toast.success(sold ? "Batch already has sales recorded" : "Record a sale from the Sales page")}
                      >
                        {sold ? "Sold ✓" : "Sell Batch"}
                      </Button>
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
