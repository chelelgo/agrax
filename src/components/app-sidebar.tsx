import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Beef,
  Sprout,
  Egg,
  Hexagon,
  Store,
  Wallet,
  Leaf,
  TreePine,
  Wheat,
  Truck,
} from "lucide-react";
import { useRole } from "@/lib/role-context";
import { roles } from "@/lib/mock-data";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/livestock", label: "Livestock", icon: Beef },
  { to: "/crops", label: "Crops & Acres", icon: Sprout },
  { to: "/orchards", label: "Orchards & Nursery", icon: TreePine },
  { to: "/poultry", label: "Poultry Lifecycle", icon: Egg },
  { to: "/apiculture", label: "Apiary Ecosystem", icon: Hexagon },
  { to: "/feed", label: "Feed Inventory", icon: Wheat },
  { to: "/sales", label: "Sales & Dispatch", icon: Truck },
  { to: "/finance", label: "Agri-Finance", icon: Wallet },
  { to: "/marketplace", label: "Marketplace", icon: Store },
];

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { role, setRole } = useRole();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-6">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
          <Leaf className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="font-display text-lg font-bold leading-tight">AgriOS</div>
          <div className="truncate text-xs text-sidebar-foreground/60">Greenfields Farm</div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {nav.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <label className="mb-1.5 block text-[11px] uppercase tracking-wider text-sidebar-foreground/50">
          Role
        </label>
        <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
          <SelectTrigger className="w-full bg-sidebar-accent/40 border-sidebar-border text-sidebar-foreground">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="mt-3 flex items-center gap-2 text-xs text-sidebar-foreground/60">
          <div className="h-2 w-2 rounded-full bg-emerald-400" />
          Synced · 2 min ago
        </div>
      </div>
    </aside>
  );
}
