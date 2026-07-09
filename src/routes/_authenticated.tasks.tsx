import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { CheckSquare } from "lucide-react";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: "Tasks & Alerts · Agrax" }] }),
  component: () => (
    <PlaceholderPage
      title="Tasks & Alerts"
      description="Daily task assignments, escalations and real-time farm alerts."
      icon={CheckSquare}
    />
  ),
});
