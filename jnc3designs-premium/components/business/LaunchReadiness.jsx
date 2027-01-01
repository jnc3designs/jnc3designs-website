"use client";
import {useState} from "react";
import {estimateDailyOperations} from "../../lib/business/usage";
const endpoints=[["Business records","/api/admin/business"],["Printer telemetry","/api/bridge/printers"],["Readiness report","/api/admin/readiness"],["Signed backup export","/api/admin/signed-backup"]];
async function anonymousProbe(label,url){
  try{
    const r=await fetch(url,{credentials:"omit",cache:"no-store",redirect:"manual"});
    if(r.status===401||r.status===403){
      const body=await r.json().catch(()=>null);
      const expected=body?.error==="Sign in required."||body?.status==="signed_out";
      return {label,status:expected?"Denied by app":"Blocked; app denial not confirmed",kind:expected?"ok":"unknown",http:r.status};
    }
    if(r.body)void r.body.cancel().catch(()=>{});
    return {label,status:r.ok?"Unexpected successful response":"Inconclusive response",kind:r.ok?"bad":"unknown",http:r.status||null};
  }catch{return {label,status:"Unavailable",kind:"unknown",http:null};}
}
export default function LaunchReadiness({environment,configuration}){
  const [report,setReport]=useState(null),[probes,setProbes]=useState(null),[checking,setChecking]=useState(false),[probing,setProbing]=useState(false);
  const [inputs,setInputs]=useState({bridgeHours:24,watchHours:4,watchTabs:1,workspaceReads:25,mutations:20});
  const estimate=estimateDailyOperations({...inputs,production:environment==="Production"});
  async function check(){
    setChecking(true);setReport(null);
    try{
      const r=await fetch("/api/admin/readiness",{cache:"no-store"}),body=await r.json();
      if(!r.ok||!body.workspace)throw Error(body.error||"Storage check unavailable.");
      setReport(body);
    }catch(e){setReport({error:e.message||"Storage check unavailable."});}finally{setChecking(false);}
  }
  async function probe(){
    setProbing(true);setProbes(null);
    try{setProbes(await Promise.all(endpoints.map(([label,url])=>anonymousProbe(label,url))));}finally{setProbing(false);}
  }
  return <>
  <section className="cc-panel biz-section"><div className="cc-section-heading"><div><h2>Launch safety gate</h2><p>{environment} · {configuration.writesEnabled?"Business edits enabled":"Business edits locked"}</p></div><button className="cc-button cc-primary" disabled={checking} onClick={check}>{checking?"Checking storage…":"Check current workspace"}</button></div>
  <div className="cc-notice">{environment==="Production"?(configuration.writesEnabled?"Production edit gate is enabled. This is not evidence of launch approval.":"Production starts read-only until the owner explicitly approves activation and all production configuration prerequisites are present."):"Production will start with business writes locked. This preview remains editable; no production workspace is read or modified here."}</div>
  {report&&<div role="status" className={report.error||!report.workspace?.integrity||(environment==="Production"&&report.legacyWorkspace!=="absent")?"cc-notice":"biz-success"}>{report.error?<p>{report.error}</p>:<><strong>{report.workspace.exists?"Existing workspace key found":"No stored workspace key found"}</strong><p>Revision {report.workspace.revision} · {report.workspace.records} records · {report.workspace.integrity?"Structural checks passed":"Structural issues found"}</p><p>{report.workspace.exists?"Review any existing records before entering real data.":"No key in the current configured business store; this check did not create it."}</p>{environment==="Production"&&<p><strong>Legacy store, same owner scope:</strong> {report.legacyWorkspace==="absent"?"No key found. Review any other legacy owner accounts separately.":report.legacyWorkspace==="existing"?"Existing key found. Stop: writes and restore will be rejected.":"Not confirmed. Stop and investigate."}</p>}</>}</div>}
  <p className="cc-muted">This reads only the signed-in owner's current deployment scope. It does not inspect another environment, seed data, or write records. Production activation requires separately approved environment configuration, production Clerk keys and a configured backup signing key; restoration must be disabled.</p></section>
  <section className="cc-panel biz-section"><div className="cc-section-heading"><div><h2>Anonymous access smoke test</h2><p>Send four GET requests without session credentials. No records are displayed or changed.</p></div><button className="cc-button" disabled={probing} onClick={probe}>{probing?"Checking access…":"Test signed-out access"}</button></div>
  {probes&&<div role="status"><p className={probes.every(p=>p.kind==="ok")?"biz-success":"cc-notice"}>{probes.every(p=>p.kind==="ok")?"All four APIs rejected anonymous access":probes.some(p=>p.kind==="bad")?"Unexpected success — stop rollout and investigate":"One or more app-level denials not confirmed"}</p><ul>{probes.map(p=><li key={p.label}>{p.label}: {p.status}{p.http?" (HTTP "+p.http+")":""}</li>)}</ul></div>}
  <p className="cc-muted">A deployment protection response or redirect is inconclusive for app authorization. This is not a non-owner account test or a full security audit. Verify signed-out admin navigation separately.</p></section>
  <section className="cc-panel biz-section"><h2>Daily usage estimate</h2><p>Planning assumptions only, not metered usage or billing. Bridge publishing and visible-tab watch each use a one-minute interval; manual telemetry refreshes and other requests are not included.</p>
  <div className="release-counts">{[["bridgeHours","Bridge hours/day",24],["watchHours","Watch hours/day per tab",24],["watchTabs","Watch tabs",20],["workspaceReads","Workspace reads/day",10000],["mutations","Business edits/day",10000]].map(([k,label,max])=><label key={k} className="biz-field"><span>{label}</span><input type="number" min="0" max={max} step="1" value={inputs[k]} onChange={e=>setInputs({...inputs,[k]:e.target.value})}/></label>)}</div>
  <div className="release-counts">{[["Estimated API requests/day",estimate.requests],["Estimated Redis client calls/day",estimate.redisCalls],["Bridge writes/day",estimate.bridge],["Watch reads/day",estimate.watch]].map(([label,n])=><div key={label}><span>{label}</span><strong>{n.toLocaleString("en-US")}</strong></div>)}</div><p className="cc-muted">Preview edits use one read and one atomic script call; Production adds one legacy-key existence check per edit. Provider billing may count operations differently; actual Vercel and Redis totals, traffic, retries, and quotas must be checked in the provider dashboards.</p></section>
  </>;
}
