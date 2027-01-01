import {clerkKeyMode,backupSigningKeyConfigured} from "./readiness.js";
import {businessStorageStatus} from "./storage-config.js";
export function protectionConfiguration(env=process.env){
  const signingKey=backupSigningKeyConfigured(env);
  const signedExportReady=env.VERCEL_ENV==="production"&&clerkKeyMode(env)==="Production"&&signingKey&&!!env.JNC_OWNER_USER_ID&&businessStorageStatus(env).configured;
  return {signingKey,signedExportReady,restoreEnabled:signedExportReady&&env.JNC_ENABLE_PROTECTED_RESTORE==="true"&&env.JNC_ENABLE_PRODUCTION_WRITES!=="true"};
}
