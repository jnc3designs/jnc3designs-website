import { BusinessError } from "./model.js";
export function workspaceKey(userId, env=process.env) {
  if (!userId) throw new BusinessError("Sign in required.",401);
  const environment = env.VERCEL_ENV === "production" ? "production" :
    env.VERCEL_ENV === "preview" ? "preview:" + encodeURIComponent(env.VERCEL_GIT_COMMIT_REF || "preview") : "development";
  if(environment==="production" && (!env.JNC_OWNER_USER_ID || userId!==env.JNC_OWNER_USER_ID)) throw new BusinessError("Owner access is not configured for this account.",403);
  return "jnc:business:v1:" + environment + ":" + encodeURIComponent(userId);
}
