"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Clock3, Mail, MessageSquare } from "lucide-react";
import { api } from "@/lib/api";

type Option = {channel:"sms"|"email";status:string;recipient:string;disclosure:string};
type Consent = {version:string;channels:Option[]};

function DeliveryStatus({state,es}:{state:string;es:boolean}){
  const delivered=state==="delivered";
  const pending=["accepted","pending","sending","waiting","sent"].includes(state);
  const Icon=delivered?CheckCircle2:pending?Clock3:AlertCircle;
  const message=delivered?(es?"Entregado":"Delivered")
    :state==="sending"?(es?"Enviando…":"Sending…")
    :state==="accepted"?(es?"Enviado al proveedor. Esperando confirmación.":"Accepted for delivery. Awaiting confirmation.")
    :state==="waiting"?(es?"Aún no se envió. Esperaremos hasta 5 minutos por la conexión. No vuelva a enviar.":"Waiting for a connection. We’ll try for up to 5 minutes. Do not resend.")
    :state==="sent"?(es?"SMS enviado. El operador aún no ha confirmado la entrega.":"Text sent. Waiting for carrier confirmation.")
    :state==="expired"?(es?"No se envió en 5 minutos. Comparta el enlace manualmente.":"Not sent within 5 minutes. Share the link manually.")
    :state==="pending"?(es?"Confirmación pendiente. No vuelva a enviar.":"Confirmation pending. Do not resend.")
    :state==="blocked"?(es?"Envío bloqueado. Revise el contacto y los permisos.":"Blocked. Check contact details and permissions.")
    :state==="failed"?(es?"Error de entrega. Revise el registro de mensajes.":"Delivery failed. Check the message log.")
    :(es?"Entrega sin confirmar. Revise el registro antes de continuar.":"Delivery unconfirmed. Check the message log before following up.");
  return <p role="status"><Icon aria-hidden size={18}/>{message}</p>
}

export default function ApplicationDelivery({id,es}:{id:string;es:boolean}) {
  const {userId,getToken}=useAuth();
  const route="/dealer-os/field-desk/applications/"+id+"/delivery";
  const [started,setStarted]=useState(()=>Date.now());
  const choices=useQuery({
    queryKey:["link-options",userId,id],
    queryFn:async()=>api<Consent>(route,{authToken:(await getToken())??undefined}),retry:false,
    refetchInterval:query=>query.state.data?.channels.some(c=>["waiting","accepted","pending","sent"].includes(c.status))?(Date.now()-started<360000?10000:60000):false,
  });
  const [permission,setPermission]=useState<Record<string,boolean>>({});
  const [states,setStates]=useState<Record<string,string>>({});
  async function send(channel:Option["channel"]){
    if(!permission[channel] || states[channel] || !choices.data)return;
    setStarted(Date.now());
    setStates(s=>({...s,[channel]:"sending"}));
    try{
      const result=await api<{status:string}>(route,{method:"POST",authToken:(await getToken())??undefined,
        body:JSON.stringify({channel,applicant_opt_in:true,disclosure_version:choices.data.version})});
      setStates(s=>({...s,[channel]:result.status}));
    }catch{
      setStates(s=>({...s,[channel]:"needs_review"}));
    }
    setPermission(s=>({...s,[channel]:false}));
    void choices.refetch();
  }
  return <section className="bookConsent" aria-label="Application delivery">
    <h3>{es?"Enviar el enlace de solicitud":"Send application link"}</h3>
    <p>{es?"Ambas opciones incluyen el enlace. El SMS también incluye sus datos de contacto. El solicitante elige cada opción.":"Both options include the application link. Texts also include your rep contact details. Ask the applicant to choose each channel."}</p>
    {choices.isError&&!choices.data?<p role="alert">Link delivery unavailable. <button className="btn" onClick={()=>void choices.refetch()}>Retry</button></p>:choices.isPending?<p>Checking contact…</p>:
      choices.data.channels.map(item=>{
        const sms=item.channel==="sms";
        const state=item.status==="available" ? states[item.channel]||item.status : item.status;
        const tone=state==="available"?"ready":state==="delivered"?"success":
          ["accepted","pending","sending","waiting","sent"].includes(state)?"pending":"error";
        return <div className="bookChannel" data-tone={tone} key={item.channel}>
          <strong>{sms?<MessageSquare size={18}/>:<Mail size={18}/>}{sms?"SMS":"Email"} · {item.recipient}</strong>
          {state==="available"?<>
            <label className="bookCheck"><input type="checkbox" aria-label={sms?"SMS opt-in":"Email opt-in"} checked={!!permission[item.channel]} onChange={e=>setPermission({...permission,[item.channel]:e.target.checked})}/><span>{item.disclosure}</span></label>
            <button type="button" className="btn pri" disabled={!permission[item.channel]} onClick={()=>void send(item.channel)}>{sms?(es?"Enviar enlace por SMS":"Text application link"):(es?"Enviar enlace por correo":"Email application link")}</button>
          </>:<DeliveryStatus state={state} es={es}/>}
          {["accepted","pending","needs_review","waiting","sent"].includes(state)&&<button type="button" className="btn" disabled={choices.isFetching} onClick={()=>void choices.refetch()}>{es?"Actualizar estado":"Refresh status"}</button>}
        </div>;
      })}
  </section>;
}
