import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { AlertTriangle } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/events")({
  head: () => ({ meta: [{ title: "Events & Incidents" }] }),
  component: () => <PlaceholderPage title="Events & Incidents" description="Log weather, pest outbreaks, breakdowns and other farm incidents." icon={AlertTriangle} />,
});
