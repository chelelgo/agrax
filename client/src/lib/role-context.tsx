import { createContext, useContext, useState, type ReactNode } from "react";
import { ROLES, type OrgRoleSlug } from "./roles";

type Ctx = {
  role: OrgRoleSlug;
  setRole: (r: OrgRoleSlug) => void;
};

const RoleContext = createContext<Ctx | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<OrgRoleSlug>(ROLES[0].slug);
  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be inside RoleProvider");
  return ctx;
}
