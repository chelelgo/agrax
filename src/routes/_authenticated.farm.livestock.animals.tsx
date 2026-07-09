import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { livestock, healthLogs, feedLog } from "@/lib/mock-data";
import { Beef, HeartPulse, Syringe, Scale, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/farm/livestock/animals")({
  head: () => ({ meta: [{ title: "Livestock · AgriOS" }, { name: "description", content: "Individual animal tracking, health logs, and FCR." }] }),
  component: LivestockPage,
});

const healthTone = (h: string) =>
  h === "Healthy" ? "bg-success/15 text-success"
  : h.includes("Quarantine") ? "bg-warning/15 text-warning-foreground"
  : h.includes("Monitoring") ? "bg-honey/20 text-honey-foreground"
  : "bg-destructive/10 text-destructive";

function LivestockPage() {
  return (
    <AppShell>
      <PageHeader
        title="Livestock Registry"
        subtitle="Individual tracking for cows, goats, sheep — RFID enabled"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />Add Animal</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Animals" value="87" icon={Beef} tone="primary" />
        <StatCard label="In Treatment" value="3" icon={HeartPulse} tone="destructive" delta={-1.5} />
        <StatCard label="Vaccines Due (30d)" value="12" icon={Syringe} tone="warning" />
        <StatCard label="Avg Dairy FCR" value="7.8" icon={Scale} tone="success" hint="kg feed per kg gain" />
      </div>

      <Tabs defaultValue="registry" className="mt-6">
        <TabsList>
          <TabsTrigger value="registry">Registry</TabsTrigger>
          <TabsTrigger value="health">Health Logs</TabsTrigger>
          <TabsTrigger value="feed">Feed & FCR</TabsTrigger>
        </TabsList>

        <TabsContent value="registry" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Tag / RFID</th>
                    <th className="px-4 py-3">Species</th>
                    <th className="px-4 py-3">Breed</th>
                    <th className="px-4 py-3">Age</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Health</th>
                    <th className="px-4 py-3">Last Vaccine</th>
                  </tr>
                </thead>
                <tbody>
                  {livestock.map((a) => (
                    <tr key={a.id} className="border-t border-border hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{a.id}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{a.tag}</td>
                      <td className="px-4 py-3">{a.species}</td>
                      <td className="px-4 py-3 text-muted-foreground">{a.breed}</td>
                      <td className="px-4 py-3">{a.age}</td>
                      <td className="px-4 py-3"><Badge variant="outline">{a.status}</Badge></td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${healthTone(a.health)}`}>{a.health}</span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{a.lastVaccine}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="health" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <ul className="divide-y divide-border">
              {healthLogs.map((l) => (
                <li key={l.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-3">
                  <span className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    l.type === "AI" ? "bg-primary/10 text-primary" :
                    l.type === "Vaccine" ? "bg-success/15 text-success" :
                    l.type === "Quarantine" ? "bg-warning/20 text-warning-foreground" :
                    "bg-destructive/10 text-destructive"
                  }`}>{l.type}</span>
                  <div className="min-w-0">
                    <div className="font-medium">{l.animal}</div>
                    <div className="text-sm text-muted-foreground">{l.note}</div>
                  </div>
                  <span className="text-xs text-muted-foreground">{l.date}</span>
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="feed" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Feed (kg)</th>
                  <th className="px-4 py-3">Weight Gain (kg)</th>
                  <th className="px-4 py-3">FCR</th>
                  <th className="px-4 py-3">Efficiency</th>
                </tr>
              </thead>
              <tbody>
                {feedLog.map((f) => {
                  const eff = Math.max(0, Math.min(100, Math.round(100 - (f.fcr - 1.5) * 12)));
                  return (
                    <tr key={f.animal} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{f.animal}</td>
                      <td className="px-4 py-3">{f.feedKg.toLocaleString()}</td>
                      <td className="px-4 py-3">{f.gainKg}</td>
                      <td className="px-4 py-3 font-mono">{f.fcr.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                            <div className="h-full bg-success" style={{ width: `${eff}%` }} />
                          </div>
                          <span className="text-xs text-muted-foreground">{eff}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
