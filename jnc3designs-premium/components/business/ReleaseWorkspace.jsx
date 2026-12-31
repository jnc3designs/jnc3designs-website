"use client";
import {useState} from "react";
import useBusiness from "./useBusiness";
import {createBackup,verifyBackup,inspectWorkspace,MAX_BACKUP_BYTES,MAX_WORKSPACE_BYTES} from "../../lib/business/backup";
const pretty=s=>s.replace(/([A-Z])/g," $1").replace(/^./,c=>c.toUpperCase());
export default function ReleaseWorkspace({environment}){
  const {data,loading,busy,error,refresh}=useBusiness();
  const [result,setResult]=useState(null),[notice,setNotice]=useState(""),[working,setWorking]=useState(false);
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
    try{if(file.size>MAX_BACKUP_BYTES)throw new Error("Backup exceeds the supported file size.");setResult(await verifyBackup(await file.text()));}
    catch(e){setResult({errors:[e.message||"Unable to check file."],counts:{}});}finally{setWorking(false);}
  }
  return <main className="cc-overview biz-workspace"><div className="cc-page-head"><div><h1>Release review</h1><p>Check workspace integrity and verify a backup before operational rollout.</p></div><button className="cc-button" disabled={busy||loading||working} onClick={refresh}>Refresh records</button></div>
  <div className="biz-workspace-notice">{environment} workspace · read-only review · no restore, migration, deletion or production deployment</div>
  {error&&<div className="cc-notice" role="alert">{error}</div>}
  {audit?<section className="cc-panel"><div className="cc-section-heading"><div><h2>Workspace snapshot</h2><p>Revision {data.revision} · {environment} · {Math.ceil(audit.bytes/1024)} KB of {Math.floor(MAX_WORKSPACE_BYTES/1024)} KB storage limit</p></div><button className="cc-button cc-primary" disabled={loading||busy||working||!!error||audit.errors.length>0} onClick={download}>Download verified-format backup</button></div>
  <p className={audit.errors.length?"cc-notice":"biz-success"}>{audit.errors.length?"Structural issues found. Review before release.":"Basic structural and reference checks passed."}</p>{audit.errors.length>0&&<ul>{audit.errors.map(e=><li key={e}>{e}</li>)}</ul>}
  <div className="release-counts">{Object.entries(audit.counts).map(([k,n])=><div key={k}><span>{pretty(k)}</span><strong>{n}</strong></div>)}</div><p className="cc-muted">Counts include archived and voided history. They do not establish that any record is real or correct.</p></section>:<section className="cc-panel">{loading?"Loading workspace…":"No workspace available for inspection."}</section>}
  <section className="cc-panel biz-section"><h2>Verify a downloaded backup</h2><p>Choose a Forge 134 JSON backup. The file is checked locally in your browser and never uploaded. SHA-256 detects changed workspace content; it is not encryption or authentication.</p>
  <label className="biz-field"><span>Backup JSON file</span><input type="file" accept=".json,application/json" disabled={working} onChange={e=>{const file=e.target.files?.[0];e.target.value="";verify(file);}}/></label>
  {notice&&<p role="status">{notice}</p>}{result&&<div role="status" className={result.errors.length?"cc-notice":"biz-success"}>{result.errors.length?<><strong>Backup check failed</strong><ul>{result.errors.map(e=><li key={e}>{e}</li>)}</ul></>:<><strong>Backup checksum and structural checks passed</strong><p>Revision {result.revision} · {result.environment} · {Object.values(result.counts).reduce((a,b)=>a+b,0)} records</p><p>Restoration is not tested or enabled.</p></>}</div>}
  <p className="cc-muted">Backups contain private customer, payment and business information. Keep them in protected storage; do not post or send them in chat.</p></section>
  <section className="cc-panel biz-section"><h2>Release decisions still required</h2><ul><li>Confirm owner access in the target environment and test unauthorized access.</li><li>Verify the backup and independently exercise recovery in an isolated workspace.</li><li>Choose clean production setup or a separately approved migration of verified real records. Preview test records stay isolated.</li><li>Review hosting and storage usage, check mobile workflows, and approve deployment and rollback.</li></ul><p>No launch approval is recorded by this page.</p></section></main>;
}
