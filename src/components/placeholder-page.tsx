import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/ui-bits";
import { Badge } from "@/components/ui/badge";
import { Construction } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export function PlaceholderPage({
  title,
  description,
  icon: Icon = Construction,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
}) {
  return (
    <AppShell>
      <PageHeader
        title={title}
        subtitle={description}
        actions={
          <Badge className="bg-honey/20 text-honey-foreground hover:bg-honey/20 border-honey/30">
            <Construction className="mr-1 h-3 w-3" />
            Coming Soon
          </Badge>
        }
      />
      <div className="mt-8 grid place-items-center rounded-2xl border border-dashed border-border bg-card/40 py-24 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="h-7 w-7" />
        </div>
        <h3 className="mt-4 font-display text-lg font-semibold text-foreground">{title}</h3>
        <p className="mt-1 max-w-sm px-6 text-sm text-muted-foreground">{description}</p>
        <Badge variant="outline" className="mt-4">Under Construction</Badge>
      </div>
    </AppShell>
  );
}
