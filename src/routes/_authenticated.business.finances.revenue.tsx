import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Banknote, TrendingUp, Wallet, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/business/finances/revenue")({
  head: () => ({
    meta: [
      { title: "Revenue · Agrax" },
      { name: "description", content: "Income entries across every farm module." },
    ],
  }),
  component: RevenuePage,
});

type RevEntry = {
  id: string;
  date: string;
  source: string;
  module: "Dairy" | "Crops" | "Poultry" | "Apiary" | "Orchard" | "Marketplace";
  amount: number;
  buyer: string;
  status: "Received" | "Pending";
};

const seed: RevEntry[] = [
  { id: "REV-2026-0231", date: "2026-07-06", source: "Milk delivery — Brookside Route 4", module: "Dairy", amount: 1240, buyer: "Brookside Dairy", status: "Received" },
  { id: "REV-2026-0230", date: "2026-07-05", source: "Egg crates x 48", module: "Poultry", amount: 386, buyer: "Nakuru Retail Chain", status: "Received" },
  { id: "REV-2026-0229", date: "2026-07-04", source: "Beans BCH-2026-0142", module: "Crops", amount: 3720, buyer: "Twiga Foods", status: "Pending" },
  { id: "REV-2026-0228", date: "2026-07-02", source: "Hass avocado container 20ft", module: "Orchard", amount: 14200, buyer: "Kakuzi Export", status: "Received" },
  { id: "REV-2026-0227", date: "2026-06-29", source: "Wildflower honey 340kg", module: "Apiary", amount: 2380, buyer: "Marketplace order", status: "Received" },
  { id: "REV-2026-0226", date: "2026-06-27", source: "Marketplace listing fee refund", module: "Marketplace", amount: 22, buyer: "Agrax Marketplace", status: "Received" },
];

const moduleOptions = ["Dairy", "Crops", "Poultry", "Apiary", "Orchard", "Marketplace"] as const;

function RevenuePage() {
  const [entries, setEntries] = useState<RevEntry[]>(seed);
  const [module, setModule] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    source: "",
    module: "Dairy" as (typeof moduleOptions)[number],
    amount: "",
    buyer: "",
    status: "Received" as "Received" | "Pending",
  });

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (module !== "all" && e.module !== module) return false;
      if (status !== "all" && e.status !== status) return false;
      if (q && !`${e.source} ${e.buyer} ${e.id}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [entries, module, status, q]);

  const totals = useMemo(() => {
    const received = filtered.filter((e) => e.status === "Received").reduce((s, e) => s + e.amount, 0);
    const pending = filtered.filter((e) => e.status === "Pending").reduce((s, e) => s + e.amount, 0);
    return { received, pending, total: received + pending, count: filtered.length };
  }, [filtered]);

  function submit() {
    const amt = Number(form.amount);
    if (!form.source.trim() || !form.buyer.trim() || !amt || amt <= 0) {
      toast.error("Please fill source, buyer and a positive amount.");
      return;
    }
    const id = `REV-${new Date().getFullYear()}-${String(entries.length + 232).padStart(4, "0")}`;
    setEntries((cur) => [{ id, ...form, amount: amt }, ...cur]);
    toast.success("Revenue entry recorded", { description: `${id} · $${amt.toLocaleString()}` });
    setForm({ ...form, source: "", amount: "", buyer: "" });
    setOpen(false);
  }

  return (
    <AppShell>
      <PageHeader
        title="Revenue"
        subtitle="Income entries pulled from every farm module."
        action={
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="mr-1.5 h-4 w-4" /> Log revenue
              </Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-md">
              <SheetHeader>
                <SheetTitle>Log revenue entry</SheetTitle>
                <SheetDescription>Record income from any module. Entries flow into P&amp;L and Agri-Finance scoring.</SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input id="date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="mod">Module</Label>
                    <Select value={form.module} onValueChange={(v) => setForm({ ...form, module: v as (typeof moduleOptions)[number] })}>
                      <SelectTrigger id="mod"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {moduleOptions.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="src">Source</Label>
                  <Input id="src" placeholder="e.g. Milk delivery — Route 4" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="buy">Buyer / customer</Label>
                  <Input id="buy" placeholder="e.g. Brookside Dairy" value={form.buyer} onChange={(e) => setForm({ ...form, buyer: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="amt">Amount ($)</Label>
                    <Input id="amt" type="number" min={0} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="stat">Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as "Received" | "Pending" })}>
                      <SelectTrigger id="stat"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Received">Received</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <SheetFooter className="mt-6">
                <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90" onClick={submit}>
                  Save entry
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total revenue" value={`$${totals.total.toLocaleString()}`} icon={TrendingUp} tone="success" />
        <StatCard label="Received" value={`$${totals.received.toLocaleString()}`} icon={Banknote} tone="primary" />
        <StatCard label="Pending" value={`$${totals.pending.toLocaleString()}`} icon={Wallet} tone="honey" />
        <StatCard label="Entries" value={String(totals.count)} icon={TrendingUp} tone="earth" />
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3">
        <Input
          placeholder="Search source, buyer or ID…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-9 max-w-xs"
        />
        <Select value={module} onValueChange={setModule}>
          <SelectTrigger className="h-9 w-[150px]"><SelectValue placeholder="Module" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All modules</SelectItem>
            {moduleOptions.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="h-9 w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="Received">Received</SelectItem>
            <SelectItem value="Pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Module</TableHead>
              <TableHead>Buyer</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  No revenue entries match your filters.
                </TableCell>
              </TableRow>
            ) : filtered.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="font-mono text-xs">{e.id}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{e.date}</TableCell>
                <TableCell className="text-sm">{e.source}</TableCell>
                <TableCell><Badge variant="outline">{e.module}</Badge></TableCell>
                <TableCell className="text-sm text-muted-foreground">{e.buyer}</TableCell>
                <TableCell className="text-right font-mono-tight text-sm">${e.amount.toLocaleString()}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={e.status === "Received"
                      ? "bg-success/15 text-success border-success/30"
                      : "bg-honey/15 text-honey-foreground border-honey/30"}
                  >
                    {e.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
