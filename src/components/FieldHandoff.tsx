"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, ShieldCheck, ArrowUpRight, Smartphone } from "lucide-react";
import { type FieldVisit, programName, safeApplicationUrl, visitAction } from "@/lib/fieldDesk";

export default function FieldHandoff({ visit, onDone }: { visit: FieldVisit; onDone?: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const url = safeApplicationUrl(visit.application_url);
  return <section className="fieldHandoff">
    <div className="fieldSuccessIcon"><CheckCircle2 size={30} /></div>
    <span className="fieldEyebrow">VISIT SAVED</span><h2>Let them take it from here.</h2>
    <p className="fieldMuted">{visit.business_name} · {programName(visit.program_key)}</p>
    {visit.linked && <div className="fieldProgress" aria-label="Saved applicant progress"><h3>Saved application progress</h3>{[["verification","Contact verification"],["business","Business details"],["banking","Banking review"],["owners","Owner details"],["submitted","Submitted for review"]].map(([key,label]) => <p key={key}><span>{visit.progress.saved_steps?.includes(key) ? "✓" : "○"}</span>{label}<small>{visit.progress.saved_steps?.includes(key) ? "Saved" : "Pending"}</small></p>)}<p className="fieldMuted">Saved milestones are not loan approval. Supporting document and identity requirements remain on the applicant’s secure file.</p></div>}
    <div className="fieldHandoffCard"><Smartphone size={25} /><h3>Continue on their phone</h3>
      <p>Give the applicant this link. They enter and verify their own details, then choose whether to share application progress with you.</p>
      {url ? <><label className="fieldLinkLabel">Applicant link<input className="field" readOnly value={url} onFocus={e => e.target.select()} /></label><button className="btn pri" type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setCopyError(false); } catch { setCopyError(true); } }}><Copy size={18} />{copied ? "Link copied" : "Copy applicant link"}</button>{copyError && <p role="alert">Select the link above and copy it from your phone’s menu.</p>}<p role="status" className="fieldMuted">{copied ? "Copied. No message has been sent." : "This link opens the application; it cannot open saved private answers."}</p></> : <p role="alert">The application link could not be verified. Ask the desk to review this visit.</p>}
    </div>
    <div className="fieldHandoffSteps"><div><span>01</span><p><b>Verify & save</b>The applicant verifies their contact and creates their own secure access.</p></div><div><span>02</span><p><b>Complete privately</b>Banking, identity, documents and authorizations stay in the protected application.</p></div><div><span>03</span><p><b>Review & follow up</b>{visitAction(visit)}. The desk reviews the same application record.</p></div></div>
    <p className="fieldPrivacy"><ShieldCheck size={19} />Returning applicants use “Resume application” and verify access. This link never bypasses that check.</p>
    <Link className="btn" href={visit.prospect_url}>Open lead & follow-up <ArrowUpRight size={17} /></Link>
    {onDone && <button type="button" className="btn pri" onClick={onDone}>Back to my day</button>}
  </section>;
}
