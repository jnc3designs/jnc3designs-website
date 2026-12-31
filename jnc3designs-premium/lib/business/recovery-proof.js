// Browser-only backup inspection; no I/O. Deterministic local reader check.
import {verifyBackup,createBackup} from "./backup.js";
import {decodeWorkspace} from "./decode.js";

export async function assessBackupRecovery(raw,current,environment){
  const check=await verifyBackup(raw);
  if(check.errors.length)return check;
  const file=JSON.parse(raw),decoded=decodeWorkspace(file.workspace);
  const reconstructed=await createBackup(decoded,file.environment);
  if(reconstructed.sha256!==file.sha256)return {...check,errors:["Workspace reader changed the reconstructed backup content."]};
  let match=false;
  if(current&&file.environment===environment){
    const currentBackup=await createBackup(current,environment);
    match=current.revision===file.workspace.revision&&currentBackup.sha256===file.sha256;
  }
  const proof=match&&environment==="Preview"?{revision:file.workspace.revision,sha256:file.sha256}:null;
  return {...check,readerPassed:true,match,proof,exportedAt:typeof file.exportedAt==="string"&&Number.isFinite(Date.parse(file.exportedAt))?file.exportedAt:null};
}
