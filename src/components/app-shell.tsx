import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AppSidebar, topModules, useActiveModule } from "./app-sidebar";
import { VoiceLogger } from "./voice-logger";
import { useRole } from "@/lib/role-context";

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { role } = useRole();
  const active = useActiveModule();

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop sidebar */}
      <div className="hidden md:block sticky top-0 h-screen">
        <AppSidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border/70 bg-background/80 px-4 backdrop-blur-xl md:h-14 md:px-6">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 bg-sidebar text-sidebar-foreground border-sidebar-border overflow-y-auto">
              <AppSidebar onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="hidden items-center gap-2 md:flex">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground/70">
              {active.label}
            </span>
            <span className="h-3 w-px bg-border" />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-foreground/50">
              {active.code}/06
            </span>
          </div>

          <div className="relative hidden max-w-sm flex-1 sm:block md:ml-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/70" />
            <Input
              placeholder="Search animals, plots, batches…"
              className="h-9 border-transparent bg-muted/50 pl-9 text-[13px] placeholder:text-muted-foreground/60 focus-visible:border-border focus-visible:bg-background"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground/70 md:inline-flex">
              ⌘K
            </kbd>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-foreground/70">
                {role}
              </span>
            </span>
            <Button variant="ghost" size="icon" className="relative h-9 w-9">
              <Bell className="h-4 w-4" strokeWidth={1.75} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
            </Button>
            <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-primary to-primary/70 text-[11px] font-semibold text-primary-foreground ring-1 ring-border">
              JM
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">{children}</main>
      </div>

      <VoiceLogger />

      {/* Mobile bottom tab bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-border bg-background/95 backdrop-blur md:hidden">
        {topModules.map((m) => {
          const isActive = active.key === m.key;
          const Icon = m.icon;
          const to = m.to ?? firstLeaf(m);
          return (
            <Link
              key={m.key}
              to={to as any}
              className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] font-medium transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? "text-primary" : ""}`} />
              <span className="truncate max-w-full">{m.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function firstLeaf(m: (typeof topModules)[number]): string {
  const walk = (items: any[]): string | undefined => {
    for (const i of items) {
      if (i.children) {
        const r = walk(i.children);
        if (r) return r;
      } else if (i.to) return i.to;
    }
    return undefined;
  };
  return walk(m.children ?? []) ?? "/";
}
