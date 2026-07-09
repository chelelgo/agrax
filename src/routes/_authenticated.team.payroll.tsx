import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/placeholder-page";
import { Wallet } from "lucide-react";
export const Route = createFileRoute("/_authenticated/team/payroll")({
  head: () => ({ meta: [{ title: "Payroll" }] }),
  component: () => <PlaceholderPage title="Payroll" description="Monthly payruns, advances and payment history." icon={Wallet} />,
});
