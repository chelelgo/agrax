import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useAnimalProduction, useAnimals, useActiveOrganization } from "@/lib/domain-hooks";
import { api } from "@/lib/api";
import { dateInputToIso } from "@/lib/utils";
import { toNumber } from "@/lib/api-types";
import type { Animal, AnimalProduction } from "@/lib/api-types";
import { Egg, Plus, Search, Calendar, Award, TrendingUp, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/farm/livestock/production/eggs")({
  head: () => ({ meta: [{ title: "Egg Production" }] }),
  component: EggProductionPage,
});

function EggProductionPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const production = useAnimalProduction();
  const animals = useAnimals();

  const animalList = animals.data ?? [];
  const layerAnimals = animalList.filter((a) => a.sex === "female" && a.species === "poultry");
  const prodList = production.data ?? [];
  const eggRecords = prodList.filter((p) => p.productionType.toLowerCase().includes("egg"));

  const totalRecords = eggRecords.length;
  const totalEggs = eggRecords.reduce((sum, r) => sum + toNumber(r.quantity), 0);
  const avgPerRecord = totalRecords > 0 ? totalEggs / totalRecords : 0;
  const uniqueAnimals = new Set(eggRecords.map((r) => r.animalId)).size;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState({
    animalId: "",
    productionType: "eggs",
    quantity: "",
    unit: "pieces",
    qualityScore: "",
    recordedAt: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const createProduction = useMutation({
    mutationFn: (data: typeof formData) =>
      api.livestock.animals.addProduction(data.animalId, {
        organizationId,
        productionType: data.productionType,
        quantity: parseFloat(data.quantity),
        unit: data.unit,
        qualityScore: data.qualityScore ? parseFloat(data.qualityScore) : undefined,
        recordedAt: dateInputToIso(data.recordedAt),
        metadata: data.notes ? { notes: data.notes } : undefined,
      }),
    onSuccess: () => {
      toast.success("Egg record added successfully");
      queryClient.invalidateQueries({ queryKey: ["livestock", "production"] });
      queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to add egg record"),
  });

  const resetForm = () => {
    setFormData({
      animalId: "",
      productionType: "eggs",
      quantity: "",
      unit: "pieces",
      qualityScore: "",
      recordedAt: new Date().toISOString().slice(0, 10),
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.animalId) {
      toast.error("Please select an animal");
      return;
    }
    if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
      toast.error("Please enter a valid quantity");
      return;
    }
    if (!formData.recordedAt) {
      toast.error("Date is required");
      return;
    }
    createProduction.mutate(formData);
  };

  const openCreate = () => {
    resetForm();
    setSheetOpen(true);
  };

  // Group by animal for summary
  const animalSummary = useMemo(() => {
    const map = new Map<
      string,
      { animal: Animal; total: number; count: number; avgQuality: number }
    >();
    for (const r of eggRecords) {
      const animal = animalList.find((a) => a.id === r.animalId);
      if (!animal) continue;
      const existing = map.get(r.animalId) || { animal, total: 0, count: 0, avgQuality: 0 };
      existing.total += toNumber(r.quantity);
      existing.count += 1;
      if (r.qualityScore !== null) {
        const score = toNumber(r.qualityScore);
        existing.avgQuality = (existing.avgQuality * (existing.count - 1) + score) / existing.count;
      }
      map.set(r.animalId, existing);
    }
    return [...map.values()].sort((a, b) => b.total - a.total);
  }, [eggRecords, animalList]);

  const recentRecords = useMemo((): React.ReactNode[] => {
    const sorted = [...eggRecords]
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
      .slice(0, 50);
    if (sorted.length === 0) {
      return [
        <tr key="empty">
          <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
            No records yet
          </td>
        </tr>,
      ];
    }
    return sorted.map((r) => (
      <tr key={r.id} className="border-t border-border hover:bg-muted/30">
        <td className="px-4 py-3">{r.recordedAt.slice(0, 10)}</td>
        <td className="px-4 py-3 font-medium">{r.animal?.tagNumber ?? "Unknown"}</td>
        <td className="px-4 py-3 font-mono">{toNumber(r.quantity).toLocaleString()}</td>
        <td className="px-4 py-3">{r.unit}</td>
        <td className="px-4 py-3">
          {r.qualityScore !== null ? toNumber(r.qualityScore).toFixed(1) : "—"}
        </td>
        <td className="px-4 py-3 text-muted-foreground">{(r.metadata?.notes as string) ?? "—"}</td>
      </tr>
    ));
  }, [eggRecords]);

  return (
    <AppShell>
      <PageHeader
        title="Egg Production"
        subtitle="Egg collection, grading and lay-rate trends"
        action={
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Record Eggs
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Records" value={`${totalRecords}`} icon={Egg} tone="primary" />
        <StatCard
          label="Total Eggs"
          value={`${totalEggs.toLocaleString()}`}
          icon={Package}
          tone="success"
        />
        <StatCard
          label="Avg / Record"
          value={`${avgPerRecord.toFixed(0)}`}
          icon={TrendingUp}
          tone="honey"
        />
        <StatCard label="Producing Hens" value={`${uniqueAnimals}`} icon={Award} tone="earth" />
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Record Egg Collection</SheetTitle>
            <SheetDescription>Log daily egg collection for a layer flock</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="animalId">Flock / Animal *</Label>
              <Select
                value={formData.animalId}
                onValueChange={(v) => setFormData({ ...formData, animalId: v })}
              >
                <SelectTrigger id="animalId">
                  <SelectValue placeholder="Select a layer flock" />
                </SelectTrigger>
                <SelectContent>
                  {layerAnimals.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.tagNumber} {a.name ? `(${a.name})` : ""} — {a.species}
                    </SelectItem>
                  ))}
                  {layerAnimals.length === 0 && (
                    // Not a SelectItem: Radix throws on an item whose value is "".
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      No female poultry animals found
                    </div>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="e.g., 240"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit">Unit</Label>
                <Select
                  value={formData.unit}
                  onValueChange={(v) => setFormData({ ...formData, unit: v })}
                >
                  <SelectTrigger id="unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pieces">Pieces</SelectItem>
                    <SelectItem value="dozen">Dozen</SelectItem>
                    <SelectItem value="trays">Trays (30 pcs)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qualityScore">Grade / Quality</Label>
                <Input
                  id="qualityScore"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={formData.qualityScore}
                  onChange={(e) => setFormData({ ...formData, qualityScore: e.target.value })}
                  placeholder="Optional (0-100)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recordedAt">Date *</Label>
                <Input
                  id="recordedAt"
                  type="date"
                  value={formData.recordedAt}
                  onChange={(e) => setFormData({ ...formData, recordedAt: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Grade breakdown (large/medium/small), cracked, etc."
              />
            </div>
            <SheetFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSheetOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createProduction.isPending}>
                {createProduction.isPending ? "Saving..." : "Record Eggs"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="mt-6 space-y-6">
        <section>
          <h2 className="font-display text-lg font-semibold mb-3">Production by Flock</h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={production.isLoading}
              error={production.error}
              isEmpty={animalSummary.length === 0}
              emptyMessage="No egg production recorded"
              emptyHint="Record egg collections to see per-flock summaries."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Flock / Animal</th>
                      <th className="px-4 py-3">Species</th>
                      <th className="px-4 py-3">Records</th>
                      <th className="px-4 py-3">Total Eggs</th>
                      <th className="px-4 py-3">Avg / Record</th>
                      <th className="px-4 py-3">Avg Quality</th>
                    </tr>
                  </thead>
                  <tbody>
                    {animalSummary.map((s) => (
                      <tr key={s.animal.id} className="border-t border-border hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">
                          {s.animal.tagNumber} {s.animal.name ? `(${s.animal.name})` : ""}
                        </td>
                        <td className="px-4 py-3 capitalize">{s.animal.species}</td>
                        <td className="px-4 py-3">{s.count}</td>
                        <td className="px-4 py-3 font-mono">{s.total.toLocaleString()}</td>
                        <td className="px-4 py-3 font-mono">{(s.total / s.count).toFixed(0)}</td>
                        <td className="px-4 py-3">
                          {s.avgQuality > 0 ? s.avgQuality.toFixed(1) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold mb-3">Recent Records</h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={production.isLoading}
              error={production.error}
              isEmpty={eggRecords.length === 0}
              emptyMessage="No egg records yet"
              emptyHint="Record egg collections to see history."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Flock / Animal</th>
                      <th className="px-4 py-3">Quantity</th>
                      <th className="px-4 py-3">Unit</th>
                      <th className="px-4 py-3">Quality</th>
                      <th className="px-4 py-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody>{recentRecords}</tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
