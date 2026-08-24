import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Milk } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/livestock/production/dairy")({
  head: () => ({ meta: [{ title: "Dairy Production" }] }),
  component: () => <PlaceholderPage title="Dairy Production" description="Daily milk yields per cow, quality tests and bulk tank levels." icon={Milk} />,
});
