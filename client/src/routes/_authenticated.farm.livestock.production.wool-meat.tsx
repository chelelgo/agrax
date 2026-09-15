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
import { Scissors, Plus, Search, Calendar, Award, TrendingUp, Weight } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/farm/livestock/production/wool-meat")({
  head: () => ({ meta: [{ title: "Wool & Meat" }] }),
  component: WoolMeatProductionPage,
});

const productionTypeOptions = [
  { value: "wool", label: "Wool / Fiber", icon: Scissors },
  { value: "meat", label: "Meat / Carcass", icon: Weight },
  { value: "skin", label: "Skin / Hide", icon: Scissors },
] as const;

function WoolMeatProductionPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const production = useAnimalProduction();
  const animals = useAnimals();

  const animalList = animals.data ?? [];
  const woolAnimals = animalList.filter((a) =>
    ["sheep", "goat", "alpaca", "llama"].includes(a.species),
  );
  const meatAnimals = animalList.filter((a) =>
    ["cattle", "sheep", "goat", "pig"].includes(a.species),
  );
  const prodList = production.data ?? [];

  const woolRecords = prodList.filter(
    (p) =>
      p.productionType.toLowerCase().includes("wool") ||
      p.productionType.toLowerCase().includes("fiber"),
  );
  const meatRecords = prodList.filter(
    (p) =>
      p.productionType.toLowerCase().includes("meat") ||
      p.productionType.toLowerCase().includes("carcass"),
  );
  const skinRecords = prodList.filter(
    (p) =>
      p.productionType.toLowerCase().includes("skin") ||
      p.productionType.toLowerCase().includes("hide"),
  );

  const totalRecords = woolRecords.length + meatRecords.length + skinRecords.length;
  const totalWool = woolRecords.reduce((sum, r) => sum + toNumber(r.quantity), 0);
  const totalMeat = meatRecords.reduce((sum, r) => sum + toNumber(r.quantity), 0);
  const uniqueAnimals = new Set(
    [...woolRecords, ...meatRecords, ...skinRecords].map((r) => r.animalId),
  ).size;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState({
    animalId: "",
    productionType: "wool",
    quantity: "",
    unit: "kg",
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
      toast.success("Production record added successfully");
      queryClient.invalidateQueries({ queryKey: ["livestock", "production"] });
      queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to add production record"),
  });

  const resetForm = () => {
    setFormData({
      animalId: "",
      productionType: "wool",
      quantity: "",
      unit: "kg",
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

  // Get eligible animals based on production type
  const getEligibleAnimals = (type: string) => {
    if (type === "wool") return woolAnimals;
    if (type === "meat") return meatAnimals;
    return animalList;
  };

  // Group by animal for summary
  const animalSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        animal: Animal;
        wool: number;
        meat: number;
        skin: number;
        woolCount: number;
        meatCount: number;
        skinCount: number;
      }
    >();
    for (const r of [...woolRecords, ...meatRecords, ...skinRecords]) {
      const animal = animalList.find((a) => a.id === r.animalId);
      if (!animal) continue;
      const existing = map.get(r.animalId) || {
        animal,
        wool: 0,
        meat: 0,
        skin: 0,
        woolCount: 0,
        meatCount: 0,
        skinCount: 0,
      };
      const qty = toNumber(r.quantity);
      if (
        r.productionType.toLowerCase().includes("wool") ||
        r.productionType.toLowerCase().includes("fiber")
      ) {
        existing.wool += qty;
        existing.woolCount += 1;
      } else if (
        r.productionType.toLowerCase().includes("meat") ||
        r.productionType.toLowerCase().includes("carcass")
      ) {
        existing.meat += qty;
        existing.meatCount += 1;
      } else if (
        r.productionType.toLowerCase().includes("skin") ||
        r.productionType.toLowerCase().includes("hide")
      ) {
        existing.skin += qty;
        existing.skinCount += 1;
      }
      map.set(r.animalId, existing);
    }
    return [...map.values()].sort((a, b) => b.wool + b.meat + b.skin - (a.wool + a.meat + a.skin));
  }, [woolRecords, meatRecords, skinRecords, animalList]);

  const recentRecords = useMemo((): React.ReactNode[] => {
    const filtered = [...prodList]
      .filter(
        (r) =>
          r.productionType.toLowerCase().includes("wool") ||
          r.productionType.toLowerCase().includes("fiber") ||
          r.productionType.toLowerCase().includes("meat") ||
          r.productionType.toLowerCase().includes("carcass") ||
          r.productionType.toLowerCase().includes("skin") ||
          r.productionType.toLowerCase().includes("hide"),
      )
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
      .slice(0, 50);
    if (filtered.length === 0) {
      return [
        <tr key="empty">
          <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
            No records yet
          </td>
        </tr>,
      ];
    }
    return filtered.map((r) => (
      <tr key={r.id} className="border-t border-border hover:bg-muted/30">
        <td className="px-4 py-3">{r.recordedAt.slice(0, 10)}</td>
        <td className="px-4 py-3 font-medium">{r.animal?.tagNumber ?? "Unknown"}</td>
        <td className="px-4 py-3 capitalize">{r.productionType}</td>
        <td className="px-4 py-3 font-mono">{toNumber(r.quantity).toLocaleString()}</td>
        <td className="px-4 py-3">{r.unit}</td>
        <td className="px-4 py-3">
          {r.qualityScore !== null ? toNumber(r.qualityScore).toFixed(1) : "—"}
        </td>
        <td className="px-4 py-3 text-muted-foreground">{(r.metadata?.notes as string) ?? "—"}</td>
      </tr>
    ));
  }, [prodList]);

  return (
    <AppShell>
      <PageHeader
        title="Wool & Meat Production"
        subtitle="Shearing schedules, carcass weights and grading"
        action={
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Record Production
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Records" value={`${totalRecords}`} icon={Scissors} tone="primary" />
        <StatCard
          label="Total Wool"
          value={`${totalWool.toLocaleString()} kg`}
          icon={Scissors}
          tone="success"
        />
        <StatCard
          label="Total Meat"
          value={`${totalMeat.toLocaleString()} kg`}
          icon={Weight}
          tone="honey"
        />
        <StatCard label="Animals Processed" value={`${uniqueAnimals}`} icon={Award} tone="earth" />
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Record Production</SheetTitle>
            <SheetDescription>
              Log wool shearing, meat carcass, or skin/hide production
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="productionType">Production Type *</Label>
              <Select
                value={formData.productionType}
                onValueChange={(v) => setFormData({ ...formData, productionType: v })}
              >
                <SelectTrigger id="productionType">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {productionTypeOptions.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="animalId">Animal *</Label>
              <Select
                value={formData.animalId}
                onValueChange={(v) => setFormData({ ...formData, animalId: v })}
              >
                <SelectTrigger id="animalId">
                  <SelectValue placeholder="Select an animal" />
                </SelectTrigger>
                <SelectContent>
                  {getEligibleAnimals(formData.productionType).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.tagNumber} {a.name ? `(${a.name})` : ""} — {a.species}{" "}
                      {a.breed?.name ? `(${a.breed.name})` : ""}
                    </SelectItem>
                  ))}
                  {getEligibleAnimals(formData.productionType).length === 0 && (
                    // Not a SelectItem: Radix throws on an item whose value is "".
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      No eligible animals for this type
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
                  step="0.1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="e.g., 4.5"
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
                    <SelectItem value="kg">Kilograms (kg)</SelectItem>
                    <SelectItem value="g">Grams (g)</SelectItem>
                    <SelectItem value="lb">Pounds (lb)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="qualityScore">Quality / Grade</Label>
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
                placeholder="Grade, fat score, fiber micron, etc."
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
                {createProduction.isPending ? "Saving..." : "Record Production"}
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
              emptyMessage="No production recorded"
              emptyHint="Record wool, meat, or skin production to see summaries."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Animal</th>
                      <th className="px-4 py-3">Species</th>
                      <th className="px-4 py-3">Breed</th>
                      <th className="px-4 py-3">Wool (kg)</th>
                      <th className="px-4 py-3">Wool Records</th>
                      <th className="px-4 py-3">Meat (kg)</th>
                      <th className="px-4 py-3">Meat Records</th>
                      <th className="px-4 py-3">Skin/Hide</th>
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
                        <td className="px-4 py-3">
                          {s.wool > 0 ? `${s.wool.toLocaleString()} kg` : "—"}
                        </td>
                        <td className="px-4 py-3">{s.woolCount}</td>
                        <td className="px-4 py-3">
                          {s.meat > 0 ? `${s.meat.toLocaleString()} kg` : "—"}
                        </td>
                        <td className="px-4 py-3">{s.meatCount}</td>
                        <td className="px-4 py-3">
                          {s.skin > 0 ? `${s.skin.toLocaleString()} kg` : "—"}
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
              isEmpty={prodList.length === 0}
              emptyMessage="No production records yet"
              emptyHint="Record production to see history."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Animal</th>
                      <th className="px-4 py-3">Type</th>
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
