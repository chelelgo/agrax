import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Scissors } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/livestock/production/wool-meat")({
  head: () => ({ meta: [{ title: "Wool & Meat" }] }),
  component: () => <PlaceholderPage title="Wool & Meat" description="Shearing schedules, carcass weights and grading." icon={Scissors} />,
});
