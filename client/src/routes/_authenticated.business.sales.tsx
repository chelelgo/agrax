import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useHarvestSales } from "@/lib/domain-hooks";
import { toNumber } from "@/lib/api-types";
import type { HarvestSale } from "@/lib/api-types";
import { Truck, DollarSign, FileText, PackageCheck, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/business/sales")({
  head: () => ({ meta: [{ title: "Sales & Dispatch · AgriOS" }, { name: "description", content: "Unified order, invoice & dispatch hub for all farm products." }] }),
  component: SalesPage,
});

/** What was sold, resolved through the harvest that produced it. */
function productOf(sale: HarvestSale): string {
  return sale.harvest?.cropCycle?.variety?.name ?? "Harvest sale";
}

function SalesPage() {
  const [q, setQ] = useState("");
  const [terms, setTerms] = useState("All");

  const sales = useHarvestSales();
  const saleList = sales.data ?? [];

  // Payment terms are free text, so the filter offers whatever is actually used.
  const termOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of saleList) if (s.paymentTerms) set.add(s.paymentTerms);
    return ["All", ...[...set].sort()];
  }, [saleList]);

  const filtered = useMemo(
    () =>
      saleList.filter((o) => {
        const matchesTerms = terms === "All" || o.paymentTerms === terms;
        const needle = q.toLowerCase();
        const matchesQuery =
          !needle ||
          o.buyer.toLowerCase().includes(needle) ||
          productOf(o).toLowerCase().includes(needle);
        return matchesTerms && matchesQuery;
      }),
    [saleList, q, terms],
  );

  const totalValue = saleList.reduce((s, o) => s + toNumber(o.totalAmount), 0);
  const totalQuantity = saleList.reduce((s, o) => s + toNumber(o.quantity), 0);
  const buyers = new Set(saleList.map((o) => o.buyer)).size;

  return (
    <AppShell>
      <PageHeader
        title="Global Sales & Order Dispatch"
        subtitle="Sales recorded against harvested produce"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Order</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Sales Recorded" value={`${saleList.length}`} icon={FileText} tone="primary" />
        <StatCard label="Total Value" value={`$${Math.round(totalValue).toLocaleString()}`} icon={DollarSign} tone="success" />
        <StatCard label="Volume Sold" value={`${Math.round(totalQuantity).toLocaleString()}`} icon={PackageCheck} tone="honey" />
        <StatCard label="Distinct Buyers" value={`${buyers}`} icon={Truck} tone="earth" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search buyer or product…" className="pl-9" />
        </div>
        {termOptions.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {termOptions.map((s) => (
              <button
                key={s}
                onClick={() => setTerms(s)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${terms === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <AsyncState
          isLoading={sales.isLoading}
          error={sales.error}
          isEmpty={saleList.length === 0}
          emptyMessage="No sales recorded"
          emptyHint="Record a harvest sale to track buyers, volume and revenue."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Unit price</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Terms</th>
                  <th className="px-4 py-3">Sold</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{o.contractReference ?? o.id.slice(0, 8)}</td>
                    <td className="px-4 py-3 font-medium">{o.buyer}</td>
                    <td className="px-4 py-3">{productOf(o)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {toNumber(o.quantity).toLocaleString()} {o.unit}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      ${toNumber(o.pricePerUnit).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      ${Math.round(toNumber(o.totalAmount)).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {o.paymentTerms ? (
                        <Badge variant="outline">{o.paymentTerms}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{o.soldAt.slice(0, 10)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">No sales match those filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </AsyncState>
      </div>
    </AppShell>
  );
}
