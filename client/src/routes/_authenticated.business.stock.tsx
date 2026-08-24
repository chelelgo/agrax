import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Boxes } from "lucide-react";
export const Route = createFileRoute("/_authenticated/business/stock")({
  head: () => ({ meta: [{ title: "Stock & Procurement" }] }),
  component: () => <PlaceholderPage title="Stock & Procurement" description="Inputs, purchase orders and supplier management." icon={Boxes} />,
});
