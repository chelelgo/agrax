import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { harvestBatches, marketplaceListings } from "@/lib/mock-data";
import { Store, Eye, MessageSquare, DollarSign } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/business/marketplace")({
  head: () => ({ meta: [{ title: "B2B Marketplace · AgriOS" }, { name: "description", content: "List harvested batches for wholesale buyers." }] }),
  component: MarketplacePage,
});

function MarketplacePage() {
  const [listed, setListed] = useState<Record<string, boolean>>(
    Object.fromEntries(harvestBatches.map(b => [b.id, b.listed]))
  );

  const toggle = (id: string) => {
    setListed(prev => {
      const next = { ...prev, [id]: !prev[id] };
      toast.success(next[id] ? "Listed on marketplace" : "Removed from marketplace");
      return next;
    });
  };

  const liveCount = Object.values(listed).filter(Boolean).length;
  const totalOffers = marketplaceListings.reduce((s, l) => s + l.offers, 0);

  return (
    <AppShell>
      <PageHeader title="B2B Marketplace" subtitle="Make your batches visible to verified wholesale buyers" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Live Listings" value={`${liveCount}`} icon={Store} tone="primary" />
        <StatCard label="Total Views" value="110" icon={Eye} tone="honey" />
        <StatCard label="Active Offers" value={`${totalOffers}`} icon={MessageSquare} tone="success" delta={22.0} />
        <StatCard label="Avg Bid (kg)" value="$3.85" icon={DollarSign} tone="earth" />
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Your Harvest Batches</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {harvestBatches.map((b) => (
          <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">{b.id}</div>
                <h3 className="font-display text-lg font-semibold truncate">{b.crop}</h3>
                <div className="text-sm text-muted-foreground">{b.weightKg.toLocaleString()} kg</div>
              </div>
              {listed[b.id] && <Badge className="shrink-0 bg-success text-success-foreground hover:bg-success">Live</Badge>}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-muted/40 p-3">
              <div className="text-sm">
                <div className="font-medium">List on Marketplace</div>
                <div className="text-xs text-muted-foreground">Visible to verified buyers</div>
              </div>
              <Switch checked={!!listed[b.id]} onCheckedChange={() => toggle(b.id)} />
            </div>
          </div>
        ))}
      </div>

      <h2 className="mt-10 mb-3 font-display text-lg font-semibold">Active Listings</h2>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3">Produce</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Asking / kg</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3">Offers</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {marketplaceListings.map((l) => (
                <tr key={l.batch} className="border-t border-border">
                  <td className="px-4 py-3 font-mono text-xs">{l.batch}</td>
                  <td className="px-4 py-3 font-medium">{l.crop}</td>
                  <td className="px-4 py-3">{l.qtyKg.toLocaleString()} kg</td>
                  <td className="px-4 py-3">${l.askKgUSD.toFixed(2)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{l.views}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="bg-honey/15 text-honey-foreground border-honey/30">{l.offers} offers</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline">View</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
