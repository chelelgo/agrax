import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { FileText } from "lucide-react";
export const Route = createFileRoute("/_authenticated/business/finances/report")({
  head: () => ({ meta: [{ title: "Financial Report" }] }),
  component: () => <PlaceholderPage title="Financial Report" description="Downloadable statements and tax-ready summaries." icon={FileText} />,
});
