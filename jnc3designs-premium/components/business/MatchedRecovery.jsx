"use client";
import {useState} from "react";
export default function MatchedRecovery({result,environment,currentRevision}){
  const [consent,setConsent]=useState(false),[running,setRunning]=useState(false),[report,setReport]=useState(null);
  const ready=environment==="Preview"&&result?.proof&&result.proof.revision===currentRevision;
  async function run(){
    setReport(null);setRunning(true);setConsent(false);
    try{
      const r=await fetch("/api/admin/recovery-match",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(result.proof),cache:"no-store"}),body=await r.json();
      if(!r.ok||body.status!=="passed"||body.kind!=="matched"||body.cleanup!=="confirmed")throw Error(body.error||"Recovery rehearsal not confirmed.");
      setReport(body);
    }catch(e){setReport({error:e.message||"Recovery rehearsal unavailable."});}finally{setRunning(false);}
  }
  return <section className="cc-panel biz-section"><h2>Matched backup recovery rehearsal</h2><p>Verify a downloaded backup against the current saved Preview workspace, then test exact reconstruction in temporary storage. Only the revision and checksum are sent from your backup; the file stays on your device.</p>
  {!ready&&<div className="cc-notice">{environment!=="Preview"?"Available only in Preview. No real-data restore is enabled.":"Download and verify a current Preview backup above to enable this rehearsal. Older or different backups can be inspected locally but cannot run this test."}</div>}
  {ready&&<><p className="biz-success">Verified file matches revision {result.proof.revision}. The server will independently recheck the match before creating a temporary copy.</p><label className="bridge-watch"><span><input type="checkbox" checked={consent} disabled={running} onChange={e=>setConsent(e.target.checked)}/> I approve a temporary copy of my current Preview workspace in its configured Redis storage (15-minute expiry fallback).</span></label><button className="cc-button cc-primary" disabled={!consent||running} onClick={run}>{running?"Rehearsing recovery…":"Run matched backup recovery"}</button></>}
  {report&&<div role="status" className={report.error?"cc-notice":"biz-success"}>{report.error?<><strong>Rehearsal not confirmed</strong><p>{report.error}</p></>:<><strong>Matched backup recovery passed</strong><p>Revision {report.revision} · {report.collections} collections · {report.records} saved records · cleanup confirmed</p><p>Completed {new Date(report.completedAt).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT.</p></>}</div>}
  <p className="cc-muted">The server reconstructs the same checksummed workspace from the saved snapshot and reads every record from a unique temporary key. The active workspace, Bridge and production business key are never written. This cannot recover a missing workspace or restore an older file into the active workspace. No file contents are uploaded. Results are not persisted.</p></section>;
}
