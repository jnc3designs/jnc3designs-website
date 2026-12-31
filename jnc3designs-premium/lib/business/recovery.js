// Synthetic recovery rehearsal only. No caller-provided records or storage keys.
import {randomUUID} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {applyBusinessAction,emptyWorkspace,BusinessError} from "./model.js";
import {createBackup,verifyBackup,collections} from "./backup.js";
import {savedPriorities} from "./priorities.js";
import {workspaceKey} from "./scope.js";
export const DRILL_TTL_SECONDS=900;
export function authorizeRecovery(userId,env=process.env){
  if(env.VERCEL_ENV!=="preview")throw new BusinessError("Recovery rehearsal is enabled only in Preview.",403);
  workspaceKey(userId,env);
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
  const raw=JSON.stringify(await createBackup(original,"Synthetic drill"));
  const check=await verifyBackup(raw);
  if(check.errors.length)throw new Error("Synthetic backup invalid.");
  const parsed=JSON.parse(raw).workspace;
  // Separate prefix from every business and Bridge key; UUID and NX prevent overwrites.
  const key="jnc:recovery-drill:v1:"+randomUUID();
  const claimed=await redis.set(key,JSON.stringify(parsed),{nx:true,ex:DRILL_TTL_SECONDS});
  if(claimed!=="OK")throw new Error("Temporary recovery key not acquired.");
  let restored;
  try{
    restored=await readWorkspace(key,redis);
    if(!isDeepStrictEqual(restored,original))throw new Error("Recovery content mismatch.");
  }finally{
    // Only the newly acquired key; expiry remains as fallback if deletion fails.
    if(Number(await redis.del(key))!==1)throw new Error("Temporary recovery cleanup not confirmed.");
  }
  if(await redis.get(key)!==null)throw new Error("Temporary recovery cleanup not confirmed.");
  return {status:"passed",revision:restored.revision,collections:collections.length,records:Object.values(check.counts).reduce((a,b)=>a+b,0),cleanup:"confirmed",completedAt:new Date().toISOString()};
}
