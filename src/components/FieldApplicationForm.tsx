"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, ShieldCheck, Smartphone, Wallet, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { EZ_TERM, ULTRAFLEX, type FieldVisit } from "@/lib/fieldDesk";
import FieldHandoff from "./FieldHandoff";

export default function FieldApplicationForm({ onClose, program, setProgram }: { onClose: () => void; program:string; setProgram:(program:string)=>void }) {
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const [step, setStep] = useState(1);

  const [form, setForm] = useState({ business_name: "", city:"", contact_name: "", email: "", phone: "", amount: "100000", goal: "working_capital", locale: "en", campaign: "", referral: "" });
  const [permission, setPermission] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<FieldVisit | null>(null);
  const [person, setPerson] = useState<{id:string;email?:string;phone?:string}>();
  const [prospectId, setProspectId] = useState<string>();
  const [prospectBlocked, setProspectBlocked] = useState(false);
  const requestId = useRef<string>();
  const locked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const full = program === EZ_TERM;
  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => {
    const params=new URLSearchParams(location.search);
    const id=params.get("prospect");
    const contact=params.get("contact");
    if(contact && /^[0-9a-f-]{36}$/i.test(contact)){
      setBusy(true);setProspectBlocked(true);
      void getToken().then(token=>api<{id:string;name:string;company:string;city:string;email:string;phone:string;can_start:boolean}>("/dealer-os/field-desk/contacts/"+contact,{authToken:token??undefined})).then(p=>{
        if(!p.can_start)throw new Error("Contact unavailable.");
        setPerson(p);setProspectId(id||undefined);setProspectBlocked(false);
        setForm(f=>({...f,business_name:p.company||"",contact_name:p.name,email:p.email||"",phone:p.phone||"",city:p.city||""}));
      }).catch(e=>setError(e instanceof Error?e.message:"Contact unavailable.")).finally(()=>setBusy(false));
      return;
    }
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return;
    setBusy(true); setProspectBlocked(true);
    void getToken().then(token => api<{ business_name: string; contact_name: string; email: string; phone: string; lead_type: string }>(`/dealer-os/prospects/${id}`, { authToken: token ?? undefined }))
      .then(p => {
        if (p.lead_type !== "main_street") throw new Error("Open the existing file for this business type.");
        setProspectId(id);
        setProspectBlocked(false);
        setForm(f => ({ ...f, business_name: p.business_name, contact_name: p.contact_name, email: p.email, phone: p.phone }));
      }).catch(e => setError(e instanceof Error ? e.message : "Could not load the prospect."))
      .finally(() => setBusy(false));
  }, [getToken]);
  const set = (key: keyof typeof form, value: string) => { setForm(f => ({ ...f, [key]: value })); setError(""); };
  async function save() {
    if (locked.current || prospectBlocked) return;
    locked.current = true; setBusy(true); setError("");
    requestId.current ??= crypto.randomUUID();
    try {
      const row = await api<FieldVisit>("/dealer-os/field-desk/applications", { method: "POST", authToken: (await getToken()) ?? undefined,
        body: JSON.stringify({ ...form, contact_id:person?.id, city:form.city||null, amount: Number(form.amount), campaign: form.campaign || null, referral: form.referral || null,
          program_key: program, request_id: requestId.current, prospect_id: prospectId, permission_to_record: permission }) });
      setSaved(row);
      await Promise.all([qc.invalidateQueries({queryKey:["book"]}),qc.invalidateQueries({ queryKey: ["field-visits"] }), qc.invalidateQueries({ queryKey: ["prospects"] })]);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save. Your entries are still here; try again."); }
    finally { locked.current = false; setBusy(false); }
  }
  if (saved) return <FieldHandoff visit={saved} onDone={onClose} />;
  return <div className="fieldCapture">
    <div className="fieldCaptureIntro">
      <span className="fieldEyebrow"><span className="fieldLiveDot" /> FIELD APPLICATION</span>
      <h2>{full ? "A fuller picture." : "Contact and funding request"}</h2>
      <p>{full ? "EZ Term uses the existing full-review path. The applicant provides their details and the desk coordinates the full document package." : "You can help with the application on the applicant’s device."}</p>
      <div className="fieldProduct"><Wallet size={22} /><div><strong>{full ? "EZ Term Loan" : "UltraFlex Term Loan"}</strong><span>{full ? "$50K–$500K · 3–5 years" : "$50K–$250K · 24 months"}</span></div></div>
      {!full && <p className="fieldTerms">15–24% annual simple interest, not APR. Borrower-paid origination 2.5–4%. Terms vary. Funding may be possible within 24 business hours after approval and completed requirements; timing is not guaranteed.</p>}
      <div className="fieldPrivacy"><ShieldCheck size={19} /><span>Identity, banking, documents and authorizations stay with the applicant.</span></div>
    </div>
    <form className="fieldCaptureForm" onSubmit={e => { e.preventDefault(); if (step === 1) { setStep(2); setError(""); } else void save(); }}>
      <ol className="fieldStepTrack" aria-label="Visit steps">
        <li aria-current={step === 1 ? "step" : undefined}><span>{step > 1 ? <Check size={14} /> : "1"}</span>Contact</li>
        <li aria-current={step === 2 ? "step" : undefined}><span>2</span>Funding goal</li>
        <li><span>3</span>Handoff</li>
      </ol>
      <h3 tabIndex={-1} ref={heading}>{step === 1 ? "Who are you meeting?" : "What would help them grow?"}</h3>
      <p className="fieldMuted">{step === 1 ? "Saving this application also saves the contact." : "Capture the request. The applicant confirms it in their application."}</p>
      {step === 1 ? <fieldset disabled={busy || prospectBlocked} className="fieldFields">
        <label>Business name<input className="field" readOnly={!!prospectId} autoComplete="organization" required minLength={2} maxLength={180} value={form.business_name} onChange={e => set("business_name", e.target.value)} /></label>
        <label>Contact’s real name<input className="field" readOnly={!!person||!!prospectId} autoComplete="name" required minLength={2} maxLength={160} value={form.contact_name} onChange={e => set("contact_name", e.target.value)} /></label>
        <label>Email<input className="field" type="email" readOnly={!!person?.email||!!prospectId} autoComplete="email" inputMode="email" required value={form.email} onChange={e => set("email", e.target.value)} /></label>
        <label>City <small>Optional</small><input className="field" autoComplete="address-level2" value={form.city} readOnly={!!prospectId||!!person} maxLength={120} onChange={e=>set("city",e.target.value)} /></label>
        <label>Mobile phone<input className="field" type="tel" readOnly={!!person?.phone||!!prospectId} autoComplete="tel" inputMode="tel" required minLength={10} maxLength={30} value={form.phone} onChange={e => set("phone", e.target.value)} /></label>
        <label className="fieldPermission"><input type="checkbox" required checked={permission} onChange={e => setPermission(e.target.checked)} /><span>They agreed that I may record these details for their financing request.<small>They can choose an SMS or email link after saving. Separate permission is needed for marketing.</small></span></label>
      </fieldset> : <fieldset disabled={busy} className="fieldFields">
        <label>Amount requested <span className="fieldMuted">USD</span><input className="field fieldAmount" type="number" inputMode="numeric" required min={50000} max={full ? 500000 : 250000} step={1000} value={form.amount} onChange={e => set("amount", e.target.value)} /></label>
        <div className="fieldAmountChoices">{[50000,100000,150000,250000].map(amount => <button key={amount} type="button" className={Number(form.amount) === amount ? "on" : ""} onClick={() => set("amount", String(amount))}>${amount / 1000}K</button>)}</div>
        <label>What will the funds support?<select className="field" value={form.goal} onChange={e => set("goal", e.target.value)}><option value="working_capital">Working capital</option><option value="equipment">Equipment</option><option value="debt_refinance">Business debt refinance</option><option value="other">Discuss with the team</option></select></label>
        <label>Applicant’s language<select className="field" value={form.locale} onChange={e => set("locale", e.target.value)}><option value="en">English</option><option value="es">Español</option></select></label>
        <details className="fieldDetails"><summary>Campaign or referral</summary><label>Field campaign<input className="field" maxLength={120} value={form.campaign} onChange={e => set("campaign", e.target.value)} /></label><label>Referral reference<input className="field" maxLength={120} value={form.referral} onChange={e => set("referral", e.target.value)} /></label><p className="fieldMuted">Keep names or contact details out of these references.</p></details>
        <div className="fieldPrivacy"><Smartphone size={20} /><span>Next, the applicant can opt in to an SMS or email link. Saving sends nothing.</span></div>
      </fieldset>}
      {error && <div className="fieldError" role="alert">{error}<a href="/marketing">Find an existing lead →</a></div>}
      <div className="fieldFormActions">{step > 1 && <button type="button" className="btn" disabled={busy} onClick={() => setStep(1)}><ArrowLeft size={17} /> Back</button>}<button type="submit" className="btn pri" disabled={busy}>{busy ? "Saving…" : step === 1 ? "Continue" : "Save & prepare handoff"}{step === 1 ? <ArrowRight size={18} /> : <CheckCircle2 size={18} />}</button></div>
      {step === 1 && <details className="fieldAlternative"><summary>Need a full application?</summary><p>UltraFlex starts with minimum documents. Additional requirements may follow review. EZ Term uses the full-review and document workflow.</p><button type="button" className="btn" onClick={() => { setProgram(full ? ULTRAFLEX : EZ_TERM); requestId.current = undefined; }}>{full ? "Return to UltraFlex" : "Use EZ Term full application"}</button></details>}
    </form>
  </div>;
}
