import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { PageHeader, StatCard } from "@/components/ui-bits";
import { Brain, Sparkles, TrendingUp, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/intelligence/index")({
  head: () => ({ meta: [{ title: "Agrax AI Dashboard" }] }),
  component: IntelligenceDashboard,
});

function IntelligenceDashboard() {
  return (
    <AppShell>
      <PageHeader
        title="Agrax AI Dashboard"
        subtitle="Live insights, anomaly detection and model outputs across your farm."
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Brain} label="Active AI Models" value="6" tone="primary" />
        <StatCard icon={Sparkles} label="Insights This Week" value="24" tone="success" />
        <StatCard icon={TrendingUp} label="Yield Forecast Accuracy" value="94%" tone="honey" />
        <StatCard icon={AlertTriangle} label="Anomalies Detected" value="3" tone="warning" />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {[
          { t: "Layer flock lay-rate divergence", d: "Batch B-3 dropped 8% vs feed intake — inspect ventilation.", tone: "warning" },
          { t: "Hass Avocado export window", d: "Optimal harvest starts in 6 days for Block A2 based on brix curve.", tone: "success" },
          { t: "Maize price outlook (30d)", d: "Prices trending +12% — consider holding 40% of harvest.", tone: "primary" },
        ].map((i) => (
          <Card key={i.t} className="p-5">
            <Badge className="mb-3 bg-primary/10 text-primary hover:bg-primary/10">Insight</Badge>
            <h3 className="font-display text-base font-semibold">{i.t}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{i.d}</p>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
