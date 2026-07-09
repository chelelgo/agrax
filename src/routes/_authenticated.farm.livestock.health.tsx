import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { HeartPulse } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/livestock/health")({
  head: () => ({ meta: [{ title: "Health · Livestock" }] }),
  component: () => <PlaceholderPage title="Health" description="Health checks, vaccinations and clinical history per animal." icon={HeartPulse} />,
});
