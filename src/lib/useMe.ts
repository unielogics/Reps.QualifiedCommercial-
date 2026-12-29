"use client";

// Who is looking. This app is for field reps, but the team opens it too — an
// underwriter following a rep's file, or the super admin looking at production.
//
// The backend is the only thing that enforces any of this: a rep is confined to
// files where owner_user_id matches them, by resolve_dealer_scope and by the
// single list filter on GET /dealers. This hook only decides what to render.

import { useAuth, useUser } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export type ConsoleEntry = { key: "funding" | "field_desk" | "audit" | "capital"; label: string; url: string };

export type Me = {
  id: string; email: string; name: string; role: string; account_types: Array<"funding" | "field_desk" | "audit">;
  phone?: string | null;
  // The one-time gate: a rep or team member with no mobile on file. Computed by the backend so both apps agree.
  needs_phone?: boolean;
  // The consoles this login may sign in to, in fixed order, with absolute URLs.
  // Older backends do not send it: undefined means "unknown", and canEnter
  // below falls back to the role rule this app used before the field existed.
  consoles?: ConsoleEntry[];
  // The platform-documents gate: acknowledgment missing or out of date.
  // Computed by the backend so the apps cannot disagree.
  needs_acknowledgment?: boolean;
  // The global master switch and this user's explicit assignment are combined
  // by the backend. Undefined preserves compatibility during rolling deploys.
  dealer_prospect_pipeline_enabled?: boolean;
  dealer_prospect_pipeline_assigned?: boolean;
};

export function useMe() {
  const { getToken, isSignedIn } = useAuth();
  const { isLoaded } = useUser();

  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => api<Me>("/auth/me", { authToken: (await getToken()) ?? undefined }),
    enabled: isSignedIn === true,
    staleTime: 60_000,
  });

  const role = q.data?.role;
  const hasRepAccess = role === "field_rep" || (role === "broker" && q.data?.account_types?.includes("field_desk"));
  return {
    id: q.data?.id,
    name: q.data?.name,
    email: q.data?.email,
    role,
    isRep: hasRepAccess,
    isSuperAdmin: role === "super_admin",
    // Underwriters and super admins. They see every rep's files here, which is
    // the point of them being in this app at all.
    isTeam: role === "super_admin" || role === "loan_exec",
    needsPhone: q.data?.needs_phone === true,
    // The consoles this login opens, as the backend lists them. Empty until
    // /auth/me answers, and empty on an older backend that does not send it.
    consoles: q.data?.consoles ?? [],
    // Whether this login opens the Field Desk. The backend's console list is
    // the answer when it is present; an older backend gets today's role rule.
    canEnter: q.data?.consoles ? q.data.consoles.some((c) => c.key === "field_desk") : (hasRepAccess || (role === "super_admin" || role === "loan_exec")),
    needsAcknowledgment: q.data?.needs_acknowledgment === true,
    dealerProspectPipelineEnabled: q.data?.dealer_prospect_pipeline_enabled,
    dealerProspectPipelineAssigned: q.data?.dealer_prospect_pipeline_assigned,
    // Deliberately not "not loading": role stays undefined until /auth/me
    // answers, and rendering a rep view to someone who turns out to have no
    // access is worse than a beat of skeleton.
    isResolving: !isLoaded || (isSignedIn === true && q.isLoading),
  };
}
