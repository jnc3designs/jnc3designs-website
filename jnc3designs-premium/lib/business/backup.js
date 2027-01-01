// Read-only backup checks. No import, restore, upload or write capability.
import {emptyWorkspace} from "./model.js";
export const BACKUP_FORMAT="jnc3-command-center-backup";
export const BACKUP_VERSION=1;
export const MAX_WORKSPACE_BYTES=2_000_000;
export const MAX_BACKUP_BYTES=2_010_000;
export const collections=Object.keys(emptyWorkspace()).filter(k=>k!=="revision");
const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const positiveInt=v=>Number.isSafeInteger(v)&&v>=0;
const byteLength=v=>new TextEncoder().encode(v).length;
export function inspectWorkspace(data){
  const errors=[],counts={};
  if(!object(data))return {errors:["Workspace must be an object."],counts,bytes:0};
  const bytes=byteLength(JSON.stringify(data));
  if(bytes>MAX_WORKSPACE_BYTES)errors.push("Workspace exceeds the current storage limit.");
  if(!positiveInt(data.revision))errors.push("Invalid workspace revision.");
  const sets={};
  for(const key of collections){
    const rows=data[key];
    if(!Array.isArray(rows)){errors.push(key+": missing or invalid collection.");continue;}
    counts[key]=rows.length;
    if(rows.length>(key==="movements"?5000:1500))errors.push(key+": collection exceeds the current record limit.");
    const identity=key==="bridgeMappings"?"slotId":key==="maintenanceProfiles"?"printerId":"id";
    const ids=new Set();sets[key]=ids;
    let invalid=0;
    for(const row of rows){
      if(!object(row)||typeof row[identity]!=="string"||!row[identity]||ids.has(row[identity]))invalid++;
      else ids.add(row[identity]);
    }
    if(invalid)errors.push(key+": "+invalid+" invalid or duplicate record identities.");
  }
  const rows=k=>Array.isArray(data[k])?data[k].filter(object):[];
  const ref=(source,field,target,optional=false)=>{
    const bad=rows(source).filter(r=>!(optional&&r[field]==null)&&!sets[target]?.has(r[field])).length;
    if(bad)errors.push(source+": "+bad+" invalid "+field+" references.");
  };
  ref("quotes","customerId","customers");ref("quotes","orderId","orders",true);ref("quotes","inventoryId","inventory",true);
  ref("orders","customerId","customers");ref("orders","quoteId","quotes",true);
  ref("jobs","orderId","orders");ref("movements","itemId","inventory");ref("retailSales","inventoryId","inventory");
  ref("expenses","orderId","orders",true);ref("maintenanceServices","taskId","maintenanceTasks");ref("maintenanceServices","expenseId","expenses",true);
  const orders=rows("orders").filter(o=>!positiveInt(o.totalCents)||!Array.isArray(o.payments)||o.payments.some(p=>!object(p)||!positiveInt(p.amountCents)||p.amountCents===0)||o.payments.reduce((n,p)=>n+(p?.voidedAt?0:p?.amountCents||0),0)>o.totalCents);
  if(orders.length)errors.push("Orders: "+orders.length+" invalid payment or total records.");
  const stock=rows("inventory").filter(r=>!positiveInt(r.weightGrams)||r.weightGrams===0||!positiveInt(r.threshold)||!(r.costCents==null||positiveInt(r.costCents))||(r.kind==="production"?(!positiveInt(r.remainingGrams)||r.remainingGrams>r.weightGrams):r.kind==="retail"?!positiveInt(r.rolls):true));
  if(stock.length)errors.push("Inventory: "+stock.length+" invalid stock or cost records.");
  return {errors,counts,bytes};
}
async function digest(workspace){
  const hash=await globalThis.crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(workspace)));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function createBackup(workspace,environment){
  const audit=inspectWorkspace(workspace);
  if(audit.errors.length)throw new Error("Workspace failed structural checks; export not confirmed.");
  return {format:BACKUP_FORMAT,version:BACKUP_VERSION,environment,exportedAt:new Date().toISOString(),sha256:await digest(workspace),workspace};
}
export async function verifyBackup(raw){
  if(typeof raw!=="string"||byteLength(raw)>MAX_BACKUP_BYTES)throw new Error("Backup file is too large.");
  let file;try{file=JSON.parse(raw);}catch{throw new Error("Backup is not valid JSON.");}
  if(!object(file)||file.format!==BACKUP_FORMAT||file.version!==BACKUP_VERSION)throw new Error("Unsupported backup format. Use a Forge 134 release-review backup.");
  const result=inspectWorkspace(file.workspace);
  if(!/^[a-f0-9]{64}$/.test(file.sha256??"")||await digest(file.workspace??null)!==file.sha256)result.errors.push("Checksum does not match saved workspace contents.");
  return {...result,revision:file.workspace?.revision,environment:typeof file.environment==="string"?file.environment:"Unknown"};
}
