import { useMemo } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Bell,
  Sprout,
  Briefcase,
  Brain,
  Users,
  Beef,
  Wheat,
  TreePine,
  Egg,
  Hexagon,
  Tractor,
  AlertTriangle,
  Package,
  FileBarChart2,
  Truck,
  Boxes,
  Wallet,
  Store,
  Bot,
  Sparkles,
  ScanLine,
  LineChart,
  CalendarCheck,
  ChevronRight,
  Users2,
  HeartPulse,
  GitBranch,
  Milk,
  Scissors,
  Syringe,
  Layers,
  Leaf,
  MapPin,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRole } from "@/lib/role-context";
import { roles } from "@/lib/mock-data";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

type NavLeaf = { to: string; label: string; icon: LucideIcon };
type NavParent = { label: string; icon: LucideIcon; children: (NavLeaf | NavParent)[] };
type NavItem = NavLeaf | NavParent;

const isParent = (n: NavItem): n is NavParent => "children" in n;

export type TopModule = {
  key: string;
  to?: string;
  label: string;
  icon: LucideIcon;
  matchPrefix?: string;
  children?: NavItem[];
};

export const topModules: TopModule[] = [
  { key: "dashboard", to: "/", label: "Dashboard", icon: LayoutDashboard },
  { key: "tasks", to: "/tasks", label: "Tasks & Alerts", icon: Bell, matchPrefix: "/tasks" },
  {
    key: "farm",
    label: "Farm",
    icon: Sprout,
    matchPrefix: "/farm",
    children: [
      {
        label: "Livestock",
        icon: Beef,
        children: [
          { to: "/farm/livestock/animals", label: "Animals", icon: Beef },
          { to: "/farm/livestock/groups", label: "Groups", icon: Users2 },
          { to: "/farm/livestock/health", label: "Health", icon: HeartPulse },
          { to: "/farm/livestock/breeding", label: "Breeding", icon: GitBranch },
          {
            label: "Production",
            icon: Milk,
            children: [
              { to: "/farm/livestock/production/dairy", label: "Dairy Production", icon: Milk },
              { to: "/farm/livestock/production/eggs", label: "Egg Production", icon: Egg },
              { to: "/farm/livestock/production/wool-meat", label: "Wool & Meat", icon: Scissors },
            ],
          },
          { to: "/farm/livestock/medication", label: "Medication", icon: Syringe },
        ],
      },
      {
        label: "Crops & Acres",
        icon: Sprout,
        children: [
          { to: "/farm/crops/fields", label: "Fields & Plots", icon: MapPin },
          { to: "/farm/crops/lifecycle", label: "Crop Lifecycle", icon: Layers },
          { to: "/farm/crops/diseases", label: "Diseases & Treatment", icon: ScanLine },
        ],
      },
      { to: "/farm/orchards", label: "Orchard & Nursery", icon: TreePine },
      { to: "/farm/poultry", label: "Poultry Lifecycle", icon: Egg },
      { to: "/farm/apiary", label: "Apiary Ecosystem", icon: Hexagon },
      { to: "/farm/feed", label: "Feed Inventory", icon: Wheat },
      { to: "/farm/assets", label: "Farm Assets", icon: Tractor },
      { to: "/farm/events", label: "Events & Incidents", icon: AlertTriangle },
      { to: "/farm/harvests", label: "Harvests", icon: Package },
      { to: "/farm/reports", label: "Farm Reports", icon: FileBarChart2 },
    ],
  },
  {
    key: "business",
    label: "Business",
    icon: Briefcase,
    matchPrefix: "/business",
    children: [
      { to: "/business/sales", label: "Sales & Dispatch", icon: Truck },
      { to: "/business/stock", label: "Stock & Procurement", icon: Boxes },
      {
        label: "Finances",
        icon: Wallet,
        children: [
          { to: "/business/finances/revenue", label: "Revenue", icon: Wallet },
          { to: "/business/finances/expenses", label: "Expenses", icon: Wallet },
          { to: "/business/finances/pnl", label: "Profit & Loss", icon: Wallet },
          { to: "/business/finances/report", label: "Financial Report", icon: FileBarChart2 },
        ],
      },
      { to: "/business/marketplace", label: "Agrax Marketplace", icon: Store },
    ],
  },
  {
    key: "intelligence",
    label: "Intelligence",
    icon: Brain,
    matchPrefix: "/intelligence",
    children: [
      { to: "/intelligence", label: "Agrax AI Dashboard", icon: Sparkles },
      { to: "/intelligence/assistant", label: "Agrax AI Assistant", icon: Bot },
      { to: "/intelligence/scan", label: "Scan a Crop / Disease", icon: ScanLine },
      { to: "/intelligence/predictive", label: "Predictive Analysis", icon: LineChart },
    ],
  },
  {
    key: "team",
    label: "Team",
    icon: Users,
    matchPrefix: "/team",
    children: [
      { to: "/team/workers", label: "Workers", icon: Users },
      { to: "/team/attendance", label: "Attendance", icon: CalendarCheck },
      { to: "/team/payroll", label: "Payroll", icon: Wallet },
    ],
  },
];

