import {BusinessError} from "./model.js";
import {workspaceKey} from "./scope.js";
import {decodeWorkspace} from "./decode.js";
import {inspectWorkspace} from "./backup.js";
// Production business edits are a separate activation decision, not a deployment side effect.
export function businessWritesEnabled(env=process.env){
  if(env.VERCEL_ENV==="production")return env.JNC_ENABLE_PRODUCTION_WRITES==="true";
  if(env.VERCEL==="1"&&env.VERCEL_ENV!=="preview"&&env.VERCEL_ENV!=="development")return false;
  return true;
}
export function assertBusinessWritesEnabled(env=process.env){
  if(!businessWritesEnabled(env))throw new BusinessError("Production business edits are locked until operational activation is approved.",403);
}
export function readinessConfiguration(env=process.env){
  return {environment:env.VERCEL_ENV==="production"?"Production":env.VERCEL_ENV==="preview"?"Preview":"Development",owner:!!env.JNC_OWNER_USER_ID,storage:!!(env.KV_REST_API_URL&&env.KV_REST_API_TOKEN),branch:env.VERCEL_ENV==="preview"?!!env.VERCEL_GIT_COMMIT_REF:null,bridgePublisher:env.VERCEL_ENV==="production"?!!env.JNC_BRIDGE_API_KEY:null,writesEnabled:businessWritesEnabled(env)};
}
export async function inspectScopedReadiness({userId,env=process.env,redis}){
  const key=workspaceKey(userId,env);
  const raw=await redis.get(key);
  const workspace=decodeWorkspace(raw);
  const audit=inspectWorkspace(workspace);
  // Only aggregates, never record content, storage keys or credential values.
  return {configuration:readinessConfiguration(env),workspace:{exists:raw!==null,revision:workspace.revision,records:Object.values(audit.counts).reduce((a,b)=>a+b,0),bytes:audit.bytes,integrity:audit.errors.length===0},checkedAt:new Date().toISOString()};
}
