"use client";
import {useState} from "react";
import Link from "next/link";
import {mappedFleet,nameKey} from "../../lib/bridgeTelemetry";
import useBusiness from "../business/useBusiness";
import useFleetTelemetry from "./useFleetTelemetry";

const states={printing:"Printing",ready:"Ready",paused:"Paused","needs-attention":"Needs attention",unknown:"Unknown"};
const dt=v=>v?new Date(v).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}):"Not received";
const n=(v,s="")=>v==null?"—":Math.round(v)+s;
const duration=v=>v==null?"—":Math.floor(v/60)+"h "+Math.round(v%60)+"m";
function PrinterCard({printer,now}){
  const r=printer.reading,fresh=printer.health==="live";
  const badge=printer.ambiguous?"Ambiguous name":!printer.bridgeName?"Not mapped":!r?"No report":fresh?states[printer.operationalState]:printer.health==="stale"?"Stale":"Offline / last known";
  const remaining=fresh&&printer.operationalState==="printing"&&r?.remainingMinutes!=null?Math.max(0,r.remainingMinutes-(now-Date.parse(r.lastSeen))/60000):null;
  return <article className="cc-printer"><div className="cc-card-heading"><div><h3>{printer.name}</h3><span className="cc-muted">{printer.bridgeName?"Bridge: "+printer.bridgeName:"Planning slot · map exact Bridge name"}</span></div><span className={"cc-status "+(fresh?"cc-status-live":"cc-status-unknown")}>{badge}</span></div>
    <p className="cc-job">{r?.job||(fresh&&printer.operationalState==="ready"?"Reported ready":"No reported job")}</p>
    {r&&<p className="cc-muted cc-last-known">{fresh?"Reported":"Last reported"} {states[printer.operationalState]} · {dt(r.lastSeen)}</p>}
    <div className="cc-progress" role="progressbar" aria-label={fresh?"Reported progress":"Last known progress"} aria-valuemin={0} aria-valuemax={100} {...(r?.progress!=null?{"aria-valuenow":r.progress}:{})}><span style={{width:(r?.progress??0)+"%",background:fresh?undefined:"#aab6c5"}}/></div>
    <div className="cc-progress-label"><span>{r?.progress==null?"No progress data":Math.round(r.progress)+"% reported"}</span><span>{remaining!=null?"Est. remaining "+duration(remaining):r?.remainingMinutes!=null?"Last remaining "+duration(r.remainingMinutes):"—"}</span></div>
    <div className="cc-printer-metrics"><div><small>Nozzle</small><strong>{n(r?.nozzleTemperature,"°C")}</strong></div><div><small>Bed</small><strong>{n(r?.bedTemperature,"°C")}</strong></div><div><small>Layer</small><strong>{n(r?.currentLayer)} / {n(r?.totalLayers)}</strong></div></div>
    <div className="bridge-estimate"><span>Estimated finish</span><strong>{printer.finishAt?dt(printer.finishAt):"—"}</strong></div>
  </article>;
}
function MappingRow({slot,reported,save,busy}){
  const [name,setName]=useState(slot.bridgeName),duplicates=reported.filter(x=>nameKey(x.name)===nameKey(name)).length>1;
  return <form className="bridge-map-row" onSubmit={e=>{e.preventDefault();save(slot.id,name);}}><label className="biz-field"><span>{slot.name}</span><input value={name} onChange={e=>setName(e.target.value)} maxLength={120} placeholder="Exact reported printer name" list="bridge-reported-names" disabled={!slot.confirmed}/></label><button type="submit" className="cc-button" disabled={busy||!slot.confirmed||duplicates}>{name.trim()?"Save mapping":"Clear mapping"}</button>{!slot.confirmed&&<small>Confirm printer name in Production Schedule first.</small>}{duplicates&&<small className="sch-warning">Name is duplicated in the report.</small>}</form>;
}
export default function FleetPanel(props){const telemetry=useFleetTelemetry();return <FleetPanelWithTelemetry {...props} telemetry={telemetry}/>;}
export function FleetPanelWithTelemetry({detailed=false,telemetry:t}){
  const state=useBusiness();
  const [showMap,setShowMap]=useState(false),[message,setMessage]=useState("");
  const available=t.status==="loaded"||t.status==="empty";
  const {fleet,unmapped,fresh,printing,ready,mapped,cloudHealth}=mappedFleet(state.data,t.snapshot,t.now,available);
  const save=async(slotId,bridgeName)=>{setMessage("");if(await state.mutate("bridge.map",{slotId,bridgeName}))setMessage("Mapping saved. No printer connection or command was changed.");};
  const reported=t.snapshot?.printers??[];
  return <section className="cc-fleet" aria-label="Printer fleet">
    <div className="cc-stat-grid">{[["Mapped planning slots",state.data?mapped+" / 6":"—","Owner-confirmed mapping"],["Reporting fresh",available?fresh:"—","Fresh cloud and printer readings"],["Printing",available&&fresh?printing:"—","Fresh reports only"],["Reported ready",available&&fresh?ready:"—","Not a scheduling guarantee"]].map(([l,v,s])=><div className="cc-stat" key={l}><span>{l}</span><strong>{v}</strong><small>{s}</small></div>)}</div>
    <div className="cc-section-heading"><div><h2>Printer fleet</h2><p>{t.status==="loading"?"Checking Bridge storage…":available?"Cloud snapshot "+dt(t.snapshot?.receivedAt)+" · "+cloudHealth:"Telemetry unavailable"} · read-only</p></div><div className="cc-actions"><button className="cc-button" disabled={t.refreshing} onClick={t.refresh}>{t.refreshing?"Refreshing…":"Refresh"}</button><button className="cc-button" onClick={()=>setShowMap(!showMap)}>{showMap?"Close mappings":"Map printers"}</button>{!detailed&&<Link className="cc-button cc-primary" href="/admin/production">Production</Link>}</div></div>
    <div className="bridge-watch"><label className="biz-checkbox"><input type="checkbox" checked={t.watch} disabled={!available} onChange={e=>t.setWatch(e.target.checked)}/> Watch mode · refresh every 60 seconds while visible</label><span>{t.watch?"Watch mode on":"Manual refresh (default)"}</span></div>
    {t.error&&<div className="cc-notice" role="status">{t.error}{t.accountId&&<><p>In Vercel, set <code>JNC_OWNER_USER_ID</code> for Preview to your signed-in Clerk ID below and redeploy. This is an account identifier, not a password.</p><div className="bridge-owner-id"><code>{t.accountId}</code><button className="cc-button" onClick={async()=>{try{await navigator.clipboard.writeText(t.accountId);setMessage("Owner ID copied.");}catch{setMessage("Copy the visible ID manually.");}}}>Copy owner ID</button></div></>}</div>}
    {message&&<p role="status" className="biz-success">{message}</p>}
    {state.error&&<div className="cc-notice">{state.error} <button className="cc-button" onClick={state.refresh}>Refresh workspace</button></div>}
    {available&&!fresh&&<div className="cc-notice">{t.status==="empty"?"No Bridge snapshot has been received in this storage environment.":!mapped?"Map the reported names to your planning slots before displaying telemetry.":"No mapped printers have fresh cloud and printer readings. Last-known readings are not current printer status."} Do not restart Bridge until the optimized local publisher is verified.</div>}
    {available&&fresh>0&&fresh<6&&<p className="cc-muted">Only {fresh} of 6 planning slots have fresh readings. Others are unknown or stale.</p>}
    {showMap&&<section className="cc-panel biz-section"><h3>Map planning slots to Bridge names</h3><p className="cc-muted">Match the exact name reported by the existing Bridge. Names are case-insensitive; ambiguous or duplicate names never count as live. Rename planning labels in Scheduling. Mapping is read-only and does not register or start hardware.</p>
      <datalist id="bridge-reported-names">{[...new Set(reported.map(r=>r.name))].map(name=><option key={name} value={name}/>)}</datalist>
      {state.data?<div className="bridge-map-grid">{fleet.map(slot=><MappingRow key={slot.id+":"+slot.bridgeName} slot={slot} reported={reported} save={save} busy={state.busy}/>)}</div>:<p>Loading private planning slots…</p>}
      <p className="cc-muted">Reported names: {reported.length?reported.map(r=>r.name).join(" · "):"None received"}</p><Link className="cc-button" href="/admin/schedule">Configure planning names</Link></section>}
    <div className="cc-fleet-grid">{fleet.map(p=><PrinterCard key={p.id} printer={p} now={t.now}/>)}</div>
    {unmapped.length>0&&<section className="cc-panel biz-section"><h3>Unmapped Bridge reports ({unmapped.length})</h3><p className="cc-muted">These are reported identities, not additional registered printers. Confirm exact mapping first.</p><div className="cc-stock-list">{unmapped.map((r,i)=><div key={r.name+":"+i}><span>{r.name}</span><span>{dt(r.lastSeen)}</span></div>)}</div></section>}
    <p className="cc-muted bridge-foot">No live connection is assumed from planning or last-known data. Schedule and inventory remain manual; no printer control, automatic order completion or material deductions.</p>
  </section>;
}
