import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { apiaries, hiveColonies, forageLog, multiExtract } from "@/lib/mock-data";
import { Hexagon, MapPin, Crown, Droplet, Plus, AlertTriangle, Flower2, Bug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/farm/apiary")({
  head: () => ({ meta: [{ title: "Apiary Ecosystem · AgriOS" }, { name: "description", content: "Colony registry, forage log, and multi-extract harvest." }] }),
  component: ApiculturePage,
});

const statusTone: Record<string, string> = {
  Strong: "bg-success/15 text-success",
  Treat: "bg-warning/20 text-warning-foreground",
  "Re-queen": "bg-destructive/10 text-destructive",
};

function ApiculturePage() {
  const totalHives = apiaries.reduce((s, a) => s + a.hives, 0);
  const totalHoney = multiExtract.reduce((s, h) => s + h.honeyKg, 0);
  const totalWax = multiExtract.reduce((s, h) => s + h.beeswaxKg, 0);
  const treatNeeded = hiveColonies.filter(h => h.status !== "Strong").length;

  return (
    <AppShell>
      <PageHeader
        title="Apiary Ecosystem"
        subtitle="Colonies · forage seasons · multi-product extraction"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Inspection</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Apiaries" value={`${apiaries.length}`} icon={MapPin} tone="primary" />
        <StatCard label="Active Hives" value={`${totalHives}`} icon={Hexagon} tone="honey" />
        <StatCard label="Honey YTD" value={`${totalHoney} kg`} icon={Droplet} tone="honey" delta={11.2} />
        <StatCard label="Hives Needing Action" value={`${treatNeeded}`} icon={AlertTriangle} tone={treatNeeded ? "destructive" : "success"} />
      </div>

      <Tabs defaultValue="colonies" className="mt-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="colonies">Colony Registry</TabsTrigger>
          <TabsTrigger value="apiaries">Apiaries</TabsTrigger>
          <TabsTrigger value="forage">Forage & Health</TabsTrigger>
          <TabsTrigger value="extract">Multi-Extract Harvest</TabsTrigger>
        </TabsList>

        <TabsContent value="colonies" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Hive</th>
                    <th className="px-4 py-3">Apiary</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Queen Age</th>
                    <th className="px-4 py-3">Temperament</th>
                    <th className="px-4 py-3">Supers</th>
                    <th className="px-4 py-3">Varroa</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {hiveColonies.map((h) => (
                    <tr key={h.id} className="border-t border-border hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{h.id}</td>
                      <td className="px-4 py-3 text-muted-foreground">{h.apiary}</td>
                      <td className="px-4 py-3"><Badge variant="outline">{h.type}</Badge></td>
                      <td className="px-4 py-3">{h.queenAge}</td>
                      <td className="px-4 py-3 text-muted-foreground">{h.temperament}</td>
                      <td className="px-4 py-3">{h.supers}</td>
                      <td className={`px-4 py-3 font-medium ${h.varroa >= 5 ? "text-destructive" : "text-success"}`}>{h.varroa}/100</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusTone[h.status]}`}>{h.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="apiaries" className="mt-4">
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
        </TabsContent>

        <TabsContent value="forage" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-4 font-display text-lg font-semibold">Forage & Health Log</h2>
            <ul className="space-y-3">
              {forageLog.map((f, i) => (
                <li key={i} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl border border-border p-3">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-honey/20 text-honey-foreground">
                    <Flower2 className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-medium">{f.flora} <span className="text-xs text-muted-foreground">· {f.season} season</span></div>
                    {f.treatment && <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-warning-foreground"><Bug className="h-3 w-3" />{f.treatment}</div>}
                    {!f.treatment && <div className="text-xs text-muted-foreground">No treatment logged</div>}
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">{f.date}</div>
                    {f.swarmAlert && <Badge className="mt-1 bg-warning text-warning-foreground">Swarm risk</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="extract" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Honey extracted" value={`${totalHoney} kg`} icon={Droplet} tone="honey" />
            <StatCard label="Beeswax" value={`${totalWax.toFixed(1)} kg`} icon={Hexagon} tone="earth" />
            <StatCard label="Propolis" value={`${multiExtract.reduce((s, m) => s + m.propolisG, 0)} g`} icon={Crown} tone="primary" />
            <StatCard label="Royal Jelly" value={`${multiExtract.reduce((s, m) => s + m.royalJellyG, 0)} g`} icon={Crown} tone="success" />
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Honey</th>
                    <th className="px-4 py-3">Beeswax</th>
                    <th className="px-4 py-3">Propolis</th>
                    <th className="px-4 py-3">Royal Jelly</th>
                    <th className="px-4 py-3">Routed to</th>
                  </tr>
                </thead>
                <tbody>
                  {multiExtract.map((m) => (
                    <tr key={m.batch} className="border-t border-border hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{m.batch}</td>
                      <td className="px-4 py-3 text-muted-foreground">{m.date}</td>
                      <td className="px-4 py-3">{m.honeyKg} kg</td>
                      <td className="px-4 py-3">{m.beeswaxKg} kg</td>
                      <td className="px-4 py-3">{m.propolisG} g</td>
                      <td className="px-4 py-3">{m.royalJellyG} g</td>
                      <td className="px-4 py-3"><Badge variant="outline">{m.routed}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
