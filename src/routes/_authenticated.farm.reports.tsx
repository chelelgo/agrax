import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { FileBarChart2 } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/reports")({
  head: () => ({ meta: [{ title: "Farm Reports" }] }),
  component: () => <PlaceholderPage title="Farm Reports" description="Custom operational reports across every farm enterprise." icon={FileBarChart2} />,
});
