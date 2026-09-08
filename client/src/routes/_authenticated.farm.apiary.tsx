import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  useApiaries,
  useForageLogs,
  useHives,
  useHoneyExtractions,
} from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import type { HiveStatus } from "@/lib/api-types";
import { Hexagon, MapPin, Crown, Droplet, Plus, AlertTriangle, Flower2, Bug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/farm/apiary")({
  head: () => ({ meta: [{ title: "Apiary Ecosystem · AgriOS" }, { name: "description", content: "Colony registry, forage log, and multi-extract harvest." }] }),
  component: ApiculturePage,
});

const statusTone: Record<HiveStatus, string> = {
  strong: "bg-success/15 text-success",
  building: "bg-primary/10 text-primary",
  treat: "bg-warning/20 text-warning-foreground",
  requeen: "bg-destructive/10 text-destructive",
  collapsed: "bg-muted text-muted-foreground",
};

/** Varroa counts at or above this need treatment. */
const VARROA_THRESHOLD = 5;

/** Whole years since the queen was installed. */
function queenAge(installedAt: string | null): string {
  if (!installedAt) return "—";
  const years = (Date.now() - new Date(installedAt).getTime()) / (365 * 86_400_000);
  return years >= 1 ? `${years.toFixed(0)}y` : `${years.toFixed(1)}y`;
}

