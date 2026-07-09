import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Receipt } from "lucide-react";
export const Route = createFileRoute("/_authenticated/business/finances/expenses")({
  head: () => ({ meta: [{ title: "Expenses" }] }),
  component: () => <PlaceholderPage title="Expenses" description="Track and categorize every farm outflow." icon={Receipt} />,
});
