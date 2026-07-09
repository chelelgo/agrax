import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Tractor } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/assets")({
  head: () => ({ meta: [{ title: "Farm Assets" }] }),
  component: () => <PlaceholderPage title="Farm Assets" description="Machinery, buildings, irrigation systems and depreciation schedules." icon={Tractor} />,
});