export function useActiveModule() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return useMemo(() => {
    for (const m of topModules) {
      if (m.matchPrefix && pathname.startsWith(m.matchPrefix)) return m;
      if (m.to === "/" && pathname === "/") return m;
      if (m.to && m.to !== "/" && pathname === m.to) return m;
    }
    return topModules[0];
  }, [pathname]);
}

function containsActive(item: NavItem, pathname: string): boolean {
  if (isParent(item)) return item.children.some((c) => containsActive(c, pathname));
  return pathname === item.to;
}

function SubNav({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="space-y-0.5">
      {items.map((item) => {
        if (!isParent(item)) {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        }
        const Icon = item.icon;
        const openByDefault = containsActive(item, pathname);
        return (
          <Collapsible key={item.label} defaultOpen={openByDefault}>
            <CollapsibleTrigger
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                openByDefault
                  ? "text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate text-left">{item.label}</span>
              <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-data-[state=open]:rotate-90" />
            </CollapsibleTrigger>
            <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
              <div className="ml-4 mt-0.5 space-y-0.5 border-l border-sidebar-border/60 pl-2">
                <SubNav items={item.children} onNavigate={onNavigate} />
              </div>
            </CollapsibleContent>
          </Collapsible>
        );
      })}
    </div>
  );
}

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { role, setRole } = useRole();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = useActiveModule();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
          <Leaf className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="font-display text-lg font-bold leading-tight">Agrax</div>
          <div className="truncate text-xs text-sidebar-foreground/60">Greenfields Farm</div>
        </div>
      </div>

      {/* Primary modules */}
      <nav className="space-y-0.5 px-3">
        {topModules.map((m) => {
          const isActive = active.key === m.key;
          const Icon = m.icon;
          const cls = `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
            isActive
              ? "bg-primary text-primary-foreground font-medium shadow-sm"
              : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
          }`;
          if (m.to) {
            return (
              <Link key={m.key} to={m.to} onClick={onNavigate} className={cls}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{m.label}</span>
              </Link>
            );
          }
          const firstLeaf = findFirstLeaf(m.children ?? []);
          return (
            <Link
              key={m.key}
              to={(firstLeaf ?? "/") as any}
              onClick={onNavigate}
              className={cls}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{m.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sub navigation for the active module */}
      {active.children && (
        <div className="mt-4 flex-1 overflow-y-auto border-t border-sidebar-border/60 px-3 pt-3">
          <div className="mb-2 px-3 text-[11px] uppercase tracking-wider text-sidebar-foreground/50">
            {active.label}
          </div>
          <SubNav items={active.children} onNavigate={onNavigate} />
        </div>
      )}
      {!active.children && <div className="flex-1" />}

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
        <div className="mt-2 truncate text-[11px] text-sidebar-foreground/40">{pathname}</div>
      </div>
    </aside>
  );
}

function findFirstLeaf(items: NavItem[]): string | undefined {
  for (const i of items) {
    if (isParent(i)) {
      const inner = findFirstLeaf(i.children);
      if (inner) return inner;
    } else {
      return i.to;
    }
  }
  return undefined;
}
