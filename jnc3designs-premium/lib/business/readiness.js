import {BusinessError} from "./model.js";
import {workspaceKey} from "./scope.js";
import {decodeWorkspace} from "./decode.js";
import {businessStorageStatus,inspectLegacyWorkspace} from "./storage-config.js";
import {inspectWorkspace} from "./backup.js";
// Key prefixes indicate mode only, not validity or account identity.
export function clerkKeyMode(env=process.env){
  const pk=env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY??"",sk=env.CLERK_SECRET_KEY??"";
  if(pk.startsWith("pk_live_")&&sk.startsWith("sk_live_"))return "Production";
  if(pk.startsWith("pk_test_")&&sk.startsWith("sk_test_"))return "Development";
  return "Mixed or unconfirmed";
}
export function backupSigningKeyConfigured(env=process.env){
  return typeof env.JNC_BACKUP_SIGNING_KEY==="string"&&/^[a-fA-F0-9]{64}$/.test(env.JNC_BACKUP_SIGNING_KEY);
}
export function productionActivationChecks(env=process.env){
  return {
    owner:!!env.JNC_OWNER_USER_ID,storage:businessStorageStatus(env).configured,
    clerkLive:clerkKeyMode(env)==="Production",signingKey:backupSigningKeyConfigured(env),
    restoreLocked:env.JNC_ENABLE_PROTECTED_RESTORE!=="true",
    writeRequested:env.JNC_ENABLE_PRODUCTION_WRITES==="true",
  };
}
// Production edits require prerequisites and a separate explicit activation decision.
export function businessWritesEnabled(env=process.env){
  if(env.VERCEL_ENV==="production")return Object.values(productionActivationChecks(env)).every(Boolean);
  if(env.VERCEL==="1"&&env.VERCEL_ENV!=="preview"&&env.VERCEL_ENV!=="development")return false;
  return true;
}
export function assertBusinessWritesEnabled(env=process.env){
  if(!businessWritesEnabled(env))throw new BusinessError("Production business edits are locked. Approval, production authentication, storage and signing-key configuration, and disabled restoration are required.",403);
}
export function readinessConfiguration(env=process.env){
  return {clerkMode:clerkKeyMode(env),environment:env.VERCEL_ENV==="production"?"Production":env.VERCEL_ENV==="preview"?"Preview":"Development",owner:!!env.JNC_OWNER_USER_ID,storage:businessStorageStatus(env).configured,branch:env.VERCEL_ENV==="preview"?!!env.VERCEL_GIT_COMMIT_REF:null,storageBoundary:businessStorageStatus(env),bridgePublisher:env.VERCEL_ENV==="production"?!!env.JNC_BRIDGE_API_KEY:null,writesEnabled:businessWritesEnabled(env)};
}
export async function inspectScopedReadiness({userId,env=process.env,redis,legacyRedis}){
  const key=workspaceKey(userId,env);
  const raw=await redis.get(key);
  const legacy=env.VERCEL_ENV==="production"?(legacyRedis?await inspectLegacyWorkspace(key,legacyRedis):"unconfirmed"):null;
  const workspace=decodeWorkspace(raw);
  const audit=inspectWorkspace(workspace);
  // Only aggregates, never record content, storage keys or credential values.
  return {configuration:readinessConfiguration(env),legacyWorkspace:legacy,workspace:{exists:raw!==null,revision:workspace.revision,records:Object.values(audit.counts).reduce((a,b)=>a+b,0),bytes:audit.bytes,integrity:audit.errors.length===0},checkedAt:new Date().toISOString()};
}
