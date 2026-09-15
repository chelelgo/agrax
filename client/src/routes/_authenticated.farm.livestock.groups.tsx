import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { AsyncState } from "@/components/async-state";
import {
  useAnimals,
  useActiveOrganization,
  useFarms,
  useLivestockBreeds,
  useLivestockGroups,
} from "@/lib/domain-hooks";
import { api } from "@/lib/api";
import { toNumber } from "@/lib/api-types";
import type { LivestockGroup } from "@/lib/api-types";
import { Users2, Plus, Edit, Trash2 } from "lucide-react";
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
} from "@/components/ui/sheet";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/farm/livestock/groups")({
  head: () => ({ meta: [{ title: "Groups · Livestock" }] }),
  component: GroupsPage,
});

const speciesOptions = ["cattle", "goat", "sheep", "pig", "poultry", "other"] as const;

// Radix Select reserves "" for "nothing selected", so "None" needs its own value.
const NONE = "none";

const emptyForm = {
  id: "",
  name: "",
  species: "cattle" as (typeof speciesOptions)[number],
  breedId: "",
  farmId: "",
  description: "",
};

function GroupsPage() {
  const queryClient = useQueryClient();
  const { organizationId } = useActiveOrganization();
  const groups = useLivestockGroups();
  const animals = useAnimals();
  const farms = useFarms();
  const breeds = useLivestockBreeds();

  const animalList = animals.data ?? [];
  const farmList = farms.data ?? [];

  // Groups come from the groups endpoint, so a new, still-empty group shows up
  // straight away; head count and weight are worked out from the animals in it.
  const groupList = (groups.data ?? []).map((g) => {
    const members = animalList.filter((a) => a.groupId === g.id);
    const weights = members.flatMap((a) =>
      a.currentWeightKg === null ? [] : [toNumber(a.currentWeightKg)],
    );
    return {
      ...g,
      animalCount: members.length,
      avgWeightKg: weights.length ? weights.reduce((s, w) => s + w, 0) / weights.length : 0,
    };
  });
  const groupedAnimals = groupList.reduce((sum, g) => sum + g.animalCount, 0);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<LivestockGroup | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const set = (patch: Partial<typeof emptyForm>) => setFormData((f) => ({ ...f, ...patch }));

  const breedOptions = (breeds.data ?? []).filter((b) => b.species === formData.species);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["livestock", "groups"] });
    queryClient.invalidateQueries({ queryKey: ["livestock", "animals"] });
  };

  const closeSheet = () => {
    setSheetOpen(false);
    setEditingGroup(null);
    setFormData(emptyForm);
  };

  const createGroup = useMutation({
    mutationFn: (data: typeof formData) =>
      api.livestock.groups.create({
        organizationId,
        farmId: data.farmId,
        name: data.name.trim(),
        species: data.species,
        breedId: data.breedId || undefined,
        description: data.description || undefined,
      }),
    onSuccess: () => {
      toast.success("Group created successfully");
      invalidate();
      closeSheet();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to create group"),
  });

  // A group's farm and species are fixed once created; only these can change.
  const updateGroup = useMutation({
    mutationFn: (data: typeof formData) =>
      api.livestock.groups.update(data.id, {
        organizationId,
        name: data.name.trim(),
        breedId: data.breedId || undefined,
        description: data.description || undefined,
      }),
    onSuccess: () => {
      toast.success("Group updated successfully");
      invalidate();
      closeSheet();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to update group"),
  });

  const deleteGroup = useMutation({
    mutationFn: (id: string) => api.livestock.groups.remove(id, { organizationId }),
    onSuccess: () => {
      toast.success("Group deleted");
      invalidate();
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Failed to delete group"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Group name is required");
      return;
    }
    if (editingGroup) {
      updateGroup.mutate(formData);
      return;
    }
    if (!formData.farmId) {
      toast.error("Select the farm this group is on");
      return;
    }
    createGroup.mutate(formData);
  };

  const openCreate = () => {
    setEditingGroup(null);
    setFormData({ ...emptyForm, farmId: farmList.length === 1 ? farmList[0].id : "" });
    setSheetOpen(true);
  };

  const openEdit = (group: LivestockGroup) => {
    setEditingGroup(group);
    setFormData({
      id: group.id,
      name: group.name,
      species: group.species,
      breedId: group.breedId ?? "",
      farmId: group.farmId,
      description: group.description ?? "",
    });
    setSheetOpen(true);
  };

  const saving = createGroup.isPending || updateGroup.isPending;

  return (
    <AppShell>
      <PageHeader
        title="Livestock Groups"
        subtitle="Herd and flock groupings with pasture rotation"
        action={
          <Button size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Group
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Total Groups" value={`${groupList.length}`} icon={Users2} tone="primary" />
        <StatCard
          label="Animals in Groups"
          value={`${groupedAnimals}`}
          icon={Users2}
          tone="success"
        />
        <StatCard
          label="Active Groups"
          value={`${groupList.filter((g) => g.isActive).length}`}
          icon={Users2}
          tone="honey"
        />
        <StatCard
          label="Species"
          value={`${new Set(groupList.map((g) => g.species)).size}`}
          icon={Users2}
          tone="earth"
        />
      </div>

      <Sheet open={sheetOpen} onOpenChange={(open) => (open ? setSheetOpen(true) : closeSheet())}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{editingGroup ? "Edit Group" : "Create New Group"}</SheetTitle>
            <SheetDescription>
              {editingGroup ? "Update group details" : "Register a new livestock group"}
            </SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Group Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="e.g., Herd A, Flock 1"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="farmId">Farm *</Label>
              <Select
                value={formData.farmId}
                onValueChange={(v) => set({ farmId: v })}
                disabled={!!editingGroup}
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
                  Every group belongs to a farm. Create a farm first.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="species">Species *</Label>
              <Select
                value={formData.species}
                onValueChange={(v) => set({ species: v as typeof formData.species, breedId: "" })}
                disabled={!!editingGroup}
              >
                <SelectTrigger id="species">
                  <SelectValue placeholder="Select species" />
                </SelectTrigger>
                <SelectContent>
                  {speciesOptions.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="breedId">Breed</Label>
              <Select
                value={formData.breedId || NONE}
                onValueChange={(v) => set({ breedId: v === NONE ? "" : v })}
              >
                <SelectTrigger id="breedId">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {breedOptions.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => set({ description: e.target.value })}
                placeholder="Optional description"
              />
            </div>
            <SheetFooter>
              <Button type="button" variant="outline" onClick={closeSheet}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingGroup ? "Update" : "Create"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <AsyncState
          isLoading={groups.isLoading}
          error={groups.error}
          isEmpty={groupList.length === 0}
          emptyMessage="No groups created"
          emptyHint="Create a group to organize your livestock."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Species</th>
                  <th className="px-4 py-3">Breed</th>
                  <th className="px-4 py-3">Farm</th>
                  <th className="px-4 py-3">Animals</th>
                  <th className="px-4 py-3">Avg Weight</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {groupList.map((g) => (
                  <tr key={g.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{g.name}</td>
                    <td className="px-4 py-3 capitalize">{g.species}</td>
                    <td className="px-4 py-3 text-muted-foreground">{g.breed?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{g.farm?.name ?? "—"}</td>
                    <td className="px-4 py-3">{g.animalCount}</td>
                    <td className="px-4 py-3">
                      {g.avgWeightKg ? `${g.avgWeightKg.toFixed(1)} kg` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={g.isActive ? "default" : "outline"}>
                        {g.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(g)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => {
                            if (confirm(`Delete group "${g.name}"? This cannot be undone.`)) {
                              deleteGroup.mutate(g.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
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
