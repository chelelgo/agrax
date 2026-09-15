import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { api, ApiError } from "@/lib/api";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    try {
      const user = await api.auth.me();
      return { user };
    } catch (err) {
      // Send the user to sign in only when the token is rejected. Anything else
      // (429, 5xx, offline) surfaces as an error instead of a silent logout.
      if (err instanceof ApiError && err.status === 401) {
        throw redirect({ to: "/auth" });
      }
      throw err;
    }
  },
  component: () => <Outlet />,
});