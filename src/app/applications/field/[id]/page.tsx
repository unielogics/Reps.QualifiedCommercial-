"use client";
import { useParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { FieldVisit } from "@/lib/fieldDesk";
import FieldHandoff from "@/components/FieldHandoff";

export default function FieldVisitPage() {
  const { id } = useParams<{ id: string }>();
  const { getToken, userId } = useAuth();
  const visit = useQuery({ queryKey: ["field-visits", userId, id], refetchInterval: 45_000, queryFn: async () => api<FieldVisit>(`/dealer-os/field-desk/applications/${id}`, { authToken: (await getToken()) ?? undefined }) });
  if (visit.isPending) return <p role="status">Opening your saved visit…</p>;
  if (visit.isError) return <div className="fieldError" role="alert"><p>We couldn’t open this visit. Check your connection and access.</p><button className="btn" onClick={() => void visit.refetch()}>Try again</button></div>;
  return <FieldHandoff key={id} visit={visit.data} />;
}
