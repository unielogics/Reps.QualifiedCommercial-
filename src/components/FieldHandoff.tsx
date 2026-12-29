"use client";
import { useState } from "react";
import ApplicationDelivery from "./ApplicationDelivery";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CheckCircle2, Copy, ShieldCheck, ArrowUpRight, Smartphone } from "lucide-react";
import { type FieldVisit, programName, safeApplicationUrl, visitAction } from "@/lib/fieldDesk";

export default function FieldHandoff({ visit, onDone }: { visit: FieldVisit; onDone?: () => void }) {
  const {getToken}=useAuth();
  const qc=useQueryClient();
  const [delivery,setDelivery]=useState("");
  const room=delivery||visit.room_text;
  async function send(){
    setDelivery("sending");
    try{
      const result=await api<{status:string}>("/dealer-os/field-desk/applications/"+visit.id+"/room-text",{method:"POST",authToken:(await getToken())??undefined});
      setDelivery(result.status);
    }catch{setDelivery("needs_review");}
    void qc.invalidateQueries({queryKey:["field-visits"]});
  }
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const url = safeApplicationUrl(visit.application_url);
  return <section className="fieldHandoff">
    <div className="fieldSuccessIcon"><CheckCircle2 size={30} /></div>
    <span className="fieldEyebrow">VISIT SAVED</span><h2>{visit.submitted_at?"Application status":"Let them take it from here."}</h2>
    <p className="fieldMuted">{visit.business_name} · {programName(visit.program_key)}</p>
    <p className="bookStatus">{visitAction(visit)}</p>
    {visit.contact_id&&<Link href={"/phonebook?person="+visit.contact_id} className="bookLoad">View contact · {visit.contact_name}</Link>}
    {room && <section className="fieldHandoffCard" aria-live="polite"><h3>Secure document room</h3>
      {room==="requested"?<><p>The applicant requested one text to upload statements and photo ID or connect with Plaid. The PIN stays out of the message.</p>
      <button type="button" className="btn pri" onClick={send}>Text secure room link</button></>:<p>{room==="sent"?"Text accepted for delivery.":room==="sending"?"Sending or awaiting confirmation. Check the message log before any follow-up.":"Delivery unconfirmed. Ask the desk to check the message log."}</p>}</section>}
    {visit.linked && visit.program_key!=="small_business_ez_term" && <div className="fieldProgress" aria-label="Saved applicant progress"><h3>Saved application progress</h3>{[["verification","Contact verification"],["business","Business details"],["pin","Private access"],["banking","Banking review"],["applicant","Applicant details"],["owners","Owner details"],["loan","Loan details"],["submitted","Submitted for review"]].map(([key,label]) => <p key={key}><span>{visit.progress.saved_steps?.includes(key) ? "✓" : "○"}</span>{label}<small>{visit.progress.saved_steps?.includes(key) ? "Saved" : "Pending"}</small></p>)}<p className="fieldMuted">Saved milestones are not loan approval. Supporting document and identity requirements remain on the applicant’s secure file.</p></div>}
    {!visit.linked && visit.status!=="archived" && url && <ApplicationDelivery key={visit.id} id={visit.id} es={visit.locale==="es"}/>}
    {!visit.submitted_at && visit.status!=="archived" && <div className="fieldHandoffCard"><Smartphone size={25} /><h3>Continue on their phone</h3>
      <p>Give the applicant this link. Help them complete the business and loan fields on their phone. They verify, choose whether to share progress and complete private steps themselves.</p>
      {url ? <><label className="fieldLinkLabel">Applicant link<input className="field" readOnly value={url} onFocus={e => e.target.select()} /></label><button className="btn pri" type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setCopyError(false); } catch { setCopyError(true); } }}><Copy size={18} />{copied ? "Link copied" : "Copy applicant link"}</button>{copyError && <p role="alert">Select the link above and copy it from your phone’s menu.</p>}<p role="status" className="fieldMuted">{copied ? "Link copied." : "This link opens the application; it cannot open saved private answers."}</p></> : <p role="alert">The application link could not be verified. Ask the desk to review this visit.</p>}
    </div>}
    {!visit.submitted_at && <div className="fieldHandoffSteps"><div><span>01</span><p><b>Verify & save</b>The applicant verifies their contact and creates their own secure access.</p></div><div><span>02</span><p><b>Complete privately</b>Banking, identity, documents and authorizations stay in the protected application.</p></div><div><span>03</span><p><b>Review & follow up</b>{visitAction(visit)}. The desk reviews the same application record.</p></div></div>}
    <p className="fieldPrivacy"><ShieldCheck size={19} />Returning applicants use “Resume application” and verify access. This link never bypasses that check.</p>
    <Link className="btn" href={visit.prospect_url}>Open follow-up <ArrowUpRight size={17} /></Link>
    {onDone && <button type="button" className="btn pri" onClick={onDone}>Back to my day</button>}
  </section>;
}
