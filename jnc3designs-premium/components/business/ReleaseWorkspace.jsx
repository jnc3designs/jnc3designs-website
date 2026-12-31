"use client";
import {useState} from "react";
import LaunchReadiness from "./LaunchReadiness";
import MatchedRecovery from "./MatchedRecovery";
import ProtectedRestore from "./ProtectedRestore";
import IndependentRecovery from "./IndependentRecovery";
import {assessBackupRecovery} from "../../lib/business/recovery-proof";
import useBusiness from "./useBusiness";
import {createBackup,inspectWorkspace,MAX_BACKUP_BYTES,MAX_WORKSPACE_BYTES} from "../../lib/business/backup";
const pretty=s=>s.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase());
export default function ReleaseWorkspace({environment,configuration,protection}){
  const {data,loading,busy,error,refresh}=useBusiness();
  const [result,setResult]=useState(null),[notice,setNotice]=useState(""),[working,setWorking]=useState(false);
  const [drill,setDrill]=useState(null),[drilling,setDrilling]=useState(false);
  async function rehearse(){
    setDrill(null);setDrilling(true);
    try{
      const response=await fetch("/api/admin/recovery",{method:"POST",cache:"no-store"});
      const body=await response.json();
      if(!response.ok||body.status!=="passed")throw new Error(body.error||"Recovery rehearsal not confirmed.");
      setDrill(body);
    }catch(e){setDrill({error:e.message||"Recovery rehearsal unavailable."});}finally{setDrilling(false);}
  }
  const audit=data?inspectWorkspace(data):null;
  async function download(){
    setWorking(true);setNotice("");
    try{
      const backup=await createBackup(data,environment);
      const blob=new Blob([JSON.stringify(backup)],{type:"application/json"});
      const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="jnc3-"+environment.toLowerCase()+"-r"+data.revision+"-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNotice("Backup download requested. Verify the saved file below.");
    }catch(e){setNotice(e.message||"Backup unavailable.");}finally{setWorking(false);}
  }
  async function verify(file){
    if(!file)return;
    setWorking(true);setResult(null);setNotice("");
    try{if(file.size>MAX_BACKUP_BYTES)throw new Error("Backup exceeds the supported file size.");setResult(await assessBackupRecovery(await file.text(),data,environment));}
    catch(e){setResult({errors:[e.message||"Unable to check file."],counts:{}});}finally{setWorking(false);}
  }
  return <main className="cc-overview biz-workspace"><div className="cc-page-head"><div><h1>Release review</h1><p>Check workspace integrity and verify a backup before operational rollout.</p></div><button className="cc-button" disabled={busy||loading||working} onClick={refresh}>Refresh records</button></div>
  <div className="biz-workspace-notice">{environment} workspace · read-only business records · recovery controls depend on environment · no migration</div>
  {error&&<div className="cc-notice" role="alert">{error}</div>}
  {audit?<section className="cc-panel"><div className="cc-section-heading"><div><h2>Workspace snapshot</h2><p>Revision {data.revision} · {environment} · {Math.ceil(audit.bytes/1024)} KB of {Math.floor(MAX_WORKSPACE_BYTES/1024)} KB storage limit</p></div><button className="cc-button cc-primary" disabled={loading||busy||working||!!error||audit.errors.length>0} onClick={download}>Download checksum-only backup</button></div>
  <p className={audit.errors.length?"cc-notice":"biz-success"}>{audit.errors.length?"Structural issues found. Review before release.":"Basic structural and reference checks passed."}</p>{audit.errors.length>0&&<ul>{audit.errors.map(e=><li key={e}>{e}</li>)}</ul>}
  <div className="release-counts">{Object.entries(audit.counts).map(([k,n])=><div key={k}><span>{pretty(k)}</span><strong>{n}</strong></div>)}</div><p className="cc-muted">Counts include archived and voided history. They do not establish that any record is real or correct.</p></section>:<section className="cc-panel">{loading?"Loading workspace…":"No workspace available for inspection."}</section>}
  <section className="cc-panel biz-section"><h2>Verify a downloaded backup</h2><p>Choose a Forge 134 JSON backup. This file verification stays local to your browser. The separate independent recovery test below uploads a test backup only after your explicit approval. SHA-256 detects changed workspace content; it is not encryption or authentication.</p>
  <label className="biz-field"><span>Backup JSON file</span><input type="file" accept=".json,application/json" disabled={working} onChange={e=>{const file=e.target.files?.[0];e.target.value="";verify(file);}}/></label>
  {notice&&<p role="status">{notice}</p>}{result&&<div role="status" className={result.errors.length?"cc-notice":"biz-success"}>{result.errors.length?<><strong>Backup check failed</strong><ul>{result.errors.map(e=><li key={e}>{e}</li>)}</ul></>:<><strong>Backup checksum and structural checks passed</strong><p>Revision {result.revision} · {result.environment} · {Object.values(result.counts).reduce((a,b)=>a+b,0)} records</p><p>Workspace reader reconstruction passed locally. {result.match?"The backup matches the current displayed workspace.":"The backup is not confirmed to match the current workspace (older, different, or unavailable)."}</p><p>This verification did not restore or upload your backup file.</p></>}</div>}
  <p className="cc-muted">Backups contain private customer, payment and business information. Keep them in protected storage; do not post or send them in chat.</p></section>
  <MatchedRecovery key={result?.proof?.sha256??"unmatched"} result={result} environment={environment} currentRevision={data?.revision}/>
  <IndependentRecovery environment={environment}/>
  <ProtectedRestore environment={environment} protection={protection}/>
  <section className="cc-panel biz-section"><div className="cc-section-heading"><div><h2>Isolated recovery rehearsal</h2><p>Test the Preview storage recovery path using only synthetic records.</p></div><button className="cc-button cc-primary" disabled={environment!=="Preview"||drilling||loading||!!error} onClick={rehearse}>{drilling?"Running recovery rehearsal…":"Run synthetic recovery rehearsal"}</button></div><p>Creates a synthetic backup, restores it into a unique temporary storage key, reads it through the workspace reader, compares every record, and removes the temporary key. Automatic expiry is a fallback. Your current workspace and downloaded backup are never written or uploaded. No printer commands.</p>
  {environment!=="Preview"&&<div className="cc-notice">Rehearsal is disabled outside Preview.</div>}
  {drill&&<div role="status" className={drill.error?"cc-notice":"biz-success"}>{drill.error?<><strong>Rehearsal not confirmed</strong><p>{drill.error}</p></>:<><strong>Synthetic backup recovery passed</strong><p>Revision {drill.revision} · {drill.collections} collections · {drill.records} synthetic records · cleanup confirmed</p><p>Completed {new Date(drill.completedAt).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT. No real business records were changed.</p></>}</div>}
  <p className="cc-muted">This demonstrates synthetic recovery, not recovery of real customer data. Production restoration is separately gated. Results are not stored.</p></section>
  <section className="cc-panel biz-section"><h2>Current environment configuration</h2><div className="release-counts">{[["Owner ID",configuration.owner],["Storage URL and token",configuration.storage],...(configuration.branch==null?[]:[["Preview branch scope",configuration.branch]]),...(configuration.bridgePublisher==null?[]:[["Bridge publisher key",configuration.bridgePublisher]])].map(([label,configured])=><div key={label}><span>{label}</span><strong style={{fontSize:"1rem"}}>{configured?"Present":"Missing"}</strong></div>)}</div><div className="cc-notice"><strong>Clerk key mode: {configuration.clerkMode}</strong><p>{environment==="Preview"?"Development mode is expected for this Preview. Production business edits require production-mode keys.":configuration.clerkMode==="Production"?"Production key prefixes detected. Verify the configured Clerk instance and actual owner identity.":"Production business edits remain locked until production key prefixes are present."}</p></div><p className="cc-muted">Presence and key prefixes only; this does not certify credentials, production settings, or security. No secret values are displayed. Public analytics are placed in a separate public root layout.</p></section>
  <LaunchReadiness environment={environment} configuration={configuration}/><section className="cc-panel biz-section"><h2>Release decisions still required</h2><ul><li>Confirm owner access in the target environment and test unauthorized access.</li><li>Verify the backup, synthetic, matched and independent file recovery rehearsals. Active-workspace recovery requires separate approval and testing.</li><li>Choose clean production setup or a separately approved migration of verified real records. Preview test records stay isolated.</li><li>Review hosting and storage usage, check mobile workflows, and approve deployment and rollback.</li></ul><p>No launch approval is recorded by this page.</p></section></main>;
}
