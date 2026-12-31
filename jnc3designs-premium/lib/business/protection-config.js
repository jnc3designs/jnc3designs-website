import {clerkKeyMode,businessWritesEnabled} from "./readiness.js";
export function protectionConfiguration(env=process.env){
  const signingKey=typeof env.JNC_BACKUP_SIGNING_KEY==="string"&&/^[a-fA-F0-9]{64}$/.test(env.JNC_BACKUP_SIGNING_KEY);
  const signedExportReady=env.VERCEL_ENV==="production"&&clerkKeyMode(env)==="Production"&&signingKey&&!!env.JNC_OWNER_USER_ID&&!!env.KV_REST_API_URL&&!!env.KV_REST_API_TOKEN;
  return {signingKey,signedExportReady,restoreEnabled:signedExportReady&&env.JNC_ENABLE_PROTECTED_RESTORE==="true"&&!businessWritesEnabled(env)};
}
