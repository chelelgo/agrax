import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import { useAnimalHealthLogs, useAnimals, useActiveOrganization } from "@/lib/domain-hooks";
import { api } from "@/lib/api";
import { dateInputToIso } from "@/lib/utils";
import type { Animal, AnimalHealthLog } from "@/lib/api-types";
import { Syringe, Plus, Search, Calendar, Pill, AlertTriangle, Package } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/farm/livestock/medication")({
  head: () => ({ meta: [{ title: "Medication · Livestock" }] }),
  component: MedicationPage,
});

function MedicationPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const animals = useAnimals();
  const healthLogs = useAnimalHealthLogs();

  const animalList = animals.data ?? [];
  const logList = healthLogs.data ?? [];

  // Filter medication-related logs
  const medicationLogs = logList.filter((l) => l.medications && l.medications.length > 0);

  const activeTreatments = medicationLogs.filter(
    (l) => l.followUpAt && new Date(l.followUpAt) >= new Date(),
  ).length;

  const totalMedEvents = medicationLogs.length;
  const uniqueMeds = new Set(
    medicationLogs.flatMap((l) => l.medications?.map((m) => m.name.toLowerCase()) || []),
  ).size;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState({
    animalId: "",
    logType: "treatment",
    diagnosis: "",
    treatment: "",
    medications: "",
    dose: "",
    duration: "",
    veterinarian: "",
    cost: "",
    loggedAt: new Date().toISOString().slice(0, 10),
    followUpAt: "",
    withdrawalDays: "",
    notes: "",
  });

  const createLog = useMutation({
    mutationFn: (data: typeof formData) =>
      api.livestock.animals.addHealthLog(data.animalId, {
        organizationId,
        logType: data.logType,
        diagnosis: data.diagnosis || undefined,
        treatment: data.treatment || undefined,
        medications: [
          {
            name: data.medications.trim(),
            dosage: data.dose || undefined,
            durationDays: Number(data.duration) > 0 ? Math.round(Number(data.duration)) : undefined,
          },
        ],
        veterinarian: data.veterinarian || undefined,
        cost: data.cost ? parseFloat(data.cost) : 0,
        loggedAt: dateInputToIso(data.loggedAt),
        // An explicit end date wins; otherwise derive it from the withdrawal period.
        followUpAt: data.followUpAt
          ? dateInputToIso(data.followUpAt)
          : Number(data.withdrawalDays) > 0
            ? dateInputToIso(data.loggedAt, Math.round(Number(data.withdrawalDays)))
            : undefined,
        notes: data.notes || undefined,
      }),
    onSuccess: () => {
      toast.success("Medication record added successfully");
      queryClient.invalidateQueries({ queryKey: ["livestock", "health-logs"] });
      queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
      setSheetOpen(false);
      resetForm();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Failed to add medication record"),
  });

  const resetForm = () => {
    setFormData({
      animalId: "",
      logType: "treatment",
      diagnosis: "",
      treatment: "",
      medications: "",
      dose: "",
      duration: "",
      veterinarian: "",
      cost: "",
      loggedAt: new Date().toISOString().slice(0, 10),
      followUpAt: "",
      withdrawalDays: "",
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.animalId) {
      toast.error("Please select an animal");
      return;
    }
    if (!formData.medications.trim()) {
      toast.error("Medication name is required");
      return;
    }
    if (!formData.loggedAt) {
      toast.error("Date is required");
      return;
    }
    createLog.mutate(formData);
  };

  const openCreate = () => {
    resetForm();
    setSheetOpen(true);
  };

  // Calculate withdrawal status
  const getWithdrawalStatus = (log: AnimalHealthLog) => {
    if (!log.followUpAt) return { status: "unknown", label: "No withdrawal date" };
    const followUp = new Date(log.followUpAt);
    const now = new Date();
    if (followUp < now) return { status: "cleared", label: "Withdrawal cleared" };
    const daysLeft = Math.ceil((followUp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { status: "active", label: `${daysLeft} days remaining` };
  };

  return (
    <AppShell>
      <PageHeader
        title="Medication Records"
        subtitle="Prescriptions, withdrawal periods and inventory of veterinary drugs"
        action={
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Record Medication
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Treatments"
          value={`${totalMedEvents}`}
          icon={Syringe}
          tone="primary"
        />
        <StatCard label="Unique Medications" value={`${uniqueMeds}`} icon={Pill} tone="success" />
        <StatCard
          label="Active Withdrawals"
          value={`${activeTreatments}`}
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Animals Treated"
          value={`${new Set(medicationLogs.map((l) => l.animalId)).size}`}
          icon={Package}
          tone="honey"
        />
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Record Medication</SheetTitle>
            <SheetDescription>
              Log a veterinary drug administration with withdrawal tracking
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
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
                  {animalList.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.tagNumber} {a.name ? `(${a.name})` : ""} — {a.species}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="medications">Medication Name *</Label>
                <Input
                  id="medications"
                  value={formData.medications}
                  onChange={(e) => setFormData({ ...formData, medications: e.target.value })}
                  placeholder="e.g., Oxytetracycline, Flunixin"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dose">Dose</Label>
                <Input
                  id="dose"
                  value={formData.dose}
                  onChange={(e) => setFormData({ ...formData, dose: e.target.value })}
                  placeholder="e.g., 10 ml, 500 mg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duration (days)</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  placeholder="e.g., 3"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="withdrawalDays">Withdrawal Period (days)</Label>
                <Input
                  id="withdrawalDays"
                  type="number"
                  value={formData.withdrawalDays}
                  onChange={(e) => setFormData({ ...formData, withdrawalDays: e.target.value })}
                  placeholder="e.g., 7"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="loggedAt">Date Administered *</Label>
                <Input
                  id="loggedAt"
                  type="date"
                  value={formData.loggedAt}
                  onChange={(e) => setFormData({ ...formData, loggedAt: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="followUpAt">Withdrawal End Date</Label>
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
              <Label htmlFor="diagnosis">Condition Treated</Label>
              <Input
                id="diagnosis"
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                placeholder="e.g., Mastitis, Respiratory infection"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="treatment">Treatment Protocol</Label>
              <Textarea
                id="treatment"
                value={formData.treatment}
                onChange={(e) => setFormData({ ...formData, treatment: e.target.value })}
                placeholder="Route, frequency, instructions"
                rows={2}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="veterinarian">Prescribing Vet</Label>
                <Input
                  id="veterinarian"
                  value={formData.veterinarian}
                  onChange={(e) => setFormData({ ...formData, veterinarian: e.target.value })}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Batch number, supplier, adverse reactions, etc."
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
                {createLog.isPending ? "Saving..." : "Record Medication"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="mt-6 rounded-2xl border border-border bg-card p-5">
        <AsyncState
          isLoading={healthLogs.isLoading}
          error={healthLogs.error}
          isEmpty={medicationLogs.length === 0}
          emptyMessage="No medication records"
          emptyHint="Record drug administrations to track withdrawal periods."
        >
          <ul className="divide-y divide-border">
            {medicationLogs.map((l) => {
              const withdrawal = getWithdrawalStatus(l);
              const withdrawalBadge =
                withdrawal.status === "cleared"
                  ? "bg-success/15 text-success border-success/30"
                  : withdrawal.status === "active"
                    ? "bg-warning/15 text-warning-foreground border-warning/30"
                    : "bg-muted text-muted-foreground border-border";

              return (
                <li key={l.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-3">
                  <Badge className="bg-primary/10 text-primary border-primary/30">
                    <Syringe className="h-3 w-3 mr-1" />
                    Medication
                  </Badge>
                  <div className="min-w-0">
                    <div className="font-medium">{l.animal?.tagNumber ?? "Unknown Animal"}</div>
                    <div className="text-sm text-muted-foreground flex items-center gap-2 flex-wrap">
                      {l.medications?.map((m, i) => (
                        <span key={i} className="font-medium">
                          {m.name}
                          {m.dosage && ` ${m.dosage}`}
                          {m.durationDays ? ` x ${m.durationDays} days` : null}
                        </span>
                      ))}
                    </div>
                    {l.diagnosis && (
                      <div className="text-sm text-muted-foreground">Condition: {l.diagnosis}</div>
                    )}
                    <div className="text-xs flex items-center gap-1">
                      <Badge variant="outline" className={withdrawalBadge}>
                        {withdrawal.label}
                      </Badge>
                      {l.veterinarian && <span>Rx: {l.veterinarian}</span>}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{l.loggedAt.slice(0, 10)}</span>
                </li>
              );
            })}
          </ul>
        </AsyncState>
      </div>
    </AppShell>
  );
}