function ApiculturePage() {
  const apiaries = useApiaries();
  const hives = useHives();
  const forageLogs = useForageLogs();
  const extractions = useHoneyExtractions();

  const apiaryList = apiaries.data ?? [];
  const hiveList = hives.data ?? [];
  const forageList = forageLogs.data ?? [];
  const extractionList = extractions.data ?? [];

  const totalHives = hiveList.length;
  const needsAction = hiveList.filter((h) => h.status !== "strong").length;

  const totalHoney = extractionList.reduce((s, e) => s + toNumber(e.honeyKg), 0);
  const totalWax = extractionList.reduce((s, e) => s + toNumber(e.beeswaxKg), 0);
  const totalPropolis = extractionList.reduce((s, e) => s + toNumber(e.propolisGrams), 0);
  const totalRoyalJelly = extractionList.reduce((s, e) => s + toNumber(e.royalJellyGrams), 0);

  // Hive counts per apiary, for the apiary cards.
  const hivesByApiary = new Map<string, number>();
  for (const h of hiveList) {
    hivesByApiary.set(h.apiaryId, (hivesByApiary.get(h.apiaryId) ?? 0) + 1);
  }

  return (
    <AppShell>
      <PageHeader
        title="Apiary Ecosystem"
        subtitle="Colonies · forage seasons · multi-product extraction"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Inspection</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Apiaries" value={`${apiaryList.length}`} icon={MapPin} tone="primary" />
        <StatCard label="Active Hives" value={`${totalHives}`} icon={Hexagon} tone="honey" />
        <StatCard label="Honey Extracted" value={`${totalHoney.toFixed(0)} kg`} icon={Droplet} tone="honey" />
        <StatCard label="Hives Needing Action" value={`${needsAction}`} icon={AlertTriangle} tone={needsAction ? "destructive" : "success"} />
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
            <AsyncState
              isLoading={hives.isLoading}
              error={hives.error}
              isEmpty={hiveList.length === 0}
              emptyMessage="No hives registered"
              emptyHint="Add a hive to an apiary to track its colony."
            >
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
                    {hiveList.map((h) => {
                      const varroa = toNumber(h.varroaCount);
                      return (
                        <tr key={h.id} className="border-t border-border hover:bg-muted/30">
                          <td className="px-4 py-3 font-medium">{h.code}</td>
                          <td className="px-4 py-3 text-muted-foreground">{h.apiary?.name ?? "—"}</td>
                          <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{h.hiveType}</Badge></td>
                          <td className="px-4 py-3">{queenAge(h.queenInstalledAt)}</td>
                          <td className="px-4 py-3 text-muted-foreground">{h.temperament ?? "—"}</td>
                          <td className="px-4 py-3">{h.supers}</td>
                          <td className={`px-4 py-3 font-medium ${varroa >= VARROA_THRESHOLD ? "text-destructive" : "text-success"}`}>
                            {varroa}/100
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusTone[h.status]}`}>
                              {h.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="apiaries" className="mt-4">
          <AsyncState
            isLoading={apiaries.isLoading}
            error={apiaries.error}
            isEmpty={apiaryList.length === 0}
            emptyMessage="No apiaries yet"
            emptyHint="Create an apiary on a farm to place hives in it."
          >
            <div className="grid gap-4 md:grid-cols-2">
              {apiaryList.map((a) => {
                const count = hivesByApiary.get(a.id) ?? a.hives?.length ?? 0;
                const inApiary = hiveList.filter((h) => h.apiaryId === a.id);
                const strong = inApiary.filter((h) => h.status === "strong").length;
                const pestIssues = inApiary.filter(
                  (h) => toNumber(h.varroaCount) >= VARROA_THRESHOLD,
                ).length;
                const gps =
                  a.latitude !== null && a.longitude !== null
                    ? `${toNumber(a.latitude).toFixed(4)}, ${toNumber(a.longitude).toFixed(4)}`
                    : "No coordinates";
                return (
                  <div key={a.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-muted-foreground">{a.farm?.name ?? "Farm"}</div>
                        <h3 className="font-display text-lg font-semibold">{a.name}</h3>
                        <div className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />{gps}
                        </div>
                      </div>
                      <div className="shrink-0 grid h-14 w-14 place-items-center rounded-xl bg-honey/20 text-honey-foreground">
                        <Hexagon className="h-7 w-7" />
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-lg bg-muted/40 p-2.5">
                        <div className="text-xs text-muted-foreground">Hives</div>
                        <div className="font-display text-lg font-bold">{count}</div>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-2.5">
                        <div className="text-xs text-muted-foreground">Strong</div>
                        <div className="text-sm font-medium">{strong}/{count}</div>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-2.5">
                        <div className="text-xs text-muted-foreground">Varroa alerts</div>
                        <div className="text-sm font-medium">{pestIssues}</div>
                      </div>
                    </div>
                    <div className="mt-3 text-xs text-muted-foreground">
                      Last inspection: {a.lastInspectedAt?.slice(0, 10) ?? "never"}
                    </div>
                  </div>
                );
              })}
            </div>
          </AsyncState>
        </TabsContent>

        <TabsContent value="forage" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-4 font-display text-lg font-semibold">Forage & Health Log</h2>
            <AsyncState
              isLoading={forageLogs.isLoading}
              error={forageLogs.error}
              isEmpty={forageList.length === 0}
              emptyMessage="No forage entries"
              emptyHint="Log flora, season and treatments against an apiary."
            >
              <ul className="space-y-3">
                {forageList.map((f) => (
                  <li key={f.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-xl border border-border p-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-honey/20 text-honey-foreground">
                      <Flower2 className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-medium">
                        {f.flora} <span className="text-xs text-muted-foreground capitalize">· {f.season} season</span>
                      </div>
                      {f.treatment ? (
                        <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-warning-foreground">
                          <Bug className="h-3 w-3" />{f.treatment}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground">No treatment logged</div>
                      )}
                      <div className="text-xs text-muted-foreground/70">{f.apiary?.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">{f.recordedAt.slice(0, 10)}</div>
                      {f.swarmAlert && <Badge className="mt-1 bg-warning text-warning-foreground">Swarm risk</Badge>}
                    </div>
                  </li>
                ))}
              </ul>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="extract" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Honey extracted" value={`${totalHoney.toFixed(1)} kg`} icon={Droplet} tone="honey" />
            <StatCard label="Beeswax" value={`${totalWax.toFixed(1)} kg`} icon={Hexagon} tone="earth" />
            <StatCard label="Propolis" value={`${totalPropolis.toFixed(0)} g`} icon={Crown} tone="primary" />
            <StatCard label="Royal Jelly" value={`${totalRoyalJelly.toFixed(0)} g`} icon={Crown} tone="success" />
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={extractions.isLoading}
              error={extractions.error}
              isEmpty={extractionList.length === 0}
              emptyMessage="No extractions recorded"
              emptyHint="Record an extraction batch to track honey, wax, propolis and royal jelly."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Batch</th>
                      <th className="px-4 py-3">Apiary</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Honey</th>
                      <th className="px-4 py-3">Beeswax</th>
                      <th className="px-4 py-3">Propolis</th>
                      <th className="px-4 py-3">Royal Jelly</th>
                      <th className="px-4 py-3">Routed to</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extractionList.map((m) => (
                      <tr key={m.id} className="border-t border-border hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">{m.batchCode}</td>
                        <td className="px-4 py-3 text-muted-foreground">{m.apiary?.name ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{m.extractedAt.slice(0, 10)}</td>
                        <td className="px-4 py-3">{toNumber(m.honeyKg)} kg</td>
                        <td className="px-4 py-3">{toNumber(m.beeswaxKg)} kg</td>
                        <td className="px-4 py-3">{toNumber(m.propolisGrams)} g</td>
                        <td className="px-4 py-3">{toNumber(m.royalJellyGrams)} g</td>
                        <td className="px-4 py-3">
                          {m.routedTo ? <Badge variant="outline">{m.routedTo}</Badge> : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
