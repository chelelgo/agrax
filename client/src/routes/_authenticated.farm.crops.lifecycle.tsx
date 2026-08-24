import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Layers } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/crops/lifecycle")({
  head: () => ({ meta: [{ title: "Crop Lifecycle" }] }),
  component: () => <PlaceholderPage title="Crop Lifecycle" description="Seedbed to harvest stage progression with agronomy tasks." icon={Layers} />,
});
