"use client";
import {useState} from "react";
import {parseSignedBackup,checkSignedContents} from "../../lib/business/signed-backup-format";
import {MAX_BACKUP_BYTES} from "../../lib/business/backup";
const confirmation="RESTORE EMPTY PRODUCTION";
export default function ProtectedRestore({environment,protection}){
  const [busy,setBusy]=useState(false),[result,setResult]=useState(null),[selected,setSelected]=useState(null),[target,setTarget]=useState(null),[typed,setTyped]=useState("");
  async function call(path,options){
    const response=await fetch(path,{cache:"no-store",...options});
    const body=await response.json();
    if(!response.ok)throw new Error(body.error||"Operation not confirmed.");
    return body;
  }
  async function run(action){
    setBusy(true);setResult(null);
    try{await action();}catch(e){setResult({error:e.message||"Operation not confirmed."});}finally{setBusy(false);}
  }
  async function drill(){await run(async()=>{const body=await call("/api/admin/restore-drill",{method:"POST"});if(body.status!=="passed"||body.cleanup!=="confirmed"||body.overwriteProtection!=="confirmed")throw new Error("Protected restore rehearsal not confirmed.");setResult(body);});}
  async function download(){await run(async()=>{
    const body=await call("/api/admin/signed-backup");
    const raw=JSON.stringify(body),file=parseSignedBackup(raw,"Production");
    await checkSignedContents(file);
    const url=URL.createObjectURL(new Blob([raw],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="jnc3-production-signed-r"+file.workspace.revision+"-"+file.exportedAt.slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    setResult({notice:"Signed production backup download requested. Keep the file and the separate signing key securely backed up."});
  });}
  async function selectFile(file){
    setSelected(null);setTyped("");setTarget(null);setResult(null);
    if(!file)return;
    await run(async()=>{if(file.size>MAX_BACKUP_BYTES)throw new Error("Backup exceeds the supported size.");const raw=await file.text(),parsed=parseSignedBackup(raw,"Production");const summary=await checkSignedContents(parsed);setSelected({raw,...summary});});
  }
  async function checkTarget(){setTarget(null);setTyped("");await run(async()=>{const body=await call("/api/admin/readiness");if(body.configuration?.environment!=="Production"||body.configuration.writesEnabled!==false||typeof body.workspace?.exists!=="boolean")throw new Error("Locked production target not confirmed.");if(body.legacyWorkspace!=="absent")throw new Error("Legacy workspace absence not confirmed. Restoration is blocked; review existing storage first.");setTarget(body.workspace.exists?"existing":"missing");});}
  async function restore(){
    if(!protection.restoreEnabled||target!=="missing"||!selected||typed!==confirmation)return;
    const raw=selected.raw;setTyped("");setSelected(null);setTarget(null);
    await run(async()=>{try{const body=await call("/api/admin/protected-restore",{method:"POST",headers:{"Content-Type":"application/json","x-jnc-restore-confirmation":confirmation},body:raw});if(body.status!=="passed")throw new Error("Restore not confirmed.");setResult(body);}catch(e){throw new Error((e.message||"Restore not confirmed.")+" Keep edits locked and inspect current workspace before retrying; no automatic deletion.");}});
  }
  return <section className="cc-panel biz-section"><div className="cc-section-heading"><div><h2>Protected operational restoration</h2><p>Recover only into a missing production workspace key; no overwrite or merge.</p></div>{environment==="Preview"&&<button className="cc-button cc-primary" disabled={busy} onClick={drill}>{busy?"Running rehearsal…":"Run protected restore rehearsal"}</button>}</div>
  {environment==="Preview"?<><div className="cc-notice">Preview rehearsal only. Production restoration is not enabled here. No backup file or current business records are used.</div><p>Creates a signed synthetic backup, restores it into a temporary key, checks exact readback, attempts a second valid restore to confirm overwrite protection, then removes the temporary key (15-minute expiry fallback).</p></>:environment==="Production"?<>
  <div className="release-counts"><div><span>Signing key configuration</span><strong>{protection.signingKey?"Present":"Missing"}</strong></div><div><span>Signed production export</span><strong>{protection.signedExportReady?"Available":"Locked"}</strong></div><div><span>Protected restore</span><strong>{protection.restoreEnabled?"Enabled":"Locked"}</strong></div></div>
  <p>Only a server-signed production backup for this owner and workspace can be restored. Older checksum-only exports and Preview backups cannot be used. Keep the signing key separately protected; changing it or the owner identity invalidates existing restore signatures.</p>
  <button className="cc-button cc-primary" disabled={busy||!protection.signedExportReady} onClick={download}>Download signed production backup</button>
  {protection.restoreEnabled?<><div className="cc-notice">Use only for an approved recovery into missing storage. Keep business edits locked. This uploads the selected production backup to your own server. A successful restore persists records; no automatic deletion or rollback.</div>
  <label className="biz-field"><span>Signed production backup (local check first)</span><input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";selectFile(f);}}/></label>
  {selected&&<div className="biz-success">Local checksum and reader checks passed: revision {selected.revision}, {selected.records} records. Signature will be checked by server. Nothing uploaded yet.</div>}
  <button className="cc-button" disabled={busy} onClick={checkTarget}>Check restoration target</button>
  {target&&<div className={target==="missing"?"biz-success":"cc-notice"}>{target==="missing"?"Dedicated and same-owner legacy workspace keys absent at time of check. Server will re-check legacy and enforce create-only restoration.":"Existing workspace detected. Restoration blocked."}</div>}
  <label className="biz-field"><span>Type {confirmation} to approve upload and restore</span><input value={typed} onChange={e=>setTyped(e.target.value)} disabled={busy||target!=="missing"||!selected}/></label>
  <button className="cc-button cc-primary" disabled={busy||!selected||target!=="missing"||typed!==confirmation} onClick={restore}>Restore missing production workspace</button></>:<div className="cc-notice">Restoration remains locked until separately approved, production authentication is configured, signing key is configured, and business writes are locked.</div>}</>:<p>Protected restoration is unavailable in Development.</p>}
  {result&&<div role="status" className={result.error?"cc-notice":"biz-success"}>{result.error?<><strong>Operation not confirmed</strong><p>{result.error}</p></>:result.notice?result.notice:<><strong>{environment==="Preview"?"Protected restore rehearsal passed":"Production restore confirmed"}</strong><p>Revision {result.revision} · {result.collections} collections · {result.records} {environment==="Preview"?"synthetic ":""}records</p><p>{environment==="Preview"?"Exact readback · overwrite blocked · cleanup confirmed. No active workspace changed.":"Exact readback confirmed. Keep edits locked until you independently verify and approve activation."}</p><p>Completed {new Date(result.completedAt).toLocaleString("en-US",{timeZone:"America/Chicago"})} CT.</p></>}</div>}
  <p className="cc-muted">No printer commands. Rehearsal does not prove a production recovery; inspect the target environment before production activation. Results are not stored.</p></section>;
}
