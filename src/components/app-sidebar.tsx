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
  code: string;
};

export const topModules: TopModule[] = [
  { key: "dashboard", to: "/", label: "Dashboard", icon: LayoutDashboard, code: "01" },
  { key: "tasks", to: "/tasks", label: "Tasks & Alerts", icon: Bell, matchPrefix: "/tasks", code: "02" },
  {
    key: "farm",
    label: "Farm",
    icon: Sprout,
    matchPrefix: "/farm",
    code: "03",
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
    code: "04",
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
    code: "05",
    children: [
      { to: "/intelligence", label: "AI Dashboard", icon: Sparkles },
      { to: "/intelligence/assistant", label: "AI Assistant", icon: Bot },
      { to: "/intelligence/scan", label: "Scan Crop / Disease", icon: ScanLine },
      { to: "/intelligence/predictive", label: "Predictive Analysis", icon: LineChart },
    ],
  },
  {
    key: "team",
    label: "Team",
    icon: Users,
    matchPrefix: "/team",
    code: "06",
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

function SubNav({ items, onNavigate, depth = 0 }: { items: NavItem[]; onNavigate?: () => void; depth?: number }) {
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
              className={`group relative flex items-center gap-3 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                active
                  ? "bg-sidebar-accent/60 text-sidebar-primary"
                  : "text-sidebar-foreground/65 hover:bg-sidebar-accent/40 hover:text-sidebar-accent-foreground"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-sidebar-primary" />
              )}
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        }
        const Icon = item.icon;
        const openByDefault = containsActive(item, pathname);
        return (
          <Collapsible key={item.label} defaultOpen={openByDefault}>
            <CollapsibleTrigger
              className={`group flex w-full items-center gap-3 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                openByDefault
                  ? "text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/65 hover:bg-sidebar-accent/40 hover:text-sidebar-accent-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="flex-1 truncate text-left">{item.label}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50 transition-transform group-data-[state=open]:rotate-90" />
            </CollapsibleTrigger>
            <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
              <div className="ml-[9px] mt-0.5 space-y-0.5 border-l border-sidebar-border/60 pl-2">
                <SubNav items={item.children} onNavigate={onNavigate} depth={depth + 1} />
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
  const active = useActiveModule();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
          <Leaf className="h-4 w-4" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[15px] font-semibold leading-none tracking-tight text-white">
            Agrax
          </div>
          <div className="mt-1 truncate font-mono text-[9px] uppercase tracking-[0.18em] text-sidebar-primary/80">
            Greenfields · Kenya
          </div>
        </div>
      </div>

      {/* Primary modules */}
      <div className="px-3">
        <div className="mb-1.5 flex items-center justify-between px-2.5">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-sidebar-foreground/40">
            Modules
          </span>
          <span className="font-mono text-[9px] text-sidebar-foreground/30">
            {active.code}/06
          </span>
        </div>
        <nav className="space-y-0.5">
          {topModules.map((m) => {
            const isActive = active.key === m.key;
            const Icon = m.icon;
            const cls = `group relative flex items-center gap-3 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
              isActive
                ? "bg-sidebar-accent/70 text-white"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/40 hover:text-white"
            }`;
            const inner = (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-sidebar-primary" />
                )}
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="flex-1 truncate">{m.label}</span>
                <span
                  className={`font-mono text-[9px] tracking-widest ${
                    isActive ? "text-sidebar-primary" : "text-sidebar-foreground/25"
                  }`}
                >
                  {m.code}
                </span>
              </>
            );
            if (m.to) {
              return (
                <Link key={m.key} to={m.to} onClick={onNavigate} className={cls}>
                  {inner}
                </Link>
              );
            }
            const firstLeaf = findFirstLeaf(m.children ?? []);
            return (
              <Link key={m.key} to={(firstLeaf ?? "/") as any} onClick={onNavigate} className={cls}>
                {inner}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Sub navigation for the active module */}
      {active.children ? (
        <div className="mt-5 flex-1 overflow-y-auto px-3">
          <div className="mb-2 flex items-center gap-2 px-2.5">
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-sidebar-foreground/40">
              {active.label}
            </span>
            <span className="h-px flex-1 bg-sidebar-border/60" />
          </div>
          <SubNav items={active.children} onNavigate={onNavigate} />
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Footer — role + status */}
      <div className="border-t border-sidebar-border/70 p-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-sidebar-foreground/40">
            Role
          </span>
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sidebar-primary opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sidebar-primary" />
            </span>
            <span className="font-mono text-[9px] uppercase tracking-widest text-sidebar-foreground/60">
              Synced
            </span>
          </div>
        </div>
        <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
          <SelectTrigger className="h-9 w-full border-sidebar-border bg-sidebar-accent/30 text-[13px] text-sidebar-foreground hover:bg-sidebar-accent/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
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
