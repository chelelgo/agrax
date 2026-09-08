import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  useAnimalHealthLogs,
  useAnimalProduction,
  useAnimals,
  useLivestockSummary,
} from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import type { Animal } from "@/lib/api-types";
import { Beef, HeartPulse, Syringe, Scale, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/farm/livestock/animals")({
  head: () => ({ meta: [{ title: "Livestock · AgriOS" }, { name: "description", content: "Individual animal tracking, health logs, and production." }] }),
  component: LivestockPage,
});

const statusTone = (s: Animal["status"]) =>
  s === "active" ? "bg-success/15 text-success"
  : s === "quarantine" ? "bg-warning/15 text-warning-foreground"
  : s === "sold" ? "bg-primary/10 text-primary"
  : "bg-destructive/10 text-destructive";

const logTone = (t: string) => {
  const v = t.toLowerCase();
  if (v.includes("vaccin")) return "bg-success/15 text-success";
  if (v.includes("insemination") || v === "ai") return "bg-primary/10 text-primary";
  if (v.includes("quarantine")) return "bg-warning/20 text-warning-foreground";
  return "bg-destructive/10 text-destructive";
};

/** Whole years from a date of birth, or an age in days if that is all we have. */
function ageLabel(animal: Animal): string {
  if (animal.dateOfBirth) {
    const days = (Date.now() - new Date(animal.dateOfBirth).getTime()) / 86_400_000;
    if (days >= 365) return `${Math.floor(days / 365)}y`;
    return `${Math.floor(days / 30)}mo`;
  }
  if (animal.ageDays !== null) {
    return animal.ageDays >= 365 ? `${Math.floor(animal.ageDays / 365)}y` : `${animal.ageDays}d`;
  }
  return "—";
}

function LivestockPage() {
  const animals = useAnimals();
  const healthLogs = useAnimalHealthLogs();
  const production = useAnimalProduction();
  const summary = useLivestockSummary();

  const animalList = animals.data ?? [];
  const logList = healthLogs.data ?? [];
  const productionList = production.data ?? [];

  const totalAnimals = summary.data?.totals.totalAnimals ?? animalList.length;
  const inTreatment = animalList.filter((a) => a.status === "quarantine").length;

  // A follow-up date inside the next 30 days is a due appointment.
  const horizon = Date.now() + 30 * 86_400_000;
  const dueSoon = logList.filter(
    (l) => l.followUpAt && new Date(l.followUpAt).getTime() <= horizon,
  ).length;

  // Total recorded output, grouped by production type.
  const byType = new Map<string, { type: string; unit: string; total: number; count: number }>();
  for (const p of productionList) {
    const entry = byType.get(p.productionType) ?? {
      type: p.productionType,
      unit: p.unit ?? "",
      total: 0,
      count: 0,
    };
    entry.total += toNumber(p.quantity);
    entry.count += 1;
    byType.set(p.productionType, entry);
  }
  const productionTotals = [...byType.values()].sort((a, b) => b.total - a.total);
  const headlineProduction = productionTotals[0];

  return (
    <AppShell>
      <PageHeader
        title="Livestock Registry"
        subtitle="Individual tracking for cattle, goats, sheep — RFID enabled"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />Add Animal</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Animals" value={`${totalAnimals}`} icon={Beef} tone="primary" />
        <StatCard label="In Quarantine" value={`${inTreatment}`} icon={HeartPulse} tone="destructive" />
        <StatCard label="Follow-ups (30d)" value={`${dueSoon}`} icon={Syringe} tone="warning" />
        <StatCard
          label={headlineProduction ? `Total ${headlineProduction.type}` : "Production"}
          value={headlineProduction ? `${Math.round(headlineProduction.total).toLocaleString()} ${headlineProduction.unit}` : "—"}
          icon={Scale}
          tone="success"
          hint="All recorded output"
        />
      </div>

      <Tabs defaultValue="registry" className="mt-6">
        <TabsList>
          <TabsTrigger value="registry">Registry</TabsTrigger>
          <TabsTrigger value="health">Health Logs</TabsTrigger>
          <TabsTrigger value="production">Production</TabsTrigger>
        </TabsList>

        <TabsContent value="registry" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={animals.isLoading}
              error={animals.error}
              isEmpty={animalList.length === 0}
              emptyMessage="No animals registered"
              emptyHint="Add an animal to start tracking it individually."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Tag</th>
                      <th className="px-4 py-3">RFID</th>
                      <th className="px-4 py-3">Species</th>
                      <th className="px-4 py-3">Breed</th>
                      <th className="px-4 py-3">Sex</th>
                      <th className="px-4 py-3">Age</th>
                      <th className="px-4 py-3">Weight</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {animalList.map((a) => (
                      <tr key={a.id} className="border-t border-border hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">{a.tagNumber}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{a.rfidTag ?? "—"}</td>
                        <td className="px-4 py-3 capitalize">{a.species}</td>
                        <td className="px-4 py-3 text-muted-foreground">{a.breed?.name ?? "—"}</td>
                        <td className="px-4 py-3 capitalize">{a.sex}</td>
                        <td className="px-4 py-3">{ageLabel(a)}</td>
                        <td className="px-4 py-3">
                          {a.currentWeightKg !== null ? `${toNumber(a.currentWeightKg).toFixed(0)} kg` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusTone(a.status)}`}>
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="health" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <AsyncState
              isLoading={healthLogs.isLoading}
              error={healthLogs.error}
              isEmpty={logList.length === 0}
              emptyMessage="No health events logged"
              emptyHint="Vaccinations, treatments and check-ups will appear here."
            >
              <ul className="divide-y divide-border">
                {logList.map((l) => (
                  <li key={l.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-3">
                    <span className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${logTone(l.logType)}`}>
                      {l.logType}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium">{l.animal?.tagNumber ?? "Animal"}</div>
                      <div className="text-sm text-muted-foreground">
                        {l.diagnosis || l.treatment || l.notes || "—"}
                      </div>
                      {l.followUpAt && (
                        <div className="text-xs text-warning-foreground">
                          Follow-up {l.followUpAt.slice(0, 10)}
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{l.loggedAt.slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="production" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={production.isLoading}
              error={production.error}
              isEmpty={productionTotals.length === 0}
              emptyMessage="No production recorded"
              emptyHint="Log milk, eggs or other output against an animal."
            >
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Records</th>
                    <th className="px-4 py-3">Average per record</th>
                    <th className="px-4 py-3">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {productionTotals.map((p) => {
                    const max = productionTotals[0].total || 1;
                    const share = Math.round((p.total / max) * 100);
                    return (
                      <tr key={p.type} className="border-t border-border">
                        <td className="px-4 py-3 font-medium capitalize">{p.type}</td>
                        <td className="px-4 py-3">{p.total.toLocaleString()} {p.unit}</td>
                        <td className="px-4 py-3">{p.count}</td>
                        <td className="px-4 py-3 font-mono">{(p.total / p.count).toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                              <div className="h-full bg-success" style={{ width: `${share}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground">{share}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </AsyncState>
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
