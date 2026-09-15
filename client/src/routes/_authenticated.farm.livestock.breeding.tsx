import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useAnimals, useAnimalHealthLogs, useActiveOrganization } from "@/lib/domain-hooks";
import { api } from "@/lib/api";
import { dateInputToIso } from "@/lib/utils";
import type { Animal, AnimalHealthLog } from "@/lib/api-types";
import { GitBranch, Plus, Search, Calendar, Heart, Baby, ScanSearch, Syringe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/farm/livestock/breeding")({
  head: () => ({ meta: [{ title: "Breeding · Livestock" }] }),
  component: BreedingPage,
});

const breedingTypeOptions = ["natural", "ai", "et", "other"] as const;

const outcomeOptions = ["pregnant", "open", "aborted", "pending"] as const;

function BreedingPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const animals = useAnimals();
  const healthLogs = useAnimalHealthLogs();

  const animalList = animals.data ?? [];
  const logList = healthLogs.data ?? [];

  // Filter breeding-related logs
  const breedingLogs = logList.filter(
    (l) =>
      l.logType.toLowerCase().includes("insemin") ||
      l.logType.toLowerCase().includes("breed") ||
      l.logType.toLowerCase().includes("ai") ||
      l.logType.toLowerCase().includes("et") ||
      l.logType.toLowerCase().includes("natural") ||
      l.logType.toLowerCase().includes("mating"),
  );

  const females = animalList.filter((a) => a.sex === "female" && a.status === "active");
  const totalBreedingEvents = breedingLogs.length;
  const pregnantCount = breedingLogs.filter(
    (l) =>
      l.diagnosis?.toLowerCase().includes("pregnant") ||
      l.notes?.toLowerCase().includes("pregnant"),
  ).length;
  const aiCount = breedingLogs.filter(
    (l) => l.logType.toLowerCase().includes("ai") || l.logType.toLowerCase().includes("insemin"),
  ).length;
  const naturalCount = breedingLogs.filter(
    (l) =>
      l.logType.toLowerCase().includes("natural") || l.logType.toLowerCase().includes("mating"),
  ).length;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<AnimalHealthLog | null>(null);
  const [formData, setFormData] = useState({
    animalId: "",
    logType: "ai" as (typeof breedingTypeOptions)[number],
    diagnosis: "",
    treatment: "",
    medications: "",
    veterinarian: "",
    cost: "",
    loggedAt: new Date().toISOString().slice(0, 10),
    followUpAt: "",
    notes: "",
  });

  const createLog = useMutation({
    mutationFn: (data: typeof formData) =>
      api.livestock.animals.addHealthLog(data.animalId, {
        organizationId,
        logType: data.logType,
        diagnosis: data.diagnosis || undefined,
        treatment: data.treatment || undefined,
        medications: data.medications.trim() ? [{ name: data.medications.trim() }] : undefined,
        veterinarian: data.veterinarian || undefined,
        cost: data.cost ? parseFloat(data.cost) : 0,
        loggedAt: dateInputToIso(data.loggedAt),
        followUpAt: data.followUpAt ? dateInputToIso(data.followUpAt) : undefined,
        notes: data.notes || undefined,
      }),
    onSuccess: () => {
      toast.success("Breeding record added successfully");
      queryClient.invalidateQueries({ queryKey: ["livestock", "health-logs"] });
      queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to add breeding record"),
  });

  const resetForm = () => {
    setFormData({
      animalId: "",
      logType: "ai",
      diagnosis: "",
      treatment: "",
      medications: "",
      veterinarian: "",
      cost: "",
      loggedAt: new Date().toISOString().slice(0, 10),
      followUpAt: "",
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.animalId) {
      toast.error("Please select a female animal");
      return;
    }
    if (!formData.loggedAt) {
      toast.error("Date is required");
      return;
    }
    createLog.mutate(formData);
  };

  const openCreate = () => {
    setEditingLog(null);
    resetForm();
    setSheetOpen(true);
  };

  const logTone = (t: string) => {
    const v = t.toLowerCase();
    if (v.includes("ai") || v.includes("insemin"))
      return "bg-primary/10 text-primary border-primary/30";
    if (v.includes("natural") || v.includes("mating"))
      return "bg-success/15 text-success border-success/30";
    if (v.includes("et")) return "bg-honey/15 text-honey-foreground border-honey/30";
    return "bg-muted text-muted-foreground border-border";
  };

  return (
    <AppShell>
      <PageHeader
        title="Breeding Records"
        subtitle="Heat detection, insemination logs and pedigree tracking"
        action={
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Record Breeding
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Breeding Events"
          value={`${totalBreedingEvents}`}
          icon={GitBranch}
          tone="primary"
        />
        <StatCard label="AI / Insemination" value={`${aiCount}`} icon={Syringe} tone="honey" />
        <StatCard label="Natural Service" value={`${naturalCount}`} icon={Heart} tone="success" />
        <StatCard label="Confirmed Pregnant" value={`${pregnantCount}`} icon={Baby} tone="earth" />
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Record Breeding Event</SheetTitle>
            <SheetDescription>
              Log insemination, natural service, or embryo transfer
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="animalId">Female Animal *</Label>
              <Select
                value={formData.animalId}
                onValueChange={(v) => setFormData({ ...formData, animalId: v })}
              >
                <SelectTrigger id="animalId">
                  <SelectValue placeholder="Select a female animal" />
                </SelectTrigger>
                <SelectContent>
                  {females.map((a) => (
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
                <Label htmlFor="logType">Breeding Type *</Label>
                <Select
                  value={formData.logType}
                  onValueChange={(v) => setFormData({ ...formData, logType: v as any })}
                >
                  <SelectTrigger id="logType">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ai">Artificial Insemination (AI)</SelectItem>
                    <SelectItem value="natural">Natural Service</SelectItem>
                    <SelectItem value="et">Embryo Transfer (ET)</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="loggedAt">Date *</Label>
                <Input
                  id="loggedAt"
                  type="date"
                  value={formData.loggedAt}
                  onChange={(e) => setFormData({ ...formData, loggedAt: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="followUpAt">Pregnancy Check Date</Label>
                <Input
                  id="followUpAt"
                  type="date"
                  value={formData.followUpAt}
                  onChange={(e) => setFormData({ ...formData, followUpAt: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cost">Cost</Label>
                <Input
                  id="cost"
                  type="number"
                  step="0.01"
                  value={formData.cost}
                  onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="diagnosis">Sire / Semen Details</Label>
              <Input
                id="diagnosis"
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                placeholder="e.g., Bull ID, Semen batch, AI technician"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="treatment">Procedure Notes</Label>
              <Textarea
                id="treatment"
                value={formData.treatment}
                onChange={(e) => setFormData({ ...formData, treatment: e.target.value })}
                placeholder="Details of the breeding procedure"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="medications">Hormones / Medications Used</Label>
              <Input
                id="medications"
                value={formData.medications}
                onChange={(e) => setFormData({ ...formData, medications: e.target.value })}
                placeholder="e.g., PGF2α, GnRH, CIDR"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="veterinarian">Technician / Vet</Label>
                <Input
                  id="veterinarian"
                  value={formData.veterinarian}
                  onChange={(e) => setFormData({ ...formData, veterinarian: e.target.value })}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Heat signs, pregnancy diagnosis method, etc."
                rows={2}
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
              <Button type="submit" disabled={createLog.isPending}>
                {createLog.isPending ? "Saving..." : "Record Breeding"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="mt-6 rounded-2xl border border-border bg-card p-5">
        <AsyncState
          isLoading={healthLogs.isLoading}
          error={healthLogs.error}
          isEmpty={breedingLogs.length === 0}
          emptyMessage="No breeding records"
          emptyHint="Record insemination, natural service, or embryo transfer events."
        >
          <ul className="divide-y divide-border">
            {breedingLogs.map((l) => (
              <li key={l.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-3">
                <Badge className={logTone(l.logType)}>{l.logType}</Badge>
                <div className="min-w-0">
                  <div className="font-medium">{l.animal?.tagNumber ?? "Unknown Animal"}</div>
                  <div className="text-sm text-muted-foreground flex items-center gap-2">
                    {l.diagnosis && <span>Sire: {l.diagnosis}</span>}
                    {l.treatment && <span>Procedure: {l.treatment}</span>}
                  </div>
                  {l.medications && (
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <ScanSearch className="h-3 w-3" />
                      Meds:{" "}
                      {Array.isArray(l.medications)
                        ? l.medications.map((m) => m.name).join(", ")
                        : l.medications}
                    </div>
                  )}
                  {l.followUpAt && (
                    <div className="text-xs text-warning-foreground flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Pregnancy check: {l.followUpAt.slice(0, 10)}
                    </div>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{l.loggedAt.slice(0, 10)}</span>
              </li>
            ))}
          </ul>
        </AsyncState>
      </div>
    </AppShell>
  );
}
