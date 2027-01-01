import {createHmac,timingSafeEqual,randomUUID,randomBytes} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {assertLegacyWorkspaceAbsent} from "./storage-config.js";
import {BusinessError} from "./model.js";
import {workspaceKey} from "./scope.js";
import {createBackup} from "./backup.js";
import {parseSignedBackup,checkSignedContents,SIGNED_FORMAT} from "./signed-backup-format.js";
import {protectionConfiguration} from "./protection-config.js";
import {authorizeRecovery,recoveryFixture,DRILL_TTL_SECONDS} from "./recovery.js";
import {decodeWorkspace} from "./decode.js";
export const RESTORE_CONFIRMATION="RESTORE EMPTY PRODUCTION";
export function authorizeProtectedOperation(userId,env,restore=false){
  const key=workspaceKey(userId,env);
  const config=protectionConfiguration(env);
  if(!(restore?config.restoreEnabled:config.signedExportReady))throw new BusinessError(restore?"Protected production restoration is locked.":"Signed production export is unavailable.",403);
  return key;
}
export function authorizeRestoreRequest(userId,request,env=process.env){
  const key=authorizeProtectedOperation(userId,env,true);
  if(request.headers.get("origin")!==new URL(request.url).origin)throw new BusinessError("Invalid request origin.",403);
  if(request.headers.get("x-jnc-restore-confirmation")!==RESTORE_CONFIRMATION)throw new BusinessError("Explicit restore confirmation required.",400);
  return key;
}
function mac(file,key,scope){
  return createHmac("sha256",Buffer.from(key,"hex")).update(JSON.stringify([file.format,file.version,file.environment,file.exportedAt,file.sha256,scope])).digest("hex");
}
export async function signBackup(workspace,environment,scope,key){
  const original=await createBackup(workspace,environment);
  const file={...original,format:SIGNED_FORMAT,version:2,signature:""};
  file.signature=mac(file,key,scope);
  await checkSignedContents(parseSignedBackup(JSON.stringify(file),environment));
  return file;
}
export async function signedProductionExport({userId,env=process.env,redis}){
  const scope=authorizeProtectedOperation(userId,env);
  const raw=await redis.get(scope);
  if(raw===null)throw new BusinessError("No saved workspace exists to export.",409);
  return signBackup(decodeWorkspace(raw),"Production",scope,env.JNC_BACKUP_SIGNING_KEY);
}
// The only write is an atomic create-if-absent. No existing key (even an empty
// or invalid one) is replaceable. Caller supplies a trusted server-derived key.
export async function restoreSignedToEmpty({raw,environment,scope,key,redis,readWorkspace,ttl,onClaim}){
  const file=parseSignedBackup(raw,environment);
  if(!timingSafeEqual(Buffer.from(file.signature,"hex"),Buffer.from(mac(file,key,scope),"hex")))throw new BusinessError("Backup signature or workspace scope does not match.",400);
  const summary=await checkSignedContents(file);
  let claimed;
  try{claimed=await redis.set(scope,JSON.stringify(file.workspace),ttl?{nx:true,ex:ttl}:{nx:true});}
  catch{throw new BusinessError("Restore not confirmed; storage may have been written. Keep edits locked and inspect the current workspace before taking further action.",503);}
  if(claimed===null)throw new BusinessError("A workspace key already exists. No existing records were replaced.",409);
  if(claimed!=="OK")throw new BusinessError("Restore not confirmed; storage may have been written. Keep edits locked and inspect the current workspace.",503);
  onClaim?.();
  try{
    const restored=await readWorkspace(scope,{get:async requested=>{
      if(requested!==scope)throw new Error("Scope mismatch");
      const value=await redis.get(scope);if(value===null)throw new Error("Missing data");return value;
    }});
    if(!isDeepStrictEqual(restored,file.workspace))throw new Error("Readback mismatch");
  }catch{throw new BusinessError("Restore not confirmed after writing. Keep edits locked and inspect storage. No automatic deletion or retry.",503);}
  return {status:"passed",...summary,completedAt:new Date().toISOString()};
}
export async function restoreProduction({userId,request,env=process.env,redis,legacyRedis,readWorkspace,raw}){
  const scope=authorizeRestoreRequest(userId,request,env);
  if(!legacyRedis)throw new BusinessError("Legacy workspace verification unavailable.",503);
  await assertLegacyWorkspaceAbsent(scope,legacyRedis);
  return restoreSignedToEmpty({raw,environment:"Production",scope,key:env.JNC_BACKUP_SIGNING_KEY,redis,readWorkspace});
}
export async function runProtectedRestoreDrill({userId,env=process.env,redis,readWorkspace}){
  authorizeRecovery(userId,env);
  const scope="jnc:protected-restore-drill:v1:"+randomUUID(),key=randomBytes(32).toString("hex");
  const fixture=recoveryFixture();
  const raw=JSON.stringify(await signBackup(fixture,"Synthetic drill",scope,key));
  const second=JSON.stringify(await signBackup({...fixture,revision:fixture.revision+1},"Synthetic drill",scope,key));
  let claimed=false,result;
  try{
    result=await restoreSignedToEmpty({raw,environment:"Synthetic drill",scope,key,redis,readWorkspace,ttl:DRILL_TTL_SECONDS,onClaim:()=>{claimed=true;}});
    let blocked=false;
    try{await restoreSignedToEmpty({raw:second,environment:"Synthetic drill",scope,key,redis,readWorkspace,ttl:DRILL_TTL_SECONDS});}
    catch(e){if(e instanceof BusinessError&&e.status===409)blocked=true;else throw e;}
    if(!blocked||!isDeepStrictEqual(await readWorkspace(scope,redis),fixture))throw new Error("Overwrite protection not confirmed");
  }finally{
    if(claimed&&Number(await redis.del(scope))!==1)throw new Error("Temporary cleanup not confirmed");
  }
  if(await redis.get(scope)!==null)throw new Error("Temporary cleanup not confirmed");
  return {...result,overwriteProtection:"confirmed",cleanup:"confirmed"};
}
