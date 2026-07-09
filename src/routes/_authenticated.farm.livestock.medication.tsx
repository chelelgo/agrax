import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Syringe } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/livestock/medication")({
  head: () => ({ meta: [{ title: "Medication · Livestock" }] }),
  component: () => <PlaceholderPage title="Medication" description="Prescriptions, withdrawal periods and inventory of veterinary drugs." icon={Syringe} />,
});
