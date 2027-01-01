"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import useBusiness from "./useBusiness";
import useFleetTelemetry from "../command-center/useFleetTelemetry";
import {dailyPriorities,PRIORITY_CATEGORIES,PRIORITY_LEVELS} from "../../lib/business/priorities";
import {localInput} from "../../lib/business/schedule";
const className=level=>level==="Urgent"?"prio-urgent":level==="Attention"?"prio-attention":"prio-plan";
const dateLabel=now=>new Date(now).toLocaleDateString("en-US",{timeZone:"America/Chicago",weekday:"long",month:"long",day:"numeric",year:"numeric"});
const metrics=rows=>PRIORITY_LEVELS.map(l=>[l,rows.filter(r=>r.level===l).length]);
function PriorityBadge({level}){return <span className={"prio-badge "+className(level)}>{level}</span>;}
function TelemetryNote({telemetry:t}){return <p className="cc-muted prio-telemetry">{t.status==="loading"?"Checking authorized printer snapshot…":t.status==="loaded"?"Printer conditions use received snapshot and freshness only.":t.status==="empty"?"No printer snapshot received in this environment.":"Printer telemetry unavailable; saved business priorities remain usable."}</p>;}
export function PrioritySnapshot({telemetry}){
  const {data,error,loading,refresh}=useBusiness();
  const rows=useMemo(()=>data?dailyPriorities(data,telemetry,telemetry.now):[],[data,telemetry.snapshot,telemetry.status,telemetry.now]);
  const top=rows.filter(a=>!a.reviewed).slice(0,5);
  return <section className="cc-panel prio-snapshot"><div className="cc-section-heading"><div><h2>Daily priorities</h2><p>{dateLabel(telemetry.now)} · Central Time</p></div><Link href="/admin/priorities" className="cc-button cc-primary">Open priority center</Link></div>{error?<div className="cc-notice">{error} <button className="cc-button" onClick={refresh}>Refresh</button></div>:loading||!data?<p>Loading saved priorities…</p>:<>
  <div className="prio-metrics">{metrics(rows).map(([l,n])=><div key={l} className={"prio-metric "+className(l)}><strong>{n}</strong><span>{l}</span></div>)}<div className="prio-metric prio-reviewed"><strong>{rows.filter(r=>r.reviewed).length}</strong><span>Reviewed today</span></div></div>
  {top.length?<div className="prio-mini-list">{top.map(a=><div className="prio-mini" key={a.id}><PriorityBadge level={a.level}/><div><strong>{a.title}</strong><small>{a.detail}</small></div><Link className="cc-button" href={a.href}>{a.action}</Link></div>)}</div>:<p className="cc-muted">{rows.length?"All current reviewable conditions are reviewed for today. They remain open until resolved.":"No priority conditions detected in available records."}</p>}
  <TelemetryNote telemetry={telemetry}/></>}</section>;
}
function AlertCard({a,review,busy}){
  return <article className={"prio-card "+className(a.level)+(a.reviewed?" prio-is-reviewed":"")}><div className="prio-card-top"><PriorityBadge level={a.level}/><span className="cc-muted">{a.category}</span>{a.reviewed&&<span className="prio-reviewed-label">Reviewed today</span>}</div><h3>{a.title}</h3><p>{a.detail}</p><div className="cc-actions"><Link className="cc-button cc-primary" href={a.href}>{a.action}</Link>{a.reviewable?<button className="cc-button" disabled={busy} onClick={()=>review(a)}>{a.reviewed?"Undo review":"Mark reviewed today"}</button>:<span className="cc-muted prio-live-label">Read-only snapshot</span>}</div></article>;
}
export default function PriorityWorkspace(){
  const state=useBusiness(),telemetry=useFleetTelemetry(),data=state.data;
  const [category,setCategory]=useState("All"),[level,setLevel]=useState("All"),[reviewFilter,setReviewFilter]=useState("All"),[search,setSearch]=useState(""),[notice,setNotice]=useState("");
  const rows=useMemo(()=>data?dailyPriorities(data,telemetry,telemetry.now):[],[data,telemetry.snapshot,telemetry.status,telemetry.now]);
  const shown=rows.filter(a=>(category==="All"||a.category===category)&&(level==="All"||a.level===level)&&(reviewFilter==="All"||reviewFilter==="Unreviewed"&&!a.reviewed||reviewFilter==="Reviewed"&&a.reviewed)&&[a.title,a.detail,a.category].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const review=async a=>{setNotice("");if(await state.mutate("priority.review",{id:a.id,signature:a.signature,reviewed:!a.reviewed}))setNotice(a.reviewed?"Review removed.":"Reviewed for today. Source record is unchanged.");};
  return <main className="cc-overview biz-workspace"><div className="cc-page-head"><div><h1>Daily priorities</h1><p>{dateLabel(telemetry.now)} · Review what needs attention before starting work.</p></div><div className="cc-actions"><button className="cc-button" disabled={state.busy||state.loading||telemetry.refreshing} onClick={()=>{state.refresh();telemetry.refresh();}}>Refresh records &amp; printer readings</button></div></div>
  <div className="biz-workspace-notice">Rule-based alerts from saved records and read-only printer snapshots · no automatic orders, payments, notifications or printer commands</div>
  {state.error&&<div role="alert" className="cc-notice">{state.error}</div>}{notice&&<div role="status" className="biz-success">{notice}</div>}
  {!data?<section className="cc-panel">{state.loading?"Loading saved business records…":"Priority records unavailable. No all-clear status is assumed."}</section>:<>
  <div className="prio-metrics">{metrics(rows).map(([l,n])=><div key={l} className={"prio-metric "+className(l)}><strong>{n}</strong><span>{l}</span></div>)}<div className="prio-metric prio-reviewed"><strong>{rows.filter(r=>r.reviewed).length}</strong><span>Reviewed today</span></div></div>
  <section className="cc-panel"><div className="cc-section-heading"><div><h2>Action list</h2><p>Most urgent first · {shown.length} of {rows.length} conditions</p></div><button className="cc-button" onClick={()=>{setCategory("All");setLevel("All");setReviewFilter("All");setSearch("");}}>Reset filters</button></div>
  <div className="prio-filters"><label className="biz-field"><span>Category</span><select value={category} onChange={e=>setCategory(e.target.value)}>{["All",...PRIORITY_CATEGORIES].map(c=><option key={c}>{c}</option>)}</select></label><label className="biz-field"><span>Priority</span><select value={level} onChange={e=>setLevel(e.target.value)}>{["All",...PRIORITY_LEVELS].map(x=><option key={x}>{x}</option>)}</select></label><label className="biz-field"><span>Review status</span><select value={reviewFilter} onChange={e=>setReviewFilter(e.target.value)}>{["All","Unreviewed","Reviewed"].map(x=><option key={x}>{x}</option>)}</select></label><label className="biz-field"><span>Search</span><input type="search" placeholder="Order, material, printer…" value={search} onChange={e=>setSearch(e.target.value)}/></label></div>
  <p className="cc-muted">Reviewing an alert does not resolve it. It stays visible by default, resets on the next Central Time day or if the condition changes, and disappears when the source condition is resolved.</p>
  <TelemetryNote telemetry={telemetry}/>
  {!shown.length?<div className="biz-empty">{rows.length?"No priorities match your filters.":"No priority conditions detected in available records. This is not a guarantee of printer health."}</div>:<div className="prio-grid">{shown.map(a=><AlertCard key={a.id} a={a} review={review} busy={state.busy}/>)}</div>}</section>
  <section className="cc-panel biz-section"><h2>How priorities are determined</h2><div className="prio-rules"><div><strong>Urgent</strong><p>Rush or due/overdue orders, past planned job finish or deadline conflict, due/overdue maintenance, fresh reported printer error.</p></div><div><strong>Attention</strong><p>Near deadlines (3 days), ready-for-pickup orders, unassigned near-deadline work, past planned starts, unpaid ready/completed orders, empty stock lots, upcoming maintenance, today's, rush or past planned events, unavailable or paused printer readings.</p></div><div><strong>Plan ahead</strong><p>Other outstanding balances, unassigned queued/printing orders, low stock, missing maintenance meter, upcoming calendar events (3 days), unconverted quotes (7 days), printer name mapping.</p></div></div><p className="cc-muted">Rules use recorded dates and amounts, not inferred due payments, stock demand, actual completion, or future printer availability. Empty spool records are review prompts, not purchasing instructions. No email/SMS/push alerts.</p></section>
  </>}</main>;
}
