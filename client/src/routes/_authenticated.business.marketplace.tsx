import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useActiveOrganization, useHarvests, useMarketplaceListings } from "@/lib/domain-hooks";
import { api } from "@/lib/api";
import { toNumber } from "@/lib/api-types";
import type { Harvest, MarketplaceListing } from "@/lib/api-types";
import { Store, Eye, MessageSquare, DollarSign } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/business/marketplace")({
  head: () => ({ meta: [{ title: "B2B Marketplace · AgriOS" }, { name: "description", content: "List harvested batches for wholesale buyers." }] }),
  component: MarketplacePage,
});

function batchName(harvest: Harvest): string {
  return harvest.cropCycle?.variety?.name ?? harvest.field?.name ?? "Harvest batch";
}

function MarketplacePage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const harvests = useHarvests();
  const listings = useMarketplaceListings();

  const harvestList = harvests.data ?? [];
  const listingList = listings.data ?? [];

  // One listing per harvest is what the toggle manages.
  const listingByHarvest = new Map<string, MarketplaceListing>();
  for (const l of listingList) {
    if (l.harvestId) listingByHarvest.set(l.harvestId, l);
  }

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["marketplace", "listings"] });
  };

  const createListing = useMutation({
    mutationFn: (harvest: Harvest) =>
      api.marketplace.listings.create({
        organizationId,
        harvestId: harvest.id,
        title: `${batchName(harvest)} — ${toNumber(harvest.quantity)}${harvest.unit}`,
        category: "crops",
        quantity: toNumber(harvest.quantity),
        unit: harvest.unit,
        // Seed the ask from what the batch actually earned, where known.
        askPricePerUnit:
          toNumber(harvest.revenue) > 0 && toNumber(harvest.quantity) > 0
            ? toNumber(harvest.revenue) / toNumber(harvest.quantity)
            : 0,
        status: "live",
      }),
    onSuccess: () => {
      toast.success("Listed on marketplace");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Could not list batch"),
  });

  const setStatus = useMutation({
    mutationFn: ({ listing, status }: { listing: MarketplaceListing; status: "live" | "withdrawn" }) =>
      api.marketplace.listings.update(listing.id, { organizationId, status }),
    onSuccess: (_data, vars) => {
      toast.success(vars.status === "live" ? "Listed on marketplace" : "Removed from marketplace");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Could not update listing"),
  });

  const toggle = (harvest: Harvest) => {
    const existing = listingByHarvest.get(harvest.id);
    if (!existing) {
      createListing.mutate(harvest);
      return;
    }
    setStatus.mutate({
      listing: existing,
      status: existing.status === "live" ? "withdrawn" : "live",
    });
  };

  const live = listingList.filter((l) => l.status === "live");
  const totalViews = listingList.reduce((s, l) => s + l.viewCount, 0);
  const avgAsk =
    live.length > 0
      ? live.reduce((s, l) => s + toNumber(l.askPricePerUnit), 0) / live.length
      : 0;

  const busy = createListing.isPending || setStatus.isPending;

  return (
    <AppShell>
      <PageHeader title="B2B Marketplace" subtitle="Make your batches visible to verified wholesale buyers" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Live Listings" value={`${live.length}`} icon={Store} tone="primary" />
        <StatCard label="Total Views" value={`${totalViews}`} icon={Eye} tone="honey" />
        <StatCard label="All Listings" value={`${listingList.length}`} icon={MessageSquare} tone="success" />
        <StatCard label="Avg Ask / unit" value={avgAsk ? `$${avgAsk.toFixed(2)}` : "—"} icon={DollarSign} tone="earth" />
      </div>

      <h2 className="mt-8 mb-3 font-display text-lg font-semibold">Your Harvest Batches</h2>
      <AsyncState
        isLoading={harvests.isLoading || listings.isLoading}
        error={harvests.error ?? listings.error}
        isEmpty={harvestList.length === 0}
        emptyMessage="No harvest batches"
        emptyHint="Record a harvest to make it listable."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {harvestList.map((b) => {
            const listing = listingByHarvest.get(b.id);
            const isLive = listing?.status === "live";
            return (
              <div key={b.id} className="rounded-2xl border border-border bg-card p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{b.field?.name ?? "Field"}</div>
                    <h3 className="font-display text-lg font-semibold truncate">{batchName(b)}</h3>
                    <div className="text-sm text-muted-foreground">
                      {toNumber(b.quantity).toLocaleString()} {b.unit} · {b.harvestedAt.slice(0, 10)}
                    </div>
                  </div>
                  {isLive && <Badge className="shrink-0 bg-success text-success-foreground hover:bg-success">Live</Badge>}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-muted/40 p-3">
                  <div className="text-sm">
                    <div className="font-medium">List on Marketplace</div>
                    <div className="text-xs text-muted-foreground">
                      {listing ? `Status: ${listing.status}` : "Visible to verified buyers"}
                    </div>
                  </div>
                  <Switch checked={!!isLive} disabled={busy} onCheckedChange={() => toggle(b)} />
                </div>
              </div>
            );
          })}
        </div>
      </AsyncState>

      <h2 className="mt-10 mb-3 font-display text-lg font-semibold">Active Listings</h2>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <AsyncState
          isLoading={listings.isLoading}
          error={listings.error}
          isEmpty={listingList.length === 0}
          emptyMessage="Nothing listed yet"
          emptyHint="Toggle a batch above to publish it."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Asking / unit</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {listingList.map((l) => (
                  <tr key={l.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{l.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{l.category ?? "—"}</td>
                    <td className="px-4 py-3">{toNumber(l.quantity).toLocaleString()} {l.unit}</td>
                    <td className="px-4 py-3">${toNumber(l.askPricePerUnit).toFixed(2)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{l.viewCount}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={
                          l.status === "live"
                            ? "bg-success/15 text-success border-success/30"
                            : l.status === "sold"
                              ? "bg-primary/10 text-primary border-primary/30"
                              : "bg-muted text-muted-foreground border-border"
                        }
                      >
                        {l.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline">View</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AsyncState>
      </div>
    </AppShell>
  );
}
