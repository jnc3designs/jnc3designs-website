import "server-only";
import { Redis } from "@upstash/redis";
import { BusinessError } from "./model";
import {assertBusinessWritesEnabled} from "./readiness";
import {businessStorageCredentials,assertLegacyWorkspaceAbsent} from "./storage-config";
import {decodeWorkspace} from "./decode";

// Workspace keys are scoped to authenticated Clerk users and deployment environments.
// Preview data must never be read from or written to the production keyspace.
export { workspaceKey } from "./scope";
export function createBusinessRedis() { return new Redis(businessStorageCredentials()); }
export function createLegacyRedis() {
  if(process.env.VERCEL_ENV!=="production")throw new BusinessError("Legacy inspection is only available in Production.",403);
  // Check configuration separation before constructing either client.
  businessStorageCredentials();
  return new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
}
export async function ensureProductionLegacyVacant(key) {
  if(process.env.VERCEL_ENV==="production")await assertLegacyWorkspaceAbsent(key,createLegacyRedis());
}
export async function readWorkspace(key, redis=createBusinessRedis()) {
  const data=await redis.get(key);
  return decodeWorkspace(data);
}
// Compare-and-set protects against lost edits across devices and duplicate quote conversions.
const CAS = `
local raw = redis.call('GET', KEYS[1])
local revision = 0
if raw then revision = cjson.decode(raw).revision end
if revision ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
return 1
`;
export async function writeWorkspace(key, oldRevision, next, redis=createBusinessRedis()) {
  assertBusinessWritesEnabled();
  await ensureProductionLegacyVacant(key);
  const payload=JSON.stringify(next);
  if (Buffer.byteLength(payload,"utf8")>2_000_000) throw new BusinessError("Workspace storage limit reached. Export your records before adding more.",409);
  const result=await redis.eval(CAS,[key],[String(oldRevision),payload]);
  if(Number(result)!==1) throw new BusinessError("Records changed on another device. Refresh and try again.",409);
}
