import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError, clearAuth, getRefreshToken, setRefreshToken } from "@/lib/api";

export type UserProfile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  active_organization_id: string | null;
  email_verified?: boolean;
};

export type OrgMembership = {
  organization_id: string;
  role: string;
  organizations: {
    id: string;
    name: string;
    slug: string;
    currency: string | null;
  } | null;
};

export type AuthUser = {
  id: string;
  email: string;
  profile: UserProfile | null;
  activeOrganizationId: string | null;
};

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (token) {
      api.auth.me()
        .then((data) => setUser(data))
        .catch((err) => {
          // Only a rejected token ends the session. A rate limit, server error
          // or dropped connection must not sign the user out.
          if (err instanceof ApiError && err.status === 401) clearAuth();
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  return { user, loading };
}

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { accessToken, refreshToken: newRefreshToken } = await api.auth.refresh(refreshToken);
    localStorage.setItem("auth_token", accessToken);
    setRefreshToken(newRefreshToken);
    return accessToken;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) clearAuth();
    return null;
  }
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    enabled: !!userId,
    queryKey: ["profile", userId],
    queryFn: async (): Promise<UserProfile | null> => {
      if (!userId) return null;
      const data = await api.profiles.me();
      return {
        id: data.id,
        full_name: data.fullName ?? null,
        phone: data.phone ?? null,
        avatar_url: data.avatarUrl ?? null,
        active_organization_id: data.activeOrganizationId ?? null,
        email_verified: data.emailVerified,
      };
    },
  });
}

export function useMemberships(userId: string | undefined) {
  return useQuery({
    enabled: !!userId,
    queryKey: ["memberships", userId],
    queryFn: async (): Promise<OrgMembership[]> => {
      if (!userId) return [];
      const organizations = await api.organizations.list();
      return organizations.map((org: any) => ({
        organization_id: org.id,
        role: org.userRole,
        organizations: {
          id: org.id,
          name: org.name,
          slug: org.slug,
          currency: org.currency,
        },
      }));
    },
  });
}

export async function signOut(onDone?: () => void) {
  const refreshToken = getRefreshToken();
  if (refreshToken) {
    try {
      await api.auth.logout(refreshToken);
    } catch {
      // Ignore logout errors
    }
  }
  clearAuth();
  onDone?.();
}