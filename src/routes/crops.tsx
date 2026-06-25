import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { plots, harvestBatches } from "@/lib/mock-data";
import { Sprout, Layers, QrCode, Package, MapPin, CalendarDays, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

export const Route = createFileRoute("/crops")({
  head: () => ({ meta: [{ title: "Crops & Plots · AgriOS" }, { name: "description", content: "Plot tracking, crop cycles, and traceable batch generation." }] }),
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
        title="Crops & Plots"
        subtitle="Field-to-market traceability across every plot"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Plot</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Active Plots" value={`${plots.length}`} icon={Layers} tone="primary" />
        <StatCard label="Total Acreage" value={`${totalAcres} ac`} icon={Sprout} tone="success" />
        <StatCard label="Batches Tagged" value={`${harvestBatches.length}`} icon={QrCode} tone="honey" />
        <StatCard label="Listed for Sale" value={`${harvestBatches.filter(b => b.listed).length}`} icon={Package} tone="earth" />
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Plots</h2>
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

      <h2 className="mt-10 mb-3 font-display text-lg font-semibold">Harvest Batches & Traceability</h2>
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
    </AppShell>
  );
}
