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
import { Milk, Plus, Search, Calendar, Droplets, Award, TrendingUp } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/farm/livestock/production/dairy")({
  head: () => ({ meta: [{ title: "Dairy Production" }] }),
  component: DairyProductionPage,
});

function DairyProductionPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const production = useAnimalProduction();
  const animals = useAnimals();

  const animalList = animals.data ?? [];
  const dairyAnimals = animalList.filter(
    (a) => a.sex === "female" && ["cattle", "goat", "sheep"].includes(a.species),
  );
  const prodList = production.data ?? [];
  const dairyRecords = prodList.filter(
    (p) =>
      p.productionType.toLowerCase().includes("milk") ||
      p.productionType.toLowerCase().includes("dairy"),
  );

  const totalRecords = dairyRecords.length;
  const totalVolume = dairyRecords.reduce((sum, r) => sum + toNumber(r.quantity), 0);
  const avgPerRecord = totalRecords > 0 ? totalVolume / totalRecords : 0;
  const uniqueAnimals = new Set(dairyRecords.map((r) => r.animalId)).size;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState({
    animalId: "",
    productionType: "milk",
    quantity: "",
    unit: "liters",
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
      toast.success("Milk record added successfully");
      queryClient.invalidateQueries({ queryKey: ["livestock", "production"] });
      queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to add milk record"),
  });

  const resetForm = () => {
    setFormData({
      animalId: "",
      productionType: "milk",
      quantity: "",
      unit: "liters",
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
    for (const r of dairyRecords) {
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
  }, [dairyRecords, animalList]);

  const recentRecords = useMemo((): React.ReactNode[] => {
    const sorted = [...dairyRecords]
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
  }, [dairyRecords]);

  return (
    <AppShell>
      <PageHeader
        title="Dairy Production"
        subtitle="Daily milk yields per cow, quality tests and bulk tank levels"
        action={
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Record Milk
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Records" value={`${totalRecords}`} icon={Milk} tone="primary" />
        <StatCard
          label="Total Volume"
          value={`${totalVolume.toLocaleString()} L`}
          icon={Droplets}
          tone="success"
        />
        <StatCard
          label="Avg / Record"
          value={`${avgPerRecord.toFixed(1)} L`}
          icon={TrendingUp}
          tone="honey"
        />
        <StatCard label="Producing Animals" value={`${uniqueAnimals}`} icon={Award} tone="earth" />
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Record Milk Production</SheetTitle>
            <SheetDescription>Log daily milk yield for a dairy animal</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="animalId">Animal *</Label>
              <Select
                value={formData.animalId}
                onValueChange={(v) => setFormData({ ...formData, animalId: v })}
              >
                <SelectTrigger id="animalId">
                  <SelectValue placeholder="Select a dairy animal" />
                </SelectTrigger>
                <SelectContent>
                  {dairyAnimals.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.tagNumber} {a.name ? `(${a.name})` : ""} — {a.species}{" "}
                      {a.breed?.name ? `(${a.breed.name})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity (L) *</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="e.g., 25.5"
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
                    <SelectItem value="liters">Liters (L)</SelectItem>
                    <SelectItem value="kg">Kilograms (kg)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qualityScore">Quality Score</Label>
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
                placeholder="Session (AM/PM), fat %, protein %, etc."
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
                {createProduction.isPending ? "Saving..." : "Record Milk"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="mt-6 space-y-6">
        <section>
          <h2 className="font-display text-lg font-semibold mb-3">Production by Animal</h2>
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={production.isLoading}
              error={production.error}
              isEmpty={animalSummary.length === 0}
              emptyMessage="No dairy production recorded"
              emptyHint="Record milk yields to see per-animal summaries."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Animal</th>
                      <th className="px-4 py-3">Species</th>
                      <th className="px-4 py-3">Breed</th>
                      <th className="px-4 py-3">Records</th>
                      <th className="px-4 py-3">Total Volume</th>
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
                        <td className="px-4 py-3 text-muted-foreground">
                          {s.animal.breed?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3">{s.count}</td>
                        <td className="px-4 py-3 font-mono">{s.total.toLocaleString()} L</td>
                        <td className="px-4 py-3 font-mono">{(s.total / s.count).toFixed(1)} L</td>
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
              isEmpty={dairyRecords.length === 0}
              emptyMessage="No dairy records yet"
              emptyHint="Record milk production to see history."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Animal</th>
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
