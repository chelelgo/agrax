/**
 * Organization roles, mirroring the backend `OrgRole` enum
 * (server/src/entities/enums.ts). The API speaks the slug; the UI shows the
 * label.
 */

export type OrgRoleSlug = "owner" | "manager" | "worker" | "accountant" | "vet" | "viewer";

export interface RoleOption {
  slug: OrgRoleSlug;
  label: string;
  description: string;
}

export const ROLES: RoleOption[] = [
  { slug: "owner", label: "Farm Owner", description: "Full access, including billing and deletion" },
  { slug: "manager", label: "Farm Manager", description: "Manages operations, staff and records" },
  { slug: "worker", label: "Field Worker", description: "Records field and livestock activity" },
  { slug: "accountant", label: "Accountant", description: "Finance, payroll and reporting" },
  { slug: "vet", label: "Veterinarian", description: "Animal health records and treatment" },
  { slug: "viewer", label: "External Auditor", description: "Read-only across the organization" },
];

/** Display label for a role slug, falling back to the slug itself. */
export function roleLabel(slug: string): string {
  return ROLES.find((r) => r.slug === slug)?.label ?? slug;
}

export const ROLE_LABELS = ROLES.map((r) => r.label);
