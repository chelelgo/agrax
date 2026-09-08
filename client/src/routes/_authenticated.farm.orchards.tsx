import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useFruitHarvests, useNurseryStock, useOrchardBlocks } from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import { TreePine, Sprout, Apple, Package, Plus, Scissors, GitBranch, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/farm/orchards")({
  head: () => ({ meta: [{ title: "Orchards & Nursery · AgriOS" }, { name: "description", content: "Dual-revenue orchards: fruit harvest + sapling nursery." }] }),
  component: OrchardsPage,
});

/** Reference checklist for establishing a new block. */
const plantingSteps = [
  { k: "Site selection & pit marking", icon: TreePine },
  { k: "Hole digging (60×60×60cm)", icon: Sprout },
  { k: "Compost + topsoil backfill", icon: Package },
  { k: "Seedling transplant", icon: Sprout },
  { k: "Mulching & first irrigation", icon: Check },
];

function OrchardsPage() {
  const blocks = useOrchardBlocks();
  const nursery = useNurseryStock();
  const fruit = useFruitHarvests();

  const blockList = blocks.data ?? [];
  const nurseryList = nursery.data ?? [];
  const fruitList = fruit.data ?? [];

  const totalTrees = blockList.reduce((s, b) => s + b.treeCount, 0);
  const totalBagged = nurseryList.reduce((s, n) => s + n.bagged, 0);
  const totalSold = nurseryList.reduce((s, n) => s + n.soldToDate, 0);
  const exportKg = fruitList.reduce((s, f) => s + toNumber(f.exportKg), 0);

  return (
    <AppShell>
      <PageHeader
        title="Commercial Orchards & Nursery"
        subtitle="Tree-by-tree tracking · sapling sales · fruit grading"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Block</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Orchard Trees" value={totalTrees.toLocaleString()} icon={TreePine} tone="primary" />
        <StatCard label="Nursery Bagged" value={totalBagged.toLocaleString()} icon={Sprout} tone="success" />
        <StatCard label="Seedlings Sold" value={totalSold.toLocaleString()} icon={Package} tone="honey" />
        <StatCard label="Export-Grade Fruit" value={`${Math.round(exportKg).toLocaleString()} kg`} icon={Apple} tone="earth" />
      </div>

      <Tabs defaultValue="blocks" className="mt-6">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="blocks">Orchard Blocks</TabsTrigger>
          <TabsTrigger value="nursery">Nursery Stock</TabsTrigger>
          <TabsTrigger value="harvest">Fruit Harvest & Grading</TabsTrigger>
          <TabsTrigger value="planting">Planting Wizard</TabsTrigger>
        </TabsList>

        <TabsContent value="blocks" className="mt-4">
          <AsyncState
            isLoading={blocks.isLoading}
            error={blocks.error}
            isEmpty={blockList.length === 0}
            emptyMessage="No orchard blocks"
            emptyHint="Create a block to track trees, pruning and grafting."
          >
            <div className="grid gap-4 md:grid-cols-2">
              {blockList.map((b) => {
                const canopy = toNumber(b.canopyPercent);
                const years = b.yearsToBearing === null ? null : toNumber(b.yearsToBearing);
                return (
                  <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-muted-foreground">
                          {b.farm?.name ?? "Farm"} · {b.variety}
                        </div>
                        <h3 className="font-display text-lg font-semibold truncate">{b.name}</h3>
                        <div className="text-sm text-muted-foreground">
                          {b.treeCount} trees{b.plantedAt ? ` · planted ${b.plantedAt.slice(0, 10)}` : ""}
                        </div>
                      </div>
                      <Badge variant={b.status === "bearing" ? "default" : "outline"} className="capitalize">
                        {b.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                      <span>Canopy cover</span><span>{canopy ? `${canopy}%` : "not recorded"}</span>
                    </div>
                    <Progress value={canopy} className="mt-1 h-2" />
                    <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-lg bg-muted/40 p-2.5">
                        <div className="flex items-center gap-1 text-muted-foreground"><Scissors className="h-3 w-3" />Pruned</div>
                        <div className="mt-0.5 font-medium text-foreground">{b.lastPrunedAt?.slice(0, 10) ?? "—"}</div>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-2.5">
                        <div className="flex items-center gap-1 text-muted-foreground"><GitBranch className="h-3 w-3" />Grafted</div>
                        <div className="mt-0.5 font-medium text-foreground">{b.graftedAt?.slice(0, 10) ?? "—"}</div>
                      </div>
                      <div className="rounded-lg bg-muted/40 p-2.5">
                        <div className="text-muted-foreground">To bearing</div>
                        <div className="mt-0.5 font-medium text-foreground">
                          {years === null ? "—" : years <= 0 ? "Now" : `${years}y`}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </AsyncState>
        </TabsContent>

        <TabsContent value="nursery" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={nursery.isLoading}
              error={nursery.error}
              isEmpty={nurseryList.length === 0}
              emptyMessage="No nursery stock"
              emptyHint="Add a nursery batch to track germination and sapling sales."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Species</th>
                      <th className="px-4 py-3">Rootstock</th>
                      <th className="px-4 py-3">Purchased</th>
                      <th className="px-4 py-3">Seeds</th>
                      <th className="px-4 py-3">Germination</th>
                      <th className="px-4 py-3">Bagged</th>
                      <th className="px-4 py-3">Sold</th>
                      <th className="px-4 py-3">Ask / unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nurseryList.map((n) => {
                      // Germination rate is derived, not stored, so it can never drift.
                      const rate = n.seedsSown > 0 ? (n.germinated / n.seedsSown) * 100 : 0;
                      return (
                        <tr key={n.id} className="border-t border-border hover:bg-muted/30">
                          <td className="px-4 py-3 font-medium">{n.species}</td>
                          <td className="px-4 py-3 text-muted-foreground">{n.rootstock ?? "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{n.purchasedAt?.slice(0, 10) ?? "—"}</td>
                          <td className="px-4 py-3">{n.seedsSown.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                                <div className="h-full bg-success" style={{ width: `${rate}%` }} />
                              </div>
                              <span className="text-xs">{rate.toFixed(1)}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">{n.bagged.toLocaleString()}</td>
                          <td className="px-4 py-3 font-medium text-success">{n.soldToDate.toLocaleString()}</td>
                          <td className="px-4 py-3">${toNumber(n.unitPrice).toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="harvest" className="mt-4">
          <AsyncState
            isLoading={fruit.isLoading}
            error={fruit.error}
            isEmpty={fruitList.length === 0}
            emptyMessage="No fruit harvests"
            emptyHint="Record a pick to grade it into export, local and blemished."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {fruitList.map((f) => {
                const exportKgV = toNumber(f.exportKg);
                const localKg = toNumber(f.localKg);
                const blemished = toNumber(f.blemishedKg);
                const total = toNumber(f.totalKg) || exportKgV + localKg + blemished;
                const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
                return (
                  <div key={f.id} className="rounded-2xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs text-muted-foreground">
                          {f.batchCode} · {f.orchardBlock?.name ?? "Block"}
                        </div>
                        <h3 className="font-display text-lg font-semibold">
                          {f.orchardBlock?.variety ?? "Fruit"}
                        </h3>
                        <div className="text-sm text-muted-foreground">
                          {total.toLocaleString()} kg · {f.pickedAt.slice(0, 10)}
                        </div>
                      </div>
                      <Apple className="h-6 w-6 text-earth" />
                    </div>
                    <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted">
                      <div className="bg-success" style={{ width: `${pct(exportKgV)}%` }} title="Export" />
                      <div className="bg-honey" style={{ width: `${pct(localKg)}%` }} title="Local" />
                      <div className="bg-destructive" style={{ width: `${pct(blemished)}%` }} title="Blemished" />
                    </div>
                    <ul className="mt-3 space-y-1 text-xs">
                      <li className="flex justify-between"><span className="text-success">Export grade</span><span>{exportKgV} kg</span></li>
                      <li className="flex justify-between"><span className="text-honey-foreground">Local market</span><span>{localKg} kg</span></li>
                      <li className="flex justify-between"><span className="text-destructive">Blemished / cull</span><span>{blemished} kg</span></li>
                    </ul>
                    <Button size="sm" className="mt-4 w-full">Route to Sales Hub</Button>
                  </div>
                );
              })}
            </div>
          </AsyncState>
        </TabsContent>

        <TabsContent value="planting" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-display text-lg font-semibold">New Orchard Planting Wizard</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Reference checklist for establishing a new block.
            </p>
            <ol className="mt-5 space-y-3">
              {plantingSteps.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li key={s.k} className="flex items-center gap-3 rounded-xl border border-border p-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-muted text-muted-foreground">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium">Step {i + 1} · {s.k}</div>
                    </div>
                    <Button variant="outline" size="sm">Mark done</Button>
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
