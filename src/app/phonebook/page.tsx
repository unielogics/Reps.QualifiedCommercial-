"use client";

import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronRight, Mail, MapPin, Phone, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { stamp, useVisits, VisitRows } from "@/components/FieldVisits";
import { api } from "@/lib/api";

const endpoint = "/dealer-os/field-desk/contacts";
type Person = { id:string; name:string; phone:string|null; email:string|null; company:string|null; city:string|null; created_at:string };
type Detail = Person & { can_start:boolean; files:{id:string;name:string;status:string;updated_at:string}[]; prospects:{id:string;name:string;converted:boolean}[] };
function Avatar({name}:{name:string}) {
  return <span aria-hidden className={"bookAvatar tint"+name.charCodeAt(0)%4}>{name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase()}</span>;
}
function Back(){
  return <Link className="bookBack" href="/phonebook"><ArrowLeft size={18}/> Contacts</Link>;
}
function NewContact(){
  const router=useRouter();
  const qc=useQueryClient();
  const {getToken}=useAuth();
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(saving)return;
    const data=new FormData(event.currentTarget);
    setSaving(true);setError("");
    try{
      const saved=await api<Person>(endpoint,{method:"POST",authToken:(await getToken())??undefined,
        body:JSON.stringify({name:data.get("name"),phone:data.get("phone"),company:data.get("company"),
          city:data.get("city")||null,email:data.get("email")||null,permission_to_record:data.has("permission")})});
      await qc.invalidateQueries({queryKey:["book"]});
      router.replace("/phonebook?person="+saved.id);
    }catch(e){setError(e instanceof Error?e.message:"Could not save. Please retry.");setSaving(false);}
  }
  return <section className="bookPage bookNarrow"><Back/><h1>New contact</h1>
    <form className="bookForm" onSubmit={submit}>
      <label>Full name<input autoFocus className="field" name="name" autoComplete="name" required minLength={2} maxLength={160}/></label>
      <label>Mobile phone<input className="field" type="tel" name="phone" autoComplete="tel" required /></label>
      <label>Business name<input className="field" name="company" autoComplete="organization" required minLength={2} maxLength={180}/></label>
      <label>City <small>Optional</small><input className="field" name="city" autoComplete="address-level2" maxLength={120}/></label>
      <label>Email <small>Optional until application</small><input className="field" name="email" type="email" autoComplete="email" maxLength={254}/></label>
      <label className="bookCheck"><input type="checkbox" name="permission" required/><span>I have permission to save these contact details. This does not authorize messages.</span></label>
      {error&&<p className="fieldError" role="alert">{error}</p>}
      <button className="bookPrimary" disabled={saving}>{saving?"Saving…":"Save contact"}</button>
    </form></section>;
}
function Contact({id}:{id:string}){
  const {getToken,userId}=useAuth();
  const details=useQuery({queryKey:["book",userId,id],queryFn:async()=>api<Detail>(endpoint+"/"+encodeURIComponent(id),{authToken:(await getToken())??undefined})});
  const apps=useVisits("contact_id="+encodeURIComponent(id),details.isSuccess);
  const p=details.data;
  if(!p)return <section className="bookPage"><Back/>{details.isError?<div className="fieldError" role="alert">Contact unavailable. <button className="btn" onClick={()=>void details.refetch()}>Retry</button></div>:<p>Opening contact…</p>}</section>;
  const current=p.prospects.find(a=>!a.converted && a.name===p.company);
  const start="/?new=1&contact="+p.id+(current?"&prospect="+current.id:"");
  return <section className="bookPage bookNarrow"><Back/>
    <div className="bookPerson"><Avatar name={p.name}/><h1>{p.name}</h1><p>{p.company}</p>
      <div>{p.city&&<span><MapPin size={14}/>{p.city}</span>}<span>Added {stamp(p.created_at)}</span></div>
    </div>
    <div className="bookList">
      {p.phone&&<div className="bookLine"><Phone size={18}/><span>{p.phone}</span></div>}
      {p.email&&<div className="bookLine"><Mail size={18}/><span>{p.email}</span></div>}
    </div>
    {p.can_start?<Link className="bookPrimary" href={start}><Plus size={20}/>New application</Link>:<p className="bookEmpty">Ask the assigned representative to start an application.</p>}
    <div className="bookSection"><h2>Applications</h2></div>
    <VisitRows query={apps} empty={p.files.length?"No shared Field Desk applications.":"No applications yet."}/>
    {!!p.files.length&&<div className="bookList">{p.files.map(f=><Link className="bookLine" key={f.id} href={"/applications/"+f.id}><span><b>{f.name}</b><small>{f.status} · {stamp(f.updated_at)}</small></span><ChevronRight/></Link>)}</div>}
    {p.prospects.map(a=><Link key={a.id} className="bookLoad" href={"/marketing/prospects/"+a.id}>Follow-up · {a.name} <ChevronRight size={17}/></Link>)}
  </section>;
}
function People(){
  const {getToken,userId}=useAuth();
  const [search,setSearch]=useState("");
  const [key,setKey]=useState("");
  useEffect(()=>{const timer=setTimeout(()=>setKey(search.trim()),220);return()=>clearTimeout(timer);},[search]);
  const query=useInfiniteQuery({queryKey:["book",userId,"directory",key],initialPageParam:0,
    queryFn:async({pageParam})=>api<{items:Person[];more:boolean}>(endpoint+"?"+new URLSearchParams({q:key,offset:String(pageParam)}),{authToken:(await getToken())??undefined}),
    getNextPageParam:(last,pages)=>last.more?pages.length*50:undefined});
  const people=query.data?.pages.flatMap(page=>page.items)??[];
  const letter=(p:Person)=>p.name.trim().slice(0,1).toUpperCase();
  return <section className="bookPage bookDirectory">
    <header className="bookBetween"><h1>Contacts</h1><Link href="/phonebook?add=1" aria-label="New contact" className="bookIcon"><Plus size={24}/></Link></header>
    <label className="bookSearch"><Search size={18}/><input type="search" aria-label="Search contacts" placeholder="Name, business, phone or city" value={search} onChange={e=>setSearch(e.target.value)} maxLength={160}/></label>
    {query.isPending?<p className="bookEmpty">Loading contacts…</p>:query.isError?<p role="alert" className="fieldError">Could not load contacts. <button className="btn" onClick={()=>void query.refetch()}>Retry</button></p>:!people.length?<div className="bookEmpty">{key?"No matching contacts.":"Add your first contact using the plus button."}</div>:
      <div className="bookList">{people.map((p,i)=><div key={p.id}>
        {(!i||letter(people[i-1])!==letter(p))&&<h2 className="bookLetter">{letter(p)}</h2>}
        <Link className="bookLine" href={"/phonebook?person="+p.id}><Avatar name={p.name}/><span><b>{p.name}</b><small>{[p.company,p.city].filter(Boolean).join(" · ")||p.phone}</small><small>Added {stamp(p.created_at)}</small></span><ChevronRight size={17}/></Link>
      </div>)}
      {query.hasNextPage&&<button className="bookLoad" disabled={query.isFetchingNextPage} onClick={()=>void query.fetchNextPage()}>More contacts</button>}</div>}
  </section>;
}
export default function Phonebook(){
  const params=useSearchParams();
  const id=params.get("person");
  return params.get("add")==="1"?<NewContact/>:id?<Contact key={id} id={id}/>:<People/>;
}
