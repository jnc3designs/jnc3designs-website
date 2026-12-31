"use client";
import {useRef,useState} from "react";
import {MAX_BACKUP_BYTES} from "../../lib/business/backup";
import {validateIndependentBackup} from "../../lib/business/independent-backup";
const label=s=>s.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase());
export default function IndependentRecovery({environment}){
  const raw=useRef(null),inFlight=useRef(false);
  const [selected,setSelected]=useState(null),[checking,setChecking]=useState(false),[consent,setConsent]=useState(false),[running,setRunning]=useState(false),[report,setReport]=useState(null);
  const preview=environment==="Preview";
  function clear(){raw.current=null;setSelected(null);setConsent(false);}
  async function select(file){
    clear();setReport(null);
    if(!file)return;
    setChecking(true);
    try{
      if(file.size>MAX_BACKUP_BYTES)throw Error("Backup exceeds the supported file size.");
      const content=await file.text();
      const {summary}=await validateIndependentBackup(content);
      raw.current=content;setSelected(summary);
    }catch(e){setReport({error:e.message||"Backup could not be verified."});}
    finally{setChecking(false);}
  }
  async function run(){
    if(!preview||!consent||!raw.current||inFlight.current)return;
    inFlight.current=true;setRunning(true);setReport(null);setConsent(false);
    try{
      const r=await fetch("/api/admin/recovery-file",{method:"POST",headers:{"Content-Type":"application/json","x-jnc-recovery-consent":"preview-test-only"},body:raw.current,cache:"no-store",credentials:"same-origin"});
      const body=await r.json().catch(()=>null);
      if(!r.ok||body?.status!=="passed"||body.kind!=="independent"||body.source!=="downloaded_file"||body.sourceWorkspaceRead!==false||body.cleanup!=="confirmed")throw Error(body?.error||"Independent recovery not confirmed. A temporary copy, if acquired, expires within 15 minutes.");
      setReport(body);
    }catch(e){setReport({error:e.message||"Recovery not confirmed."});}
    finally{clear();inFlight.current=false;setRunning(false);}
  }
  return <section className="cc-panel biz-section"><h2>Independent file recovery rehearsal</h2><p>Test recovery from a downloaded backup even if the active workspace no longer exists. No current workspace data is used by the recovery request.</p>
    <div className="cc-notice"><strong>Preview test backups only.</strong><p>Unlike local verification and matched recovery, this separate test sends the selected file to your own Preview server and temporarily stores its records in the configured Redis database. Test data only; never select a production or real customer backup here. The file's environment label and checksum do not establish its provenance. Provider retention is outside this test's control.</p></div>
    {!preview?<p>Independent file recovery is disabled outside Preview.</p>:<>
      <label className="biz-field"><span>Choose a Preview backup JSON file (checked locally first)</span><input type="file" accept=".json,application/json" disabled={checking||running} onChange={e=>{const file=e.target.files?.[0];e.target.value="";select(file);}}/></label>
      {checking&&<p role="status">Checking backup locally…</p>}
      {selected&&<div className="biz-success"><strong>Backup verified locally</strong><p>Revision {selected.revision} · {selected.records} records · exported {new Date(selected.exportedAt).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT</p><p>Nothing has been uploaded. You may review the counts and cancel by clearing the selection.</p><div className="release-counts">{Object.entries(selected.counts).map(([key,n])=><div key={key}><span>{label(key)}</span><strong>{n}</strong></div>)}</div></div>}
      {selected&&<><label className="bridge-watch"><span><input type="checkbox" checked={consent} disabled={running} onChange={e=>setConsent(e.target.checked)}/> I confirm this file contains only authorized Preview test records and approve sending it to my Preview server for a temporary recovery copy (15-minute expiry fallback).</span></label><button className="cc-button cc-primary" disabled={!consent||running} onClick={run}>{running?"Testing file recovery…":"Run independent file recovery"}</button>{" "}<button className="cc-button" disabled={running} onClick={clear}>Clear selection</button></>}
    </>}
    {report&&<div role="status" className={report.error?"cc-notice":"biz-success"}>{report.error?<><strong>Independent recovery not confirmed</strong><p>{report.error}</p></>:<><strong>Independent file recovery passed</strong><p>Revision {report.revision} · {report.collections} collections · {report.records} restored records · cleanup confirmed</p><p>Source: downloaded backup file. Active workspace read by recovery request: No.</p><p>Exact record comparison passed. Completed {new Date(report.completedAt).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT.</p><div className="release-counts">{Object.entries(report.counts).map(([key,n])=><div key={key}><span>{label(key)}</span><strong>{n}</strong></div>)}</div></>}</div>}
    <p className="cc-muted">The server revalidates the file, reconstructs its workspace in a unique temporary key, reads it with the workspace reader, compares all records, deletes only that key and confirms absence. This cannot restore or overwrite active records. No Bridge access or printer commands. Reports are transient.</p></section>;
}
