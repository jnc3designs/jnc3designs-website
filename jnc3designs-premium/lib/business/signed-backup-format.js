import {BACKUP_FORMAT,BACKUP_VERSION,MAX_BACKUP_BYTES,collections,verifyBackup,createBackup} from "./backup.js";
import {decodeWorkspace} from "./decode.js";
import {BusinessError} from "./model.js";
export const SIGNED_FORMAT="jnc3-command-center-signed-backup";
const exact=(v,keys)=>v!==null&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export const isHexDigest=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
export function parseSignedBackup(raw,environment){
  if(typeof raw!=="string"||new TextEncoder().encode(raw).length>MAX_BACKUP_BYTES)throw new BusinessError("Backup exceeds the supported file size.",413);
  let f;try{f=JSON.parse(raw);}catch{throw new BusinessError("Invalid backup JSON.",400);}
  if(!exact(f,["format","version","environment","exportedAt","sha256","workspace","signature"])||f.format!==SIGNED_FORMAT||f.version!==2||f.environment!==environment||!isHexDigest(f.signature)||!isHexDigest(f.sha256)||typeof f.exportedAt!=="string"||f.exportedAt.length>40||!Number.isFinite(Date.parse(f.exportedAt))||!exact(f.workspace,["revision",...collections])||!Number.isSafeInteger(f.workspace.revision)||f.workspace.revision<1)throw new BusinessError("A signed backup of a saved workspace for this environment is required.",400);
  return f;
}
export async function checkSignedContents(file){
  const {signature,...unsigned}=file;
  const checked=await verifyBackup(JSON.stringify({...unsigned,format:BACKUP_FORMAT,version:BACKUP_VERSION}));
  if(checked.errors.length)throw new BusinessError("Backup checksum or structural checks failed.",400);
  const rebuilt=await createBackup(decodeWorkspace(file.workspace),file.environment);
  if(rebuilt.sha256!==file.sha256)throw new BusinessError("Workspace reader reconstruction failed.",400);
  return {revision:checked.revision,collections:collections.length,records:Object.values(checked.counts).reduce((a,b)=>a+b,0)};
}
