import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Package } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/harvests")({
  head: () => ({ meta: [{ title: "Harvests" }] }),
  component: () => <PlaceholderPage title="Harvests" description="Consolidated harvest batches across crops, orchards, apiary and poultry." icon={Package} />,
});
