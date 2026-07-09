import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Scale } from "lucide-react";
export const Route = createFileRoute("/_authenticated/business/finances/pnl")({
  head: () => ({ meta: [{ title: "Profit & Loss" }] }),
  component: () => <PlaceholderPage title="Profit & Loss" description="Consolidated P&L across all farm enterprises." icon={Scale} />,
});
