import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  useAnimalHealthLogs,
  useAnimalProduction,
  useAnimals,
  useFarms,
  useLivestockBreeds,
  useLivestockGroups,
  useLivestockSummary,
  useActiveOrganization,
} from "@/lib/domain-hooks";
import { api } from "@/lib/api";
import { toNumber } from "@/lib/api-types";
import type { Animal } from "@/lib/api-types";
import { Beef, HeartPulse, Syringe, Scale, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
} from "@/components/ui/sheet";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/farm/livestock/animals")({
  head: () => ({
    meta: [
      { title: "Livestock · AgriOS" },
      { name: "description", content: "Individual animal tracking, health logs, and production." },
    ],
  }),
  component: LivestockPage,
});

const statusTone = (s: Animal["status"]) =>
  s === "active"
    ? "bg-success/15 text-success"
    : s === "quarantine"
      ? "bg-warning/15 text-warning-foreground"
      : s === "sold"
        ? "bg-primary/10 text-primary"
        : "bg-destructive/10 text-destructive";

const logTone = (t: string) => {
  const v = t.toLowerCase();
  if (v.includes("vaccin")) return "bg-success/15 text-success";
  if (v.includes("insemination") || v === "ai") return "bg-primary/10 text-primary";
  if (v.includes("quarantine")) return "bg-warning/20 text-warning-foreground";
  return "bg-destructive/10 text-destructive";
};

/** Whole years from a date of birth, or an age in days if that is all we have. */
function ageLabel(animal: Animal): string {
  if (animal.dateOfBirth) {
    const days = (Date.now() - new Date(animal.dateOfBirth).getTime()) / 86_400_000;
    if (days >= 365) return `${Math.floor(days / 365)}y`;
    return `${Math.floor(days / 30)}mo`;
  }
  if (animal.ageDays !== null) {
    return animal.ageDays >= 365 ? `${Math.floor(animal.ageDays / 365)}y` : `${animal.ageDays}d`;
  }
  return "—";
}

const speciesOptions = ["cattle", "goat", "sheep", "pig", "poultry", "other"] as const;
const sexOptions = ["male", "female"] as const;
const statusOptions = ["active", "quarantine", "sold", "deceased", "culled"] as const;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const animalLabel = (a: Animal) =>
  a.name && a.name !== a.tagNumber ? `${a.tagNumber} (${a.name})` : a.tagNumber;

const emptyForm = {
  tagNumber: "",
  rfidTag: "",
  name: "",
  species: "cattle" as (typeof speciesOptions)[number],
  breedId: "",
  sex: "female" as (typeof sexOptions)[number],
  dateOfBirth: "",
  ageDays: "",
  currentWeightKg: "",
  status: "active" as (typeof statusOptions)[number],
  farmId: "",
  groupId: "",
  motherId: "",
  fatherId: "",
};

// Radix Select reserves "" for "nothing selected", so "None" needs its own value.
const NONE = "none";

