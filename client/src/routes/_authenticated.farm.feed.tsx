import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { feedInventory, feedConsumers } from "@/lib/mock-data";
import { Wheat, AlertTriangle, Boxes, Truck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/farm/feed")({
  head: () => ({ meta: [{ title: "Feed Inventory · AgriOS" }, { name: "description", content: "Central feed depletion engine across livestock and poultry." }] }),
  component: FeedPage,
});

function FeedPage() {
  const totalStock = feedInventory.reduce((s, f) => s + f.stockKg, 0);
  const totalDaily = feedInventory.reduce((s, f) => s + f.dailyUseKg, 0);
  const lowStock = feedInventory.filter(f => f.stockKg < f.reorderKg).length;
  const stockValue = feedInventory.reduce((s, f) => s + f.stockKg * f.unitUSD, 0);

  return (
    <AppShell>
      <PageHeader
        title="Central Feed Depletion Engine"
        subtitle="Single source of truth feeding livestock, poultry & nursery"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />Receive Stock</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Stock" value={`${totalStock.toLocaleString()} kg`} icon={Boxes} tone="primary" />
        <StatCard label="Daily Depletion" value={`${totalDaily} kg`} icon={Wheat} tone="success" />
        <StatCard label="Low-Stock SKUs" value={`${lowStock}`} icon={AlertTriangle} tone="destructive" />
        <StatCard label="Inventory Value" value={`$${Math.round(stockValue).toLocaleString()}`} icon={Truck} tone="earth" />
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Feed SKUs</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {feedInventory.map((f) => {
          const daysLeft = Math.round(f.stockKg / f.dailyUseKg);
          const pct = Math.min(100, Math.round((f.stockKg / (f.reorderKg * 2.5)) * 100));
          const low = f.stockKg < f.reorderKg;
          return (
            <div key={f.sku} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs text-muted-foreground">{f.sku} · {f.supplier}</div>
                  <h3 className="font-display text-base font-semibold truncate">{f.name}</h3>
                </div>
                {low ? (
                  <Badge className="bg-destructive text-destructive-foreground">Reorder</Badge>
                ) : (
                  <Badge variant="outline" className="text-success border-success/30">OK</Badge>
                )}
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display text-2xl font-bold">{f.stockKg.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">kg</span></span>
                <span className="text-xs text-muted-foreground">{daysLeft}d left</span>
              </div>
              <Progress value={pct} className={`mt-2 h-2 ${low ? "[&>div]:bg-destructive" : "[&>div]:bg-success"}`} />
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                <div><div>Daily use</div><div className="font-medium text-foreground">{f.dailyUseKg} kg</div></div>
                <div><div>Reorder at</div><div className="font-medium text-foreground">{f.reorderKg} kg</div></div>
                <div><div>Unit</div><div className="font-medium text-foreground">${f.unitUSD.toFixed(2)}/kg</div></div>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="mt-10 mb-3 font-display text-lg font-semibold">Live Consumers</h2>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Module / Group</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Daily Pull</th>
              <th className="px-4 py-3">Source Stock</th>
              <th className="px-4 py-3">Days remaining</th>
            </tr>
          </thead>
          <tbody>
            {feedConsumers.map((c, i) => {
              const sku = feedInventory.find((f) => f.sku === c.sku)!;
              const days = Math.round(sku.stockKg / sku.dailyUseKg);
              return (
                <tr key={i} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{c.module}</td>
                  <td className="px-4 py-3 text-muted-foreground">{sku.name}</td>
                  <td className="px-4 py-3">{c.dailyKg} kg</td>
                  <td className="px-4 py-3">{sku.stockKg.toLocaleString()} kg</td>
                  <td className={`px-4 py-3 font-medium ${days < 8 ? "text-destructive" : "text-success"}`}>{days} d</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
