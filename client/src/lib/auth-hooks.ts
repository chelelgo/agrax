import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type UserProfile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  active_organization_id: string | null;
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

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { user, loading };
}

export function useProfile(userId: string | undefined) {
  return useQuery({
    enabled: !!userId,
    queryKey: ["profile", userId],
    queryFn: async (): Promise<UserProfile | null> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, phone, avatar_url, active_organization_id")
        .eq("id", userId!)
        .maybeSingle();
      if (error) throw error;
      return data as UserProfile | null;
    },
  });
}

export function useMemberships(userId: string | undefined) {
  return useQuery({
    enabled: !!userId,
    queryKey: ["memberships", userId],
    queryFn: async (): Promise<OrgMembership[]> => {
      const { data, error } = await supabase
        .from("organization_members")
        .select("organization_id, role, organizations(id, name, slug, currency)")
        .eq("user_id", userId!);
      if (error) throw error;
      return (data ?? []) as unknown as OrgMembership[];
    },
  });
}

export async function signOut(onDone?: () => void) {
  await supabase.auth.signOut();
  onDone?.();
}
