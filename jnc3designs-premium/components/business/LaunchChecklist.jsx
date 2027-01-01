"use client";
import {useEffect,useState} from "react";
import {checklistItems,normalizeChecklist,checklistStorageKey,reviewSummary} from "../../lib/business/launch-checklist";
const date=t=>new Date(t).toLocaleString("en-US",{timeZone:"America/Chicago"});
export default function LaunchChecklist({environment,deployment,activation,protection}){
  const storageKey=checklistStorageKey(environment,deployment);
  const [value,setValue]=useState(()=>normalizeChecklist(null,environment)),[ready,setReady]=useState(false),[storageWarning,setStorageWarning]=useState("");
  useEffect(()=>{
    try{setValue(normalizeChecklist(storageKey?JSON.parse(localStorage.getItem(storageKey)):null,environment));if(!storageKey)setStorageWarning("Deployment identifier unavailable; review selections are not saved across refresh.");}
    catch{setStorageWarning("Local review storage unavailable; selections are not loaded.");}
    setReady(true);
  },[environment,storageKey]);
  function change(next){
    const normalized=normalizeChecklist(next,environment);setValue(normalized);
    if(storageKey)try{localStorage.setItem(storageKey,JSON.stringify(normalized));}catch{setStorageWarning("Could not save review selections in this browser.");}
  }
  const items=checklistItems(environment),done=items.filter(i=>value.checks[i.id]).length;
  function toggle(id,checked){const checks={...value.checks};if(checked)checks[id]=new Date().toISOString();else delete checks[id];change({...value,checks});}
  function exportReview(){
    const report={...reviewSummary(value,environment,deployment),exportedAt:new Date().toISOString()};
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="jnc-launch-review-"+environment.toLowerCase()+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(!items.length)return null;
  return <section className="cc-panel biz-section launch-checklist" id="launch-checklist">
    <div className="cc-section-heading"><div><h2>Operational launch checklist</h2><p>{environment} · {deployment?("Deployment "+deployment.slice(0,12)):"Deployment ID unavailable"} · manual review</p></div><button className="cc-button" disabled={!ready} onClick={exportReview}>Export review summary</button></div>
    {environment==="Preview"&&<div className="biz-success"><strong>Forge 139–140 owner verification recorded</strong><p>Dec 31, 2026: protected restore rehearsal passed, 19 synthetic records across 15 collections, overwrite blocked and cleanup confirmed. Current Preview workspace verified at revision 33 / 31 records. Jan 1, 2027: owner confirmed mobile worked, workspace remained revision 33 / 31 records, structural checks passed, checklist item saved. Clean production workspace agreed; no automatic migration. Prior Preview evidence, not production verification.</p></div>}
    <div className="launch-progress"><strong>{done} of {items.length} reviewed</strong><progress value={done} max={items.length} aria-label="Manual review count"/><span>{items.length-done} remaining</span></div>
    <div className="launch-items">{items.map(item=><label className="launch-item" key={item.id}><input type="checkbox" disabled={!ready} checked={!!value.checks[item.id]} onChange={e=>toggle(item.id,e.target.checked)}/><span><strong>{item.title}</strong><small>{item.detail}</small>{value.checks[item.id]&&<small className="launch-reviewed">Owner marked reviewed · {date(value.checks[item.id])} CT</small>}</span></label>)}</div>
    <label className="biz-field"><span>Proposed production data setup</span><select value={value.dataPlan} disabled={!ready} onChange={e=>change({...value,dataPlan:e.target.value})}><option value="">Decision pending</option><option value="clean">Clean workspace — no Preview migration</option><option value="migration-review">Review existing records / separately approved migration</option></select></label>
    <h3 className="launch-subheading">Production activation prerequisites</h3>
    {environment==="Preview"?<p className="cc-muted">These checks must be verified in Production after separate deployment approval. No production configuration or records are inspected from here.</p>:<div className="release-counts">{[["Owner configured",activation.owner],["Separate business storage configured",activation.storage],["Live Clerk key mode",activation.clerkLive],["Backup signing key format",activation.signingKey],["Restore flag disabled",activation.restoreLocked],["Business write flag requested",activation.writeRequested]].map(([label,ok])=><div key={label}><span>{label}</span><strong style={{fontSize:"1rem"}}>{ok?"Yes":"No"}</strong></div>)}</div>}
    <ol className="launch-steps"><li>Approve and prepare production verification deployment with writes and restoration locked.</li><li>Inspect target workspace and configuration, then verify access, mobile, usage and public site. Review records before selecting a clean start or separately approving migration.</li><li>Approve normal business writes separately; configure production live Clerk, owner, storage and a secure backup signing key. Restore flag must remain disabled.</li><li>After activation, verify one controlled real workflow and download a signed production backup; keep the signing key separately protected.</li></ol>
    {storageWarning&&<div className="cc-notice" role="status">{storageWarning}</div>}
    <div className="cc-notice">Manual review only. Selections stay in this browser for this deployment and never authorize a launch, change server settings, or modify workspace records. Export contains review labels and timestamps, not business records or secrets. {environment==="Production"&&protection.restoreEnabled?"Restoration is enabled on this deployment; keep normal business edits locked and verify before proceeding.":""}</div>
  </section>;
}
