import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { apiaries, hiveInspections, honeyExtraction } from "@/lib/mock-data";
import { Hexagon, MapPin, Crown, Droplet, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/apiculture")({
  head: () => ({ meta: [{ title: "Apiculture · AgriOS" }, { name: "description", content: "Apiaries, hive inspections, and honey/wax logs." }] }),
  component: ApiculturePage,
});

function ApiculturePage() {
  const totalHives = apiaries.reduce((s, a) => s + a.hives, 0);
  const totalHoney = honeyExtraction.reduce((s, h) => s + h.honeyKg, 0);

  return (
    <AppShell>
      <PageHeader
        title="Apiculture"
        subtitle="Apiaries, hive inspections and honey extraction"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Inspection</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Apiaries" value={`${apiaries.length}`} icon={MapPin} tone="primary" />
        <StatCard label="Total Hives" value={`${totalHives}`} icon={Hexagon} tone="honey" />
        <StatCard label="Queens Healthy" value="22/24" icon={Crown} tone="success" />
        <StatCard label="Honey YTD" value={`${totalHoney} kg`} icon={Droplet} tone="honey" delta={11.2} />
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Apiaries</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {apiaries.map((a) => (
          <div key={a.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">{a.id}</div>
                <h3 className="font-display text-lg font-semibold">{a.name}</h3>
                <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />{a.gps}
                </div>
              </div>
              <div className="shrink-0 grid h-14 w-14 place-items-center rounded-xl bg-honey/20 text-honey-foreground">
                <Hexagon className="h-7 w-7" />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-muted/40 p-2.5">
                <div className="text-xs text-muted-foreground">Hives</div>
                <div className="font-display text-lg font-bold">{a.hives}</div>
              </div>
              <div className="rounded-lg bg-muted/40 p-2.5">
                <div className="text-xs text-muted-foreground">Queen</div>
                <div className="text-sm font-medium">{a.queenHealth}</div>
              </div>
              <div className="rounded-lg bg-muted/40 p-2.5">
                <div className="text-xs text-muted-foreground">Pests</div>
                <div className="text-sm font-medium">{a.pests}</div>
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">Last inspection: {a.lastInspection}</div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-4 font-display text-lg font-semibold">Inspection Checklist</h2>
          <ul className="space-y-3">
            {hiveInspections.map((h) => (
              <li key={h.hive} className="rounded-xl border border-border p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{h.hive} <span className="text-xs text-muted-foreground">· {h.apiary}</span></div>
                  <span className="text-xs text-muted-foreground">{h.date}</span>
                </div>
                <div className="mt-2 grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-3">
                  <label className="flex items-center gap-2"><Checkbox defaultChecked={h.queen !== "Eggs only"} /><span>Queen: {h.queen}</span></label>
                  <label className="flex items-center gap-2"><Checkbox defaultChecked /><span>Supers: {h.supers}</span></label>
                  <label className="flex items-center gap-2"><Checkbox defaultChecked={h.pests === "None"} /><span>Pests: {h.pests}</span></label>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-4 font-display text-lg font-semibold">Honey & Wax Extraction</h2>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                <tr><th className="px-3 py-2">Batch</th><th className="px-3 py-2">Apiary</th><th className="px-3 py-2">Honey</th><th className="px-3 py-2">Wax</th><th className="px-3 py-2">Date</th></tr>
              </thead>
              <tbody>
                {honeyExtraction.map((h) => (
                  <tr key={h.batch} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{h.batch}</td>
                    <td className="px-3 py-2 text-muted-foreground">{h.apiary}</td>
                    <td className="px-3 py-2">{h.honeyKg} kg</td>
                    <td className="px-3 py-2">{h.waxKg} kg</td>
                    <td className="px-3 py-2 text-muted-foreground">{h.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
