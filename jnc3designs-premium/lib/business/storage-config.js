import {BusinessError} from "./model.js";
function endpoint(value){
  try{
    const url=new URL(value);
    if(url.protocol!=="https:"||url.username||url.password||url.port||url.search||url.hash||url.pathname!=="/")return null;
    return url.hostname.toLowerCase().replace(/\.$/,"");
  }catch{return null;}
}
const present=value=>typeof value==="string"&&value.trim().length>0;
// Preview keeps its existing storage and key namespace. Production business
// storage must have a separate HTTPS endpoint; never fall back to Bridge Redis.
export function businessStorageStatus(env=process.env){
  const legacy=present(env.KV_REST_API_URL)&&present(env.KV_REST_API_TOKEN);
  if(env.VERCEL_ENV!=="production")return {configured:legacy,dedicated:null,legacyConfigured:null};
  const oldHost=endpoint(env.KV_REST_API_URL),newHost=endpoint(env.JNC_BUSINESS_REDIS_URL);
  const dedicated=!!(oldHost&&newHost&&oldHost!==newHost&&present(env.JNC_BUSINESS_REDIS_TOKEN)&&env.JNC_BUSINESS_REDIS_TOKEN!==env.KV_REST_API_TOKEN);
  return {configured:legacy&&dedicated,dedicated,legacyConfigured:legacy&&!!oldHost};
}
// Server-only callers must not return this object to the client.
export function businessStorageCredentials(env=process.env){
  if(!businessStorageStatus(env).configured)throw new BusinessError(env.VERCEL_ENV==="production"?"Separate production business storage and preserved legacy storage must be configured.":"Business storage is not configured in this environment.",503);
  return env.VERCEL_ENV==="production"?{url:env.JNC_BUSINESS_REDIS_URL,token:env.JNC_BUSINESS_REDIS_TOKEN}:{url:env.KV_REST_API_URL,token:env.KV_REST_API_TOKEN};
}
export async function inspectLegacyWorkspace(key,redis){
  // EXISTS avoids reading private record contents, even on malformed old data.
  const result=await redis.exists(key);
  if(result!==0&&result!==1)throw new BusinessError("Legacy workspace verification unavailable. Keep production edits locked.",503);
  return result===1?"existing":"absent";
}
export async function assertLegacyWorkspaceAbsent(key,redis){
  if(await inspectLegacyWorkspace(key,redis)!=="absent")throw new BusinessError("An existing workspace key was found in the legacy store. No production write or restore performed. Review the existing data first.",409);
}
