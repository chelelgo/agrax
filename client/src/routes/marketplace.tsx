import { createFileRoute, Outlet } from "@tanstack/react-router";
import { C, MarketFooter, MarketNav } from "@/components/market/market-ui";

export const Route = createFileRoute("/marketplace")({
  component: MarketplaceLayout,
});

function MarketplaceLayout() {
  return (
    <div style={{ background: C.cream, minHeight: "100vh", fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif' }}>
      <MarketNav />
      <Outlet />
      <MarketFooter />
    </div>
  );
}
