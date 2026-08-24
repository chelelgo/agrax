import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Users2 } from "lucide-react";
export const Route = createFileRoute("/_authenticated/farm/livestock/groups")({
  head: () => ({ meta: [{ title: "Groups · Livestock" }] }),
  component: () => <PlaceholderPage title="Groups" description="Herd and flock groupings with pasture rotation." icon={Users2} />,
});
