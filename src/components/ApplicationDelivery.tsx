"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { Mail, MessageSquare } from "lucide-react";
import { api } from "@/lib/api";

type Option = {channel:"sms"|"email";status:string;recipient:string;disclosure:string};
type Consent = {version:string;channels:Option[]};

export default function ApplicationDelivery({id,es}:{id:string;es:boolean}) {
  const {userId,getToken}=useAuth();
  const route="/dealer-os/field-desk/applications/"+id+"/delivery";
  const choices=useQuery({
    queryKey:["link-options",userId,id],
    queryFn:async()=>api<Consent>(route,{authToken:(await getToken())??undefined}),retry:false
  });
  const [permission,setPermission]=useState<Record<string,boolean>>({});
  const [states,setStates]=useState<Record<string,string>>({});
  async function send(channel:Option["channel"]){
    if(!permission[channel] || states[channel] || !choices.data)return;
    setStates(s=>({...s,[channel]:"sending"}));
    try{
      const result=await api<{status:string}>(route,{method:"POST",authToken:(await getToken())??undefined,
        body:JSON.stringify({channel,applicant_opt_in:true,disclosure_version:choices.data.version})});
      setStates(s=>({...s,[channel]:result.status}));
    }catch{
      setStates(s=>({...s,[channel]:"needs_review"}));
    }
    setPermission(s=>({...s,[channel]:false}));
  }
  return <section className="bookConsent" aria-label="Application delivery">
    <h3>{es?"Enviar el enlace de solicitud":"Send application link"}</h3>
    <p>{es?"El solicitante elige cada opción en persona. No se requiere para solicitar.":"Let the applicant choose each channel in person. Both are optional."}</p>
    {choices.isError?<p role="alert">Link delivery unavailable. <button className="btn" onClick={()=>void choices.refetch()}>Retry</button></p>:choices.isPending?<p>Checking contact…</p>:
      choices.data.channels.map(item=>{
        const sms=item.channel==="sms";
        const state=states[item.channel]||item.status;
        return <div className="bookChannel" key={item.channel}>
          <strong>{sms?<MessageSquare size={18}/>:<Mail size={18}/>}{sms?"SMS":"Email"} · {item.recipient}</strong>
          {state==="available"?<>
            <label className="bookCheck"><input type="checkbox" aria-label={sms?"SMS opt-in":"Email opt-in"} checked={!!permission[item.channel]} onChange={e=>setPermission({...permission,[item.channel]:e.target.checked})}/><span>{item.disclosure}</span></label>
            <button type="button" className="btn pri" disabled={!permission[item.channel]} onClick={()=>void send(item.channel)}>{sms?(es?"Enviar enlace por SMS":"Text application link"):(es?"Enviar enlace por correo":"Email application link")}</button>
          </>:<p role="status">{state==="accepted"?(es?"Aceptado para envío.":"Accepted for delivery."):state==="sending"?(es?"Enviando…":"Sending…"):state==="blocked"?(es?"Revise el contacto y los permisos.":"Check contact details and permissions."):(es?"Envío sin confirmar. Consulte el registro.":"Delivery unconfirmed. Check the message log before following up.")}</p>}
        </div>;
      })}
  </section>;
}
