import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { LineChart } from "lucide-react";
export const Route = createFileRoute("/_authenticated/intelligence/predictive")({
  head: () => ({ meta: [{ title: "Predictive Analysis" }] }),
  component: () => <PlaceholderPage title="Predictive Analysis" description="Yield, price and disease forecasts powered by Agrax models." icon={LineChart} />,
});
