import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { GitBranch } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/livestock/breeding")({
  head: () => ({ meta: [{ title: "Breeding · Livestock" }] }),
  component: () => <PlaceholderPage title="Breeding" description="Heat detection, insemination logs and pedigree tracking." icon={GitBranch} />,
});
