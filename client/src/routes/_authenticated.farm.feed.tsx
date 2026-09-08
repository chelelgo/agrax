import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  useInventoryItems,
  useInventoryStocks,
  useInventoryTransactions,
} from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import { Wheat, AlertTriangle, Boxes, Truck, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/farm/feed")({
  head: () => ({ meta: [{ title: "Feed Inventory · AgriOS" }, { name: "description", content: "Central feed depletion engine across livestock and poultry." }] }),
  component: FeedPage,
});

/** Movements that take stock out of the store. */
const OUTBOUND = ["issue", "consumption", "adjustment_out", "waste", "sale", "transfer_out"];

const DEPLETION_WINDOW_DAYS = 30;

function FeedPage() {
  const items = useInventoryItems({ category: "feed" });
  const stocks = useInventoryStocks();
  const transactions = useInventoryTransactions();

  const feedItems = (items.data ?? []).filter((i) => i.category === "feed");
  const feedItemIds = new Set(feedItems.map((i) => i.id));

  // Stock on hand per feed item, summed across farms/locations.
  const onHand = new Map<string, number>();
  for (const stock of stocks.data ?? []) {
    if (!feedItemIds.has(stock.itemId)) continue;
    onHand.set(stock.itemId, (onHand.get(stock.itemId) ?? 0) + toNumber(stock.quantityOnHand));
  }

  // Average daily depletion, derived from actual outbound movements.
  const since = Date.now() - DEPLETION_WINDOW_DAYS * 86_400_000;
  const consumed = new Map<string, number>();
  const feedMovements = (transactions.data ?? [])
    .filter((t) => feedItemIds.has(t.itemId))
    .sort((a, b) => b.transactedAt.localeCompare(a.transactedAt));

  for (const tx of feedMovements) {
    if (!OUTBOUND.includes(tx.transactionType.toLowerCase())) continue;
    if (new Date(tx.transactedAt).getTime() < since) continue;
    consumed.set(tx.itemId, (consumed.get(tx.itemId) ?? 0) + toNumber(tx.quantity));
  }
  const dailyUse = (itemId: string) => (consumed.get(itemId) ?? 0) / DEPLETION_WINDOW_DAYS;

  const totalStock = [...onHand.values()].reduce((a, b) => a + b, 0);
  const totalDaily = feedItems.reduce((sum, i) => sum + dailyUse(i.id), 0);
  const lowStock = feedItems.filter(
    (i) => (onHand.get(i.id) ?? 0) < toNumber(i.reorderLevel),
  ).length;
  const stockValue = feedItems.reduce(
    (sum, i) => sum + (onHand.get(i.id) ?? 0) * toNumber(i.unitCost),
    0,
  );

  const loading = items.isLoading || stocks.isLoading;

  return (
    <AppShell>
      <PageHeader
        title="Central Feed Depletion Engine"
        subtitle={`Stock and consumption from inventory · depletion averaged over ${DEPLETION_WINDOW_DAYS} days`}
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />Receive Stock</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Stock" value={`${Math.round(totalStock).toLocaleString()} kg`} icon={Boxes} tone="primary" />
        <StatCard label="Daily Depletion" value={`${totalDaily.toFixed(1)} kg`} icon={Wheat} tone="success" />
        <StatCard label="Low-Stock SKUs" value={`${lowStock}`} icon={AlertTriangle} tone="destructive" />
        <StatCard label="Inventory Value" value={`$${Math.round(stockValue).toLocaleString()}`} icon={Truck} tone="earth" />
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Feed SKUs</h2>
      <AsyncState
        isLoading={loading}
        error={items.error ?? stocks.error}
        isEmpty={feedItems.length === 0}
        emptyMessage="No feed items in inventory"
        emptyHint="Create an inventory item with the “feed” category to track it here."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {feedItems.map((f) => {
            const stock = onHand.get(f.id) ?? 0;
            const perDay = dailyUse(f.id);
            const reorder = toNumber(f.reorderLevel);
            const daysLeft = perDay > 0 ? Math.round(stock / perDay) : null;
            const pct = reorder > 0 ? Math.min(100, Math.round((stock / (reorder * 2.5)) * 100)) : 100;
            const low = stock < reorder;
            return (
              <div key={f.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{f.sku}</div>
                    <h3 className="font-display text-base font-semibold truncate">{f.name}</h3>
                  </div>
                  {low ? (
                    <Badge className="bg-destructive text-destructive-foreground">Reorder</Badge>
                  ) : (
                    <Badge variant="outline" className="text-success border-success/30">OK</Badge>
                  )}
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="font-display text-2xl font-bold">
                    {Math.round(stock).toLocaleString()}{" "}
                    <span className="text-sm font-normal text-muted-foreground">{f.unit}</span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {daysLeft !== null ? `${daysLeft}d left` : "no usage yet"}
                  </span>
                </div>
                <Progress value={pct} className={`mt-2 h-2 ${low ? "[&>div]:bg-destructive" : "[&>div]:bg-success"}`} />
                <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div><div>Daily use</div><div className="font-medium text-foreground">{perDay.toFixed(1)} {f.unit}</div></div>
                  <div><div>Reorder at</div><div className="font-medium text-foreground">{reorder} {f.unit}</div></div>
                  <div><div>Unit</div><div className="font-medium text-foreground">${toNumber(f.unitCost).toFixed(2)}/{f.unit}</div></div>
                </div>
              </div>
            );
          })}
        </div>
      </AsyncState>

      <h2 className="mt-10 mb-3 font-display text-lg font-semibold">Recent Feed Movements</h2>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <AsyncState
          isLoading={transactions.isLoading}
          error={transactions.error}
          isEmpty={feedMovements.length === 0}
          emptyMessage="No feed movements recorded"
          emptyHint="Issues and receipts against feed items will appear here."
        >
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Movement</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Cost</th>
                <th className="px-4 py-3">Note</th>
              </tr>
            </thead>
            <tbody>
              {feedMovements.slice(0, 25).map((t) => {
                const outbound = OUTBOUND.includes(t.transactionType.toLowerCase());
                return (
                  <tr key={t.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground">{t.transactedAt.slice(0, 10)}</td>
                    <td className="px-4 py-3 font-medium">{t.item?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={outbound ? "text-destructive border-destructive/30" : "text-success border-success/30"}>
                        {t.transactionType}
                      </Badge>
                    </td>
                    <td className={`px-4 py-3 font-medium ${outbound ? "text-destructive" : "text-success"}`}>
                      {outbound ? "−" : "+"}{toNumber(t.quantity).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">${toNumber(t.totalCost).toFixed(2)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.notes ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </AsyncState>
      </div>
    </AppShell>
  );
}
