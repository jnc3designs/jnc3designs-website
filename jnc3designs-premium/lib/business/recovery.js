// Isolated recovery rehearsals only. No active-key restore or caller-controlled storage keys.
import {randomUUID} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {applyBusinessAction,emptyWorkspace,BusinessError} from "./model.js";
import {createBackup,verifyBackup,collections} from "./backup.js";
import {savedPriorities} from "./priorities.js";
import {workspaceKey} from "./scope.js";
import {decodeWorkspace} from "./decode.js";
import {validateIndependentBackup} from "./independent-backup.js";
export const DRILL_TTL_SECONDS=900;
export function authorizeRecovery(userId,env=process.env){
  if(env.VERCEL_ENV!=="preview")throw new BusinessError("Recovery rehearsal is enabled only in Preview.",403);
  workspaceKey(userId,env);
}
export function authorizeFileRecoveryRequest(userId,request,env=process.env){
  authorizeRecovery(userId,env);
  if(request.headers.get("origin")!==new URL(request.url).origin)throw new BusinessError("Invalid request origin.",403);
  if(request.headers.get("x-jnc-recovery-consent")!=="preview-test-only")throw new BusinessError("Temporary Preview file recovery approval is required.",400);
}
export function recoveryFixture(){
  let s=emptyWorkspace(),n=0;
  const deps={now:"2026-12-30T12:00:00Z",id:()=>`drill-${++n}`};
  const apply=(action,value)=>{s=applyBusinessAction(s,action,value,deps);};
  apply("customer.create",{name:"SYNTHETIC RECOVERY TEST"});
  apply("quote.create",{customerId:s.customers[0].id,item:"Synthetic part",mode:"material",grams:100,costPerKg:20,hours:1,machineRate:0,quantity:2,markup:300,discount:0,designFee:0});
  apply("quote.convert",{id:s.quotes[0].id,dueDate:"2027-01-05",priority:"Rush"});
  const order=s.orders[0].id;
  apply("payment.record",{id:order,amount:5,method:"Cash",date:"2026-12-30"});
  apply("inventory.create",{kind:"retail",brand:"Synthetic",material:"PLA",color:"Blue",weightGrams:1000,cost:10,threshold:1,rolls:4});
  apply("retail.sale",{inventoryId:s.inventory[0].id,rolls:1,unitPrice:15,date:"2026-12-30",method:"Cash"});
  apply("inventory.create",{kind:"production",brand:"Synthetic",material:"PLA",color:"White",weightGrams:1000,cost:20,threshold:100,remainingGrams:1000});
  apply("inventory.usage",{id:s.inventory[0].id,grams:100,orderId:order,reason:"Synthetic usage"});
  apply("expense.create",{description:"Synthetic expense",kind:"Direct job cost",category:"Packaging",orderId:order,amount:2,date:"2026-12-30",method:"Cash"});
  apply("planner.rename",{id:"slot-1",name:"Synthetic printer"});
  apply("bridge.map",{slotId:"slot-1",bridgeName:"Synthetic bridge"});
  apply("job.create",{orderId:order,printerId:"slot-1",title:"Synthetic plate",startLocal:"2026-12-30T10:00",durationMinutes:90,units:1});
  apply("event.create",{title:"Synthetic event",type:"Market",priority:"Standard",allDay:true,startDate:"2027-01-02",endDate:"2027-01-03"});
  apply("maintenance.profile",{printerId:"slot-1",meterHours:500});
  apply("maintenance.task.create",{printerId:"slot-1",title:"Synthetic service",type:"Cleaning",intervalDays:30,firstDueDate:"2026-12-30",intervalHours:100,firstDueHours:500});
  apply("maintenance.service",{taskId:s.maintenanceTasks[0].id,date:"2026-12-30",meterHours:500,expenseMode:"none"});
  const alert=savedPriorities(s,Date.parse(deps.now)).find(a=>a.reviewable);
  if(alert)apply("priority.review",{id:alert.id,signature:alert.signature,reviewed:true});
  return s;
}
export async function runRecoveryDrill({userId,env=process.env,redis,readWorkspace}){
  authorizeRecovery(userId,env);
  const original=recoveryFixture();
  const backup=await createBackup(original,"Synthetic drill");
  return roundTrip({backup,redis,readWorkspace,kind:"synthetic"});
}
// The only server inputs from a downloaded backup are revision and checksum.
// No imported records, caller-controlled keys, or production restore capability.
export async function runMatchedBackupDrill({userId,env=process.env,redis,readWorkspace,proof}){
  authorizeRecovery(userId,env);
  if(!validRecoveryProof(proof))throw new BusinessError("Select a verified Preview backup of the current workspace.",400);
  const source=workspaceKey(userId,env);
  const raw=await redis.get(source);
  if(raw===null)throw new BusinessError("No saved workspace exists to match. No rehearsal was run.",409);
  const original=decodeWorkspace(raw);
  const backup=await createBackup(original,"Preview");
  if(original.revision!==proof.revision||backup.sha256!==proof.sha256)throw new BusinessError("Backup does not match the current saved workspace. Refresh, download a new backup, and verify it. No temporary copy was created.",409);
  return roundTrip({backup,redis,readWorkspace,kind:"matched"});
}
export function validRecoveryProof(proof){
  return !!proof&&typeof proof==="object"&&Object.keys(proof).length===2&&Number.isSafeInteger(proof.revision)&&proof.revision>=0&&typeof proof.sha256==="string"&&/^[a-f0-9]{64}$/.test(proof.sha256);
}
// File-only source: deliberately never fetch or consult a workspace key.
export async function runIndependentBackupDrill({userId,env=process.env,redis,readWorkspace,raw}){
  authorizeRecovery(userId,env);
  const {backup,summary}=await validateIndependentBackup(raw);
  const result=await roundTrip({backup,redis,readWorkspace,kind:"independent"});
  return {...result,source:"downloaded_file",sourceWorkspaceRead:false,counts:summary.counts,exportedAt:summary.exportedAt};
}
async function roundTrip({backup,redis,readWorkspace,kind}){
  const original=backup.workspace;
  const raw=JSON.stringify(backup);
  const check=await verifyBackup(raw);
  if(check.errors.length)throw new Error("Recovery backup invalid.");
  const parsed=JSON.parse(raw).workspace;
  // Separate prefix from every business and Bridge key; UUID and NX prevent overwrites.
  const key="jnc:recovery-drill:v1:"+randomUUID();
  const claimed=await redis.set(key,JSON.stringify(parsed),{nx:true,ex:DRILL_TTL_SECONDS});
  if(claimed!=="OK")throw new Error("Temporary recovery key not acquired.");
  let restored;
  try{
    // Missing temporary data must fail even for an empty revision-zero backup.
    // Pass the actual reader a read capability for exactly this acquired key.
    restored=await readWorkspace(key,{get:async requested=>{
      if(requested!==key)throw new Error("Recovery key mismatch.");
      const value=await redis.get(key);
      if(value==null)throw new Error("Temporary recovery data unavailable.");
      return value;
    }});
    if(!isDeepStrictEqual(restored,original))throw new Error("Recovery content mismatch.");
  }finally{
    // Only the newly acquired key; expiry remains as fallback if deletion fails.
    if(Number(await redis.del(key))!==1)throw new Error("Temporary recovery cleanup not confirmed.");
  }
  if(await redis.get(key)!==null)throw new Error("Temporary recovery cleanup not confirmed.");
  return {status:"passed",kind,revision:restored.revision,collections:collections.length,records:Object.values(check.counts).reduce((a,b)=>a+b,0),cleanup:"confirmed",completedAt:new Date().toISOString()};
}
