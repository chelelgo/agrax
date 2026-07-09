import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { orchardBlocks, nurseryStock, fruitHarvest } from "@/lib/mock-data";
import { TreePine, Sprout, Apple, Package, Plus, Scissors, GitBranch, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/farm/orchards")({
  head: () => ({ meta: [{ title: "Orchards & Nursery · AgriOS" }, { name: "description", content: "Dual-revenue orchards: fruit harvest + sapling nursery." }] }),
  component: OrchardsPage,
});

const plantingSteps = [
  { k: "Site selection & pit marking", icon: TreePine },
  { k: "Hole digging (60×60×60cm)", icon: Sprout },
  { k: "Compost + topsoil backfill", icon: Package },
  { k: "Seedling transplant", icon: Sprout },
  { k: "Mulching & first irrigation", icon: Check },
];

function OrchardsPage() {
  const totalTrees = orchardBlocks.reduce((s, b) => s + b.trees, 0);
  const totalBagged = nurseryStock.reduce((s, n) => s + n.bagged, 0);
  const totalSold = nurseryStock.reduce((s, n) => s + n.soldYTD, 0);
  const exportKg = fruitHarvest.reduce((s, f) => s + f.export, 0);

  return (
    <AppShell>
      <PageHeader
        title="Commercial Orchards & Nursery"
        subtitle="Tree-by-tree tracking · sapling sales · fruit grading"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Block</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Orchard Trees" value={totalTrees.toLocaleString()} icon={TreePine} tone="primary" />
        <StatCard label="Nursery Bagged" value={totalBagged.toLocaleString()} icon={Sprout} tone="success" delta={6.2} />
        <StatCard label="Seedlings Sold YTD" value={totalSold.toLocaleString()} icon={Package} tone="honey" />
        <StatCard label="Export-Grade Fruit" value={`${exportKg.toLocaleString()} kg`} icon={Apple} tone="earth" delta={9.8} />
      </div>

      <Tabs defaultValue="blocks" className="mt-6">
        <TabsList>
          <TabsTrigger value="blocks">Orchard Blocks</TabsTrigger>
          <TabsTrigger value="nursery">Nursery Stock</TabsTrigger>
          <TabsTrigger value="harvest">Fruit Harvest & Grading</TabsTrigger>
          <TabsTrigger value="planting">Planting Wizard</TabsTrigger>
        </TabsList>

        <TabsContent value="blocks" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2">
            {orchardBlocks.map((b) => (
              <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{b.id} · {b.variety}</div>
                    <h3 className="font-display text-lg font-semibold truncate">{b.name}</h3>
                    <div className="text-sm text-muted-foreground">{b.trees} trees · planted {b.planted}</div>
                  </div>
                  <Badge variant={b.status === "Bearing" ? "default" : "outline"}>{b.status}</Badge>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Canopy health</span><span>{b.canopy}%</span>
                </div>
                <Progress value={b.canopy} className="mt-1 h-2" />
                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <div className="flex items-center gap-1 text-muted-foreground"><Scissors className="h-3 w-3" />Pruned</div>
                    <div className="mt-0.5 font-medium text-foreground">{b.pruned}</div>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <div className="flex items-center gap-1 text-muted-foreground"><GitBranch className="h-3 w-3" />Grafted</div>
                    <div className="mt-0.5 font-medium text-foreground">{b.grafted}</div>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2.5">
                    <div className="text-muted-foreground">To bearing</div>
                    <div className="mt-0.5 font-medium text-foreground">{b.yearsToBearing === 0 ? "Now" : `${b.yearsToBearing}y`}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="nursery" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Species</th>
                    <th className="px-4 py-3">Rootstock</th>
                    <th className="px-4 py-3">Purchased</th>
                    <th className="px-4 py-3">Seeds</th>
                    <th className="px-4 py-3">Germination</th>
                    <th className="px-4 py-3">Bagged</th>
                    <th className="px-4 py-3">Sold YTD</th>
                    <th className="px-4 py-3">Ask / unit</th>
                  </tr>
                </thead>
                <tbody>
                  {nurseryStock.map((n) => (
                    <tr key={n.id} className="border-t border-border hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">{n.id}</td>
                      <td className="px-4 py-3">{n.species}</td>
                      <td className="px-4 py-3 text-muted-foreground">{n.rootstock}</td>
                      <td className="px-4 py-3 text-muted-foreground">{n.purchased}</td>
                      <td className="px-4 py-3">{n.seeds.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                            <div className="h-full bg-success" style={{ width: `${n.germRate}%` }} />
                          </div>
                          <span className="text-xs">{n.germRate}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{n.bagged.toLocaleString()}</td>
                      <td className="px-4 py-3 font-medium text-success">{n.soldYTD.toLocaleString()}</td>
                      <td className="px-4 py-3">${n.askUSD.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="harvest" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {fruitHarvest.map((f) => {
              const total = f.export + f.local + f.blemished;
              const exportPct = Math.round((f.export / total) * 100);
              const localPct = Math.round((f.local / total) * 100);
              const blemPct = 100 - exportPct - localPct;
              return (
                <div key={f.batch} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground">{f.batch} · {f.orchard}</div>
                      <h3 className="font-display text-lg font-semibold">{f.fruit}</h3>
                      <div className="text-sm text-muted-foreground">{f.totalKg.toLocaleString()} kg · {f.picked}</div>
                    </div>
                    <Apple className="h-6 w-6 text-earth" />
                  </div>
                  <div className="mt-4 flex h-2 overflow-hidden rounded-full">
                    <div className="bg-success" style={{ width: `${exportPct}%` }} title="Export" />
                    <div className="bg-honey" style={{ width: `${localPct}%` }} title="Local" />
                    <div className="bg-destructive" style={{ width: `${blemPct}%` }} title="Blemished" />
                  </div>
                  <ul className="mt-3 space-y-1 text-xs">
                    <li className="flex justify-between"><span className="text-success">Export grade</span><span>{f.export} kg</span></li>
                    <li className="flex justify-between"><span className="text-honey-foreground">Local market</span><span>{f.local} kg</span></li>
                    <li className="flex justify-between"><span className="text-destructive">Blemished / cull</span><span>{f.blemished} kg</span></li>
                  </ul>
                  <Button size="sm" className="mt-4 w-full">Route to Sales Hub</Button>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="planting" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">New Orchard Planting Wizard</h2>
            <p className="mt-1 text-sm text-muted-foreground">Step-by-step setup for a new block. Mark each step as completed.</p>
            <ol className="mt-5 space-y-3">
              {plantingSteps.map((s, i) => {
                const Icon = s.icon;
                const done = i < 2;
                return (
                  <li key={s.k} className="flex items-center gap-3 rounded-xl border border-border p-3">
                    <div className={`grid h-9 w-9 place-items-center rounded-full ${done ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>
                      {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">Step {i + 1} · {s.k}</div>
                      <div className="text-xs text-muted-foreground">{done ? "Completed" : "Pending"}</div>
                    </div>
                    <Button variant={done ? "outline" : "default"} size="sm">{done ? "Edit" : "Mark done"}</Button>
                  </li>
                );
              })}
            </ol>
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