/** A select for an optional reference, with a "None" option that clears it. */
function OptionalSelect({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? "" : v)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>None</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function LivestockPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const animals = useAnimals();
  const healthLogs = useAnimalHealthLogs();
  const production = useAnimalProduction();
  const summary = useLivestockSummary();
  const farms = useFarms();
  const breeds = useLivestockBreeds();
  const groups = useLivestockGroups();

  const animalList = animals.data ?? [];
  const logList = healthLogs.data ?? [];
  const productionList = production.data ?? [];
  const farmList = farms.data ?? [];

  const totalAnimals = summary.data?.totals.totalAnimals ?? animalList.length;
  const inTreatment = animalList.filter((a) => a.status === "quarantine").length;

  // A follow-up date inside the next 30 days is a due appointment.
  const horizon = Date.now() + 30 * 86_400_000;
  const dueSoon = logList.filter(
    (l) => l.followUpAt && new Date(l.followUpAt).getTime() <= horizon,
  ).length;

  // Total recorded output, grouped by production type.
  const byType = new Map<string, { type: string; unit: string; total: number; count: number }>();
  for (const p of productionList) {
    const entry = byType.get(p.productionType) ?? {
      type: p.productionType,
      unit: p.unit ?? "",
      total: 0,
      count: 0,
    };
    entry.total += toNumber(p.quantity);
    entry.count += 1;
    byType.set(p.productionType, entry);
  }
  const productionTotals = [...byType.values()].sort((a, b) => b.total - a.total);
  const headlineProduction = productionTotals[0];

  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const set = (patch: Partial<typeof emptyForm>) => setFormData((f) => ({ ...f, ...patch }));

  // Pickers only offer choices that make sense for the species (and farm) chosen.
  const breedOptions = (breeds.data ?? [])
    .filter((b) => b.species === formData.species)
    .map((b) => ({ value: b.id, label: b.name }));
  const groupOptions = (groups.data ?? [])
    .filter((g) => g.species === formData.species && g.farmId === formData.farmId)
    .map((g) => ({ value: g.id, label: g.name }));
  const parentOptions = (sex: Animal["sex"]) =>
    animalList
      .filter((a) => a.species === formData.species && a.sex === sex)
      .map((a) => ({ value: a.id, label: animalLabel(a) }));

  const openSheet = () => {
    // Most farms have exactly one farm on record; don't make them pick it.
    if (!formData.farmId && farmList.length === 1) set({ farmId: farmList[0].id });
    setSheetOpen(true);
  };

  const createAnimal = useMutation({
    mutationFn: (data: typeof formData) =>
      api.livestock.animals.create({
        organizationId,
        farmId: data.farmId,
        tagNumber: data.tagNumber.trim(),
        // The name is required by the server; an unnamed animal goes by its tag.
        name: data.name.trim() || data.tagNumber.trim(),
        rfidTag: data.rfidTag.trim() || undefined,
        species: data.species,
        sex: data.sex,
        status: data.status,
        breedId: data.breedId || undefined,
        groupId: data.groupId || undefined,
        motherId: data.motherId || undefined,
        fatherId: data.fatherId || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        ageDays: !data.dateOfBirth && data.ageDays ? parseInt(data.ageDays, 10) : undefined,
        currentWeightKg: data.currentWeightKg ? parseFloat(data.currentWeightKg) : undefined,
      }),
    onSuccess: () => {
      toast.success("Animal added successfully");
      queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
      queryClient.invalidateQueries({ queryKey: ["livestock", "groups"] });
      queryClient.invalidateQueries({ queryKey: ["reports", "livestock-summary"] });
      setSheetOpen(false);
      setFormData(emptyForm);
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to add animal"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tagNumber.trim()) {
      toast.error("Tag number is required");
      return;
    }
    if (!formData.farmId) {
      toast.error("Select the farm this animal is on");
      return;
    }
    createAnimal.mutate(formData);
  };

  return (
    <AppShell>
      <PageHeader
        title="Livestock Registry"
        subtitle="Individual tracking for cattle, goats, sheep — RFID enabled"
        action={
          <Button size="sm" className="gap-1.5" onClick={openSheet}>
            <Plus className="h-4 w-4" />
            Add Animal
          </Button>
        }
      />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Add New Animal</SheetTitle>
            <SheetDescription>Register a new animal in the livestock registry</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tagNumber">Tag Number *</Label>
                <Input
                  id="tagNumber"
                  value={formData.tagNumber}
                  onChange={(e) => set({ tagNumber: e.target.value })}
                  placeholder="e.g., COW-001"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="farmId">Farm *</Label>
                <Select
                  value={formData.farmId}
                  onValueChange={(v) => set({ farmId: v, groupId: "" })}
                >
                  <SelectTrigger id="farmId">
                    <SelectValue placeholder={farmList.length ? "Select farm" : "No farms yet"} />
                  </SelectTrigger>
                  <SelectContent>
                    {farmList.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!farms.isLoading && farmList.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Every animal belongs to a farm. Create a farm first.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => set({ name: e.target.value })}
                  placeholder="Defaults to the tag number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rfidTag">RFID Tag</Label>
                <Input
                  id="rfidTag"
                  value={formData.rfidTag}
                  onChange={(e) => set({ rfidTag: e.target.value })}
                  placeholder="Optional RFID identifier"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="species">Species *</Label>
                <Select
                  value={formData.species}
                  // Breed, group and parents are all species-specific.
                  onValueChange={(v) =>
                    set({
                      species: v as typeof formData.species,
                      breedId: "",
                      groupId: "",
                      motherId: "",
                      fatherId: "",
                    })
                  }
                >
                  <SelectTrigger id="species">
                    <SelectValue placeholder="Select species" />
                  </SelectTrigger>
                  <SelectContent>
                    {speciesOptions.map((s) => (
                      <SelectItem key={s} value={s}>
                        {capitalize(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sex">Sex *</Label>
                <Select
                  value={formData.sex}
                  onValueChange={(v) => set({ sex: v as typeof formData.sex })}
                >
                  <SelectTrigger id="sex">
                    <SelectValue placeholder="Select sex" />
                  </SelectTrigger>
                  <SelectContent>
                    {sexOptions.map((s) => (
                      <SelectItem key={s} value={s}>
                        {capitalize(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="breedId">Breed</Label>
                <OptionalSelect
                  id="breedId"
                  value={formData.breedId}
                  onChange={(v) => set({ breedId: v })}
                  options={breedOptions}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="groupId">Group</Label>
                <OptionalSelect
                  id="groupId"
                  value={formData.groupId}
                  onChange={(v) => set({ groupId: v })}
                  options={groupOptions}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => set({ dateOfBirth: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ageDays">Age (Days)</Label>
                <Input
                  id="ageDays"
                  type="number"
                  min="0"
                  value={formData.ageDays}
                  onChange={(e) => set({ ageDays: e.target.value })}
                  placeholder="If DOB unknown"
                  disabled={!!formData.dateOfBirth}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currentWeightKg">Current Weight (kg)</Label>
                <Input
                  id="currentWeightKg"
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.currentWeightKg}
                  onChange={(e) => set({ currentWeightKg: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status *</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v) => set({ status: v as typeof formData.status })}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((s) => (
                      <SelectItem key={s} value={s}>
                        {capitalize(s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="motherId">Mother</Label>
                <OptionalSelect
                  id="motherId"
                  value={formData.motherId}
                  onChange={(v) => set({ motherId: v })}
                  options={parentOptions("female")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fatherId">Father</Label>
                <OptionalSelect
                  id="fatherId"
                  value={formData.fatherId}
                  onChange={(v) => set({ fatherId: v })}
                  options={parentOptions("male")}
                />
              </div>
            </div>
            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createAnimal.isPending}>
                {createAnimal.isPending ? "Adding..." : "Add Animal"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Animals" value={`${totalAnimals}`} icon={Beef} tone="primary" />
        <StatCard
          label="In Quarantine"
          value={`${inTreatment}`}
          icon={HeartPulse}
          tone="destructive"
        />
        <StatCard label="Follow-ups (30d)" value={`${dueSoon}`} icon={Syringe} tone="warning" />
        <StatCard
          label={headlineProduction ? `Total ${headlineProduction.type}` : "Production"}
          value={
            headlineProduction
              ? `${Math.round(headlineProduction.total).toLocaleString()} ${headlineProduction.unit}`
              : "—"
          }
          icon={Scale}
          tone="success"
          hint="All recorded output"
        />
      </div>

      <Tabs defaultValue="registry" className="mt-6">
        <TabsList>
          <TabsTrigger value="registry">Registry</TabsTrigger>
          <TabsTrigger value="health">Health Logs</TabsTrigger>
          <TabsTrigger value="production">Production</TabsTrigger>
        </TabsList>

        <TabsContent value="registry" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={animals.isLoading}
              error={animals.error}
              isEmpty={animalList.length === 0}
              emptyMessage="No animals registered"
              emptyHint="Add an animal to start tracking it individually."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Tag</th>
                      <th className="px-4 py-3">RFID</th>
                      <th className="px-4 py-3">Species</th>
                      <th className="px-4 py-3">Breed</th>
                      <th className="px-4 py-3">Sex</th>
                      <th className="px-4 py-3">Age</th>
                      <th className="px-4 py-3">Weight</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {animalList.map((a) => (
                      <tr key={a.id} className="border-t border-border hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">{a.tagNumber}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {a.rfidTag ?? "—"}
                        </td>
                        <td className="px-4 py-3 capitalize">{a.species}</td>
                        <td className="px-4 py-3 text-muted-foreground">{a.breed?.name ?? "—"}</td>
                        <td className="px-4 py-3 capitalize">{a.sex}</td>
                        <td className="px-4 py-3">{ageLabel(a)}</td>
                        <td className="px-4 py-3">
                          {a.currentWeightKg !== null
                            ? `${toNumber(a.currentWeightKg).toFixed(0)} kg`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusTone(a.status)}`}
                          >
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="health" className="mt-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <AsyncState
              isLoading={healthLogs.isLoading}
              error={healthLogs.error}
              isEmpty={logList.length === 0}
              emptyMessage="No health events logged"
              emptyHint="Vaccinations, treatments and check-ups will appear here."
            >
              <ul className="divide-y divide-border">
                {logList.map((l) => (
                  <li key={l.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-3">
                    <span
                      className={`mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${logTone(l.logType)}`}
                    >
                      {l.logType}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium">{l.animal?.tagNumber ?? "Animal"}</div>
                      <div className="text-sm text-muted-foreground">
                        {l.diagnosis || l.treatment || l.notes || "—"}
                      </div>
                      {l.followUpAt && (
                        <div className="text-xs text-warning-foreground">
                          Follow-up {l.followUpAt.slice(0, 10)}
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{l.loggedAt.slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            </AsyncState>
          </div>
        </TabsContent>

        <TabsContent value="production" className="mt-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <AsyncState
              isLoading={production.isLoading}
              error={production.error}
              isEmpty={productionTotals.length === 0}
              emptyMessage="No production recorded"
              emptyHint="Log milk, eggs or other output against an animal."
            >
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Records</th>
                    <th className="px-4 py-3">Average per record</th>
                    <th className="px-4 py-3">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {productionTotals.map((p) => {
                    const max = productionTotals[0].total || 1;
                    const share = Math.round((p.total / max) * 100);
                    return (
                      <tr key={p.type} className="border-t border-border">
                        <td className="px-4 py-3 font-medium capitalize">{p.type}</td>
                        <td className="px-4 py-3">
                          {p.total.toLocaleString()} {p.unit}
                        </td>
                        <td className="px-4 py-3">{p.count}</td>
                        <td className="px-4 py-3 font-mono">{(p.total / p.count).toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-32 overflow-hidden rounded-full bg-muted">
                              <div className="h-full bg-success" style={{ width: `${share}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground">{share}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </AsyncState>
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
