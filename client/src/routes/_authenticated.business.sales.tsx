import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { salesOrders } from "@/lib/mock-data";
import { Truck, DollarSign, FileText, PackageCheck, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/business/sales")({
  head: () => ({ meta: [{ title: "Sales & Dispatch · AgriOS" }, { name: "description", content: "Unified order, invoice & dispatch hub for all farm products." }] }),
  component: SalesPage,
});

const statusTone: Record<string, string> = {
  Dispatched: "bg-success/15 text-success",
  "In Transit": "bg-primary/10 text-primary",
  Ready: "bg-honey/20 text-honey-foreground",
  Invoiced: "bg-earth/15 text-earth",
  Pending: "bg-warning/20 text-warning-foreground",
};

function SalesPage() {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string>("All");

  const filtered = useMemo(() =>
    salesOrders.filter(o =>
      (filter === "All" || o.status === filter) &&
      (o.buyer.toLowerCase().includes(q.toLowerCase()) || o.product.toLowerCase().includes(q.toLowerCase()))
    ), [q, filter]);

  const totalValue = salesOrders.reduce((s, o) => s + o.valueUSD, 0);
  const unpaid = salesOrders.filter(o => !o.paid).reduce((s, o) => s + o.valueUSD, 0);
  const dispatched = salesOrders.filter(o => o.status === "Dispatched").length;

  return (
    <AppShell>
      <PageHeader
        title="Global Sales & Order Dispatch"
        subtitle="Milk · Meat · Wool · Crops · Seedlings · Fruit · Honey · Eggs"
        action={<Button size="sm" className="gap-1.5"><Plus className="h-4 w-4" />New Order</Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Open Orders" value={`${salesOrders.length}`} icon={FileText} tone="primary" />
        <StatCard label="Pipeline Value" value={`$${totalValue.toLocaleString()}`} icon={DollarSign} tone="success" delta={7.4} />
        <StatCard label="Dispatched" value={`${dispatched}`} icon={PackageCheck} tone="honey" />
        <StatCard label="Outstanding A/R" value={`$${unpaid.toLocaleString()}`} icon={Truck} tone="destructive" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search buyer or product…" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Dispatched", "In Transit", "Ready", "Invoiced", "Pending"].map(s => (
            <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${filter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70"}`}>{s}</button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs">{o.id}</td>
                  <td className="px-4 py-3 font-medium">{o.buyer}</td>
                  <td className="px-4 py-3">{o.product}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.qty}</td>
                  <td className="px-4 py-3 font-medium">${o.valueUSD.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusTone[o.status]}`}>{o.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {o.paid ? <Badge className="bg-success text-success-foreground">Paid</Badge> : <Badge variant="outline" className="border-destructive/40 text-destructive">Due</Badge>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{o.date}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">No orders match those filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
