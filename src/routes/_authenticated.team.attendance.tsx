import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { CalendarCheck } from "lucide-react";
export const Route = createFileRoute("/_authenticated/team/attendance")({
  head: () => ({ meta: [{ title: "Attendance" }] }),
  component: () => <PlaceholderPage title="Attendance" description="Daily check-ins, shifts and leave tracking." icon={CalendarCheck} />,
});
