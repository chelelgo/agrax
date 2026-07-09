import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Users } from "lucide-react";
export const Route = createFileRoute("/_authenticated/team/workers")({
  head: () => ({ meta: [{ title: "Workers" }] }),
  component: () => <PlaceholderPage title="Workers" description="Farm workforce directory, roles and permissions." icon={Users} />,
});
