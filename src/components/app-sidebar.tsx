import { Fragment, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Bell,
  Beef,
  Sprout,
  TreePine,
  Egg,
  Hexagon,
  Package,
  Tractor,
  ShoppingBasket,
  Truck,
  Boxes,
  Wallet,
  Store,
  Landmark,
  Sparkles,
  Bot,
  ScanLine,
  LineChart,
  Users,
  CalendarCheck,
  ChevronDown,
  Settings,
  LogOut,
  HelpCircle,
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
import agraxLogo from "@/assets/agrax-logo.jpg.asset.json";

type NavLeaf = { kind: "leaf"; to: string; label: string; badge?: string | number };
type NavGroup = {
  kind: "group";
  key: string;
  label: string;
  icon: LucideIcon;
  children: { to: string; label: string }[];
};
type NavTop = {
  kind: "top";
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
};
type NavSection = { kind: "section"; label: string };
type SidebarItem = NavTop | NavSection | NavGroup | (NavLeaf & { icon: LucideIcon });

export const sidebarItems: SidebarItem[] = [
  { kind: "top", to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { kind: "top", to: "/tasks", label: "Tasks & alerts", icon: Bell, badge: 4 },

  { kind: "section", label: "Farm" },
  {
    kind: "group",
    key: "livestock",
    label: "Livestock",
    icon: Beef,
    children: [
      { to: "/farm/livestock/animals", label: "Animals" },
      { to: "/farm/livestock/groups", label: "Groups" },
      { to: "/farm/livestock/health", label: "Health" },
      { to: "/farm/livestock/breeding", label: "Breeding" },
      { to: "/farm/livestock/production/dairy", label: "Production" },
      { to: "/farm/livestock/medication", label: "Medication" },
    ],
  },
  {
    kind: "group",
    key: "crops",
    label: "Crops & acres",
    icon: Sprout,
    children: [
      { to: "/farm/crops/fields", label: "Fields & plots" },
      { to: "/farm/crops/lifecycle", label: "Crop lifecycle" },
      { to: "/farm/crops/diseases", label: "Diseases & treatment" },
    ],
  },
  { kind: "leaf", to: "/farm/orchards", label: "Orchard & nursery", icon: TreePine },
  { kind: "leaf", to: "/farm/poultry", label: "Poultry lifecycle", icon: Egg },
  { kind: "leaf", to: "/farm/apiary", label: "Apiary ecosystem", icon: Hexagon },
  { kind: "leaf", to: "/farm/feed", label: "Feed inventory", icon: Package },
  { kind: "leaf", to: "/farm/assets", label: "Farm assets", icon: Tractor },
  { kind: "leaf", to: "/farm/harvests", label: "Harvests", icon: ShoppingBasket },

  { kind: "section", label: "Business" },
  { kind: "leaf", to: "/business/sales", label: "Sales & dispatch", icon: Truck },
  { kind: "leaf", to: "/business/stock", label: "Stock & procurement", icon: Boxes },
  {
    kind: "group",
    key: "finances",
    label: "Finances",
    icon: Wallet,
    children: [
      { to: "/business/finances/revenue", label: "Revenue" },
      { to: "/business/finances/expenses", label: "Expenses" },
      { to: "/business/finances/pnl", label: "Profit & loss" },
      { to: "/business/finances/report", label: "Financial report" },
    ],
  },
  { kind: "leaf", to: "/business/marketplace", label: "Agrax marketplace", icon: Store },
  { kind: "leaf", to: "/business/agri-finance", label: "Agrax Agri-Finance", icon: Landmark },

  { kind: "section", label: "Intelligence" },
  { kind: "leaf", to: "/intelligence", label: "AI dashboard", icon: Sparkles },
  { kind: "leaf", to: "/intelligence/assistant", label: "AI assistant", icon: Bot },
  { kind: "leaf", to: "/intelligence/scan", label: "Scan crop / disease", icon: ScanLine },
  { kind: "leaf", to: "/intelligence/predictive", label: "Predictive analysis", icon: LineChart },

  { kind: "section", label: "Team" },
  { kind: "leaf", to: "/team/workers", label: "Workers", icon: Users },
  { kind: "leaf", to: "/team/attendance", label: "Attendance", icon: CalendarCheck },
  { kind: "leaf", to: "/team/payroll", label: "Payroll", icon: Wallet },
];

// Preserve topModules export for AppShell mobile tab bar
export const topModules = [
  { key: "dashboard", to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, matchPrefix: undefined as string | undefined },
  { key: "tasks", to: "/tasks", label: "Tasks", icon: Bell, matchPrefix: "/tasks" },
  { key: "farm", to: "/farm/livestock/animals", label: "Farm", icon: Sprout, matchPrefix: "/farm" },
  { key: "business", to: "/business/sales", label: "Business", icon: Store, matchPrefix: "/business" },
  { key: "intelligence", to: "/intelligence", label: "AI", icon: Sparkles, matchPrefix: "/intelligence" },
  { key: "team", to: "/team/workers", label: "Team", icon: Users, matchPrefix: "/team" },
];

export function useActiveModule() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  for (const m of topModules) {
    if (m.matchPrefix && pathname.startsWith(m.matchPrefix)) return m;
    if (m.to === "/" && pathname === "/") return m;
  }
  return topModules[0];
}

function groupContainsPath(group: NavGroup, pathname: string) {
  return group.children.some((c) => pathname === c.to || pathname.startsWith(c.to + "/"));
}

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { role, setRole } = useRole();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // track expanded groups (initialize with any group that contains active path)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const it of sidebarItems) {
      if (it.kind === "group" && groupContainsPath(it, pathname)) init[it.key] = true;
    }
    return init;
  });

  const toggle = (key: string) =>
    setOpenGroups((s) => ({ ...s, [key]: !s[key] }));

  return (
    <aside className="flex h-full w-[220px] shrink-0 flex-col overflow-hidden bg-sidebar text-sidebar-foreground">
      {/* Logo */}
      <div className="flex items-center gap-2.5 border-b border-sidebar-border/80 bg-white px-3 py-3">
        <img src={agraxLogo.url} alt="Agrax" className="h-8 w-auto object-contain" />
        <div className="ml-auto text-[9px] font-medium uppercase tracking-[0.14em] text-[color:var(--navy)]/60">
          Farm Smarter
        </div>
      </div>

      {/* Nav */}
      <div className="flex-1 space-y-[2px] overflow-y-auto px-2 py-2.5">
        {sidebarItems.map((item, i) => {
          if (item.kind === "section") {
            return (
              <div
                key={`sec-${i}`}
                className="px-2.5 pb-1 pt-3.5 text-[9px] font-medium uppercase tracking-[0.12em] text-white/25"
              >
                {item.label}
              </div>
            );
          }

          if (item.kind === "top" || item.kind === "leaf") {
            const Icon = item.icon;
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
                  active
                    ? "bg-sidebar-primary text-white"
                    : "text-white/55 hover:bg-white/[0.06] hover:text-white/85"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge != null && (
                  <span
                    className={`rounded-full px-1.5 py-[1px] text-[9px] font-medium ${
                      active
                        ? "bg-white/25 text-white"
                        : "bg-sidebar-primary text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          }

          // group
          const Icon = item.icon;
          const isOpen = !!openGroups[item.key] || groupContainsPath(item, pathname);
          const groupActive = groupContainsPath(item, pathname);
          return (
            <Fragment key={item.key}>
              <button
                type="button"
                onClick={() => toggle(item.key)}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
                  groupActive && !isOpen
                    ? "text-white/85"
                    : "text-white/55 hover:bg-white/[0.06] hover:text-white/85"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="flex-1 truncate text-left">{item.label}</span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 opacity-40 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={2}
                />
              </button>
              {isOpen && (
                <div className="space-y-[2px]">
                  {item.children.map((c) => {
                    const active = pathname === c.to || pathname.startsWith(c.to + "/");
                    return (
                      <Link
                        key={c.to}
                        to={c.to}
                        onClick={onNavigate}
                        className={`flex items-center rounded-md py-1.5 pl-9 pr-2.5 text-[12px] transition-colors ${
                          active
                            ? "bg-sidebar-primary/25 text-sidebar-primary"
                            : "text-white/50 hover:bg-white/[0.05] hover:text-white/85"
                        }`}
                      >
                        {c.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </Fragment>
          );
        })}
      </div>

      {/* Footer */}
      <div className="space-y-2 border-t border-sidebar-border/80 p-2">
        <div className="space-y-[2px]">
          <button className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12px] text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white/85">
            <Settings className="h-3.5 w-3.5" strokeWidth={1.75} />
            Settings
          </button>
          <button className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12px] text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white/85">
            <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
            Help & docs
          </button>
          <button
            onClick={async () => {
              const { supabase } = await import("@/integrations/supabase/client");
              await supabase.auth.signOut();
              window.location.href = "/auth";
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[12px] text-white/40 transition-colors hover:bg-white/[0.06] hover:text-white/85"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            Sign out
          </button>
        </div>
        <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
          <SelectTrigger className="h-8 w-full border-white/10 bg-white/[0.04] px-2.5 text-[11px] text-white/70 hover:bg-white/[0.08]">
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
