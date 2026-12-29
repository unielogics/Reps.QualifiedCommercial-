"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, FilePlus2, UserPlus, ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api";
import { programName, visitAction, type FieldVisit } from "@/lib/fieldDesk";
import { useMe } from "@/lib/useMe";

export function stamp(value:string) {
  return new Date(value).toLocaleString(undefined,{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});
}

export function useVisits(params:string,enabled=true) {
  const { getToken, userId } = useAuth();
  return useInfiniteQuery({queryKey:["field-visits",userId,params],enabled,initialPageParam:0,
    queryFn:async ({pageParam})=>api<{items:FieldVisit[];more?:boolean}>("/dealer-os/field-desk/applications?"+params+"&offset="+pageParam,{authToken:(await getToken())??undefined}),
    getNextPageParam:(last,pages)=>last.more?pages.length*100:undefined,refetchInterval:45_000});
}

export function VisitRows({query,limit,empty="No applications yet.",expanded=false}:{expanded?:boolean;query:ReturnType<typeof useVisits>;limit?:number;empty?:string}){
  if(query.isPending)return <p role="status" className="bookEmpty">Loading applications…</p>;
  if(query.isError)return <p className="fieldError" role="alert">Applications unavailable. <button className="btn" onClick={()=>void query.refetch()}>Retry</button></p>;
  const rows=query.data.pages.flatMap(page=>page.items);
  if(!rows.length)return <div className="bookEmpty">{empty}</div>;
  return <div className="bookList">
    {rows.slice(0,limit).map(row=><Link className="bookVisit" key={row.id} href={"/applications/field/"+row.id}>
      <div className="bookBetween"><h3>{row.business_name}</h3><b className="bookMoney">${row.amount.toLocaleString("en-US")}</b></div>
      <div className="bookSub">{row.contact_name} · {programName(row.program_key)}{row.city?" · "+row.city:""}</div>
      {expanded&&<div className="bookFacts">
        <span>Added <b>{stamp(row.created_at)}</b></span>
        <span>Purpose <b>{({working_capital:"Working capital",equipment:"Equipment",debt_refinance:"Refinance",other:"Other"} as Record<string,string>)[row.goal]||"Unspecified"}</b></span>
        <span>Follow-up <b>{row.follow_up_at?stamp(row.follow_up_at):"Unscheduled"}</b></span>
        <span>Progress <b>{row.submitted_at?"Submitted":row.linked?"Sharing active":"Awaiting applicant"}</b></span>
      </div>}
      <div className="bookBetween"><span className={"bookStatus "+(row.submitted_at?"done":row.linked?"open":"")}>{row.room_text==="requested"?"Send room link":visitAction(row)}</span>
      {(!expanded||row.submitted_at)?<time title={stamp(row.submitted_at||row.created_at)}>{row.submitted_at?"Submitted ":""}{new Date(row.submitted_at||row.created_at).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</time>:<span className="bookSub">{row.linked?"View progress":"Open link options"} →</span>}</div>
    </Link>)}
    {limit && (rows.length>limit||query.hasNextPage)?<Link className="bookLoad" href="/files?view=field">View all files <ArrowUpRight size={16}/></Link>:query.hasNextPage&&<button className="bookLoad" disabled={query.isFetchingNextPage} onClick={()=>void query.fetchNextPage()}>Show more</button>}
  </div>;
}

export default function FieldVisits({onStart,files,search}:{onStart:()=>void;files:boolean;search:string}){
  const {isRep,isTeam}=useMe();
  const [offset,setOffset]=useState(0);
  const now=new Date();
  const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset);
  const end=new Date(day);end.setDate(end.getDate()+1);
  const visits=useVisits(new URLSearchParams({q:search}).toString(),isRep||isTeam);
  const submitted=useVisits(new URLSearchParams({start:day.toISOString(),end:end.toISOString()}).toString(), !files&&(isRep||isTeam));
  const entries=submitted.data?.pages.flatMap(p=>p.items);
  const total=entries?.reduce((sum,item)=>sum+item.amount,0);
  if(files)return <section className="bookPage">
    <VisitRows expanded query={visits} empty={search?"No matching field applications.":"No field applications yet."}/>
  </section>;
  return <section className="bookPage">
    <header className="bookBetween"><div><p className="bookKicker">{offset===0?"Today":offset===-1?"Yesterday":"Daily activity"}</p>
      <h1>{day.toLocaleDateString(undefined,{weekday:"short",month:"long",day:"numeric"})}</h1></div>
      <div className="bookPager"><button aria-label="Previous day" onClick={()=>setOffset(offset-1)}><ChevronLeft/></button><button aria-label="Next day" disabled={offset===0} onClick={()=>setOffset(offset+1)}><ChevronRight/></button></div></header>
    <div className="bookMetrics">
      <div><span>Submitted</span><strong>{entries?entries.length+(submitted.hasNextPage?"+":""):"—"}</strong></div>
      <div><span>Field requests</span><strong>{total==null?"—":"$"+total.toLocaleString("en-US")+(submitted.hasNextPage?"+":"")}</strong></div>
    </div>
    <button className="bookPrimary" type="button" onClick={onStart}><FilePlus2 size={20}/>Start UltraFlex application<ArrowUpRight size={19}/></button>
    <div className="bookActions"><Link href="/phonebook?add=1"><UserPlus size={18}/>New contact</Link><Link href="/calendar"><CalendarDays size={18}/>Schedule</Link></div>
    <div className="bookColumns">
      <section><div className="bookSection"><h2>Submitted applications</h2></div>
      <VisitRows query={submitted} empty="No shared submissions for this day."/></section>
      <section><div className="bookSection"><h2>Recent field visits</h2><Link href="/files?view=field">All files</Link></div>
      <VisitRows query={visits} limit={4} empty="Save your first application to track its progress here."/></section>
    </div>
  </section>;
}
