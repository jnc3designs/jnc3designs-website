import { BusinessError } from "./model.js";
export function workspaceKey(userId, env=process.env) {
  if (!userId) throw new BusinessError("Sign in required.",401);
  if(env.VERCEL==="1"&&!["production","preview","development"].includes(env.VERCEL_ENV))throw new BusinessError("Deployment environment is not configured.",503);
  const deployed=["production","preview"].includes(env.VERCEL_ENV);
  if(deployed&&(!env.JNC_OWNER_USER_ID||userId!==env.JNC_OWNER_USER_ID))throw new BusinessError("Owner access is not configured for this account.",403);
  if(env.VERCEL_ENV==="preview"&&!env.VERCEL_GIT_COMMIT_REF)throw new BusinessError("Preview branch isolation is not configured.",503);
  const environment=env.VERCEL_ENV==="production"?"production":env.VERCEL_ENV==="preview"?"preview:"+encodeURIComponent(env.VERCEL_GIT_COMMIT_REF):"development";
  return "jnc:business:v1:"+environment+":"+encodeURIComponent(userId);
}
