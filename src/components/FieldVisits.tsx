"use client";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ArrowRight, Clock3, Plus, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { programName, visitAction, type FieldVisit } from "@/lib/fieldDesk";
import { useMe } from "@/lib/useMe";

export default function FieldVisits({ onStart }: { onStart: () => void }) {
  const { getToken } = useAuth();
  const { name, isRep, isTeam } = useMe();
  const visits = useQuery({ queryKey: ["field-visits"], enabled: isRep || isTeam,
    queryFn: async () => api<{ items: FieldVisit[] }>("/dealer-os/field-desk/applications", { authToken: (await getToken()) ?? undefined }) });
  const rows = visits.data?.items ?? [];
  return <section className="fieldDay">
    <header className="fieldDayHeading"><div><span className="fieldEyebrow">YOUR FIELD DESK</span><h1>{name ? `My day, ${name.split(" ")[0]}.` : "Your day in the field."}</h1><p>A clear next step for every business you meet.</p></div><Link href="/calendar" className="btn"><Clock3 size={17} /> My schedule</Link></header>
    <div className="fieldHero"><div className="fieldHeroCopy"><span className="fieldEyebrow"><span className="fieldLiveDot" /> BUILT FOR THE BUSINESS IN FRONT OF YOU</span><h2>Their next chapter.</h2><p>Capture the basics. They finish securely on their phone.</p><button className="btn pri fieldStart" type="button" onClick={onStart}>Start UltraFlex application <ArrowUpRight size={21} /></button><span className="fieldHeroFoot"><ShieldCheck size={15} /> Applicant-owned verification & documents</span></div><div className="fieldHeroProduct"><span>THE TWO-YEAR TERM LOAN</span><strong>UltraFlex<span>↗</span></strong><div><b>$50K–$250K</b><span>24 months</span></div><p>Minimum-document start.<br />A complete review before funding.</p><small>Terms and eligibility vary. No approval is implied.</small></div></div>
    <div className="fieldQuickLinks"><Link href="/marketing?quick=1"><Plus size={18} /><span>Capture a lead</span><ArrowRight size={16} /></Link><Link href="/calendar"><Clock3 size={18} /><span>Appointments</span><ArrowRight size={16} /></Link></div>
    <div className="fieldSectionTitle"><div><span className="fieldEyebrow">KEEP THE CONVERSATION MOVING</span><h2>Recent field visits</h2></div>{visits.data && <span className="fieldCount">{rows.length}</span>}</div>
    {visits.isPending ? <div className="fieldEmpty" role="status">Loading your visits…</div> : visits.isError ? <div className="fieldError" role="alert"><p>Field visits are unavailable. Check your connection or ask the desk to confirm prospect access.</p><button className="btn" onClick={() => void visits.refetch()}>Retry</button></div> : rows.length === 0 ? <div className="fieldEmpty"><span className="fieldSuccessIcon"><Plus size={23} /></span><h3>Your next opportunity starts here.</h3><p>Start an application to save a visit. Returning visits and applicant progress will appear here.</p></div> : <div className="fieldVisitGrid">{rows.map(visit => <Link className="fieldVisitCard" href={`/applications/field/${visit.id}`} key={visit.id}>
      <div className="fieldVisitTop"><span className="fieldBusinessMark">{visit.business_name.slice(0, 1)}</span><span className="fieldVisitProgram">{programName(visit.program_key)}</span><ArrowUpRight size={18} /></div>
      <h3>{visit.business_name}</h3><p>{visit.contact_name}</p><div className="fieldVisitNumbers"><strong>${visit.amount.toLocaleString()}</strong><span>{new Date(visit.created_at).toLocaleDateString(undefined, {month: "short", day: "numeric"})}</span></div><div className="fieldVisitNext"><span className={visit.linked ? "fieldDot linked" : "fieldDot"} />{visitAction(visit)}<ArrowRight size={16} /></div>
    </Link>)}</div>}
  </section>;
}
