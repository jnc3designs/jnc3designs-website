import "server-only";
import { Redis } from "@upstash/redis";
import { BusinessError, emptyWorkspace, normalizeWorkspace } from "./model";

// Workspace keys are scoped to authenticated Clerk users and deployment environments.
// Preview data must never be read from or written to the production keyspace.
export { workspaceKey } from "./scope";
function client() {
  if (!process.env.KV_REST_API_URL || !process.env.KV_REST_API_TOKEN) throw new BusinessError("Business storage is not configured in this environment.",503);
  return new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN});
}
export async function readWorkspace(key, redis=client()) {
  const data=await redis.get(key);
  if (data===null) return emptyWorkspace();
  if (!data || !Number.isSafeInteger(data.revision) || !Array.isArray(data.customers) || !Array.isArray(data.quotes) || !Array.isArray(data.orders)) throw new Error("Invalid business storage format");
  if ((data.inventory!=null&&!Array.isArray(data.inventory))||(data.movements!=null&&!Array.isArray(data.movements))) throw new Error("Invalid inventory storage format");
  if ((data.jobs!=null&&!Array.isArray(data.jobs))||(data.planners!=null&&!Array.isArray(data.planners))) throw new Error("Invalid scheduling storage format");
  if(data.bridgeMappings!=null&&!Array.isArray(data.bridgeMappings))throw new Error("Invalid mapping storage format");
  if ((data.expenses!=null&&!Array.isArray(data.expenses))||(data.retailSales!=null&&!Array.isArray(data.retailSales))) throw new Error("Invalid finance storage format");
  if(data.events!=null&&!Array.isArray(data.events))throw new Error("Invalid calendar storage format");
  for(const key of ["maintenanceProfiles","maintenanceTasks","maintenanceServices"])if(data[key]!=null&&!Array.isArray(data[key]))throw new Error("Invalid maintenance storage format");
  if(data.priorityReviews!=null&&!Array.isArray(data.priorityReviews))throw new Error("Invalid priority review storage format");
  return normalizeWorkspace(data);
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
export async function writeWorkspace(key, oldRevision, next, redis=client()) {
  const payload=JSON.stringify(next);
  if (Buffer.byteLength(payload,"utf8")>2_000_000) throw new BusinessError("Workspace storage limit reached. Export your records before adding more.",409);
  const result=await redis.eval(CAS,[key],[String(oldRevision),payload]);
  if(Number(result)!==1) throw new BusinessError("Records changed on another device. Refresh and try again.",409);
}
