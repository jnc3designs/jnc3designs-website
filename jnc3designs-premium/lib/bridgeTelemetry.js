// Server and client share a strict allowlist for the existing Bridge v1 fleet contract.
import {getPrinterHealth,getOperationalState} from "./printerStats.js";
import {planningPrinters} from "./business/schedule.js";
export const BRIDGE_STATE_KEY="jnc:bridge:printers";
export const nameKey=v=>typeof v==="string"?v.trim().toLowerCase():"";
const safeText=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
const safeNumber=(v,min,max)=>{if(v==null||v===""||!["number","string"].includes(typeof v))return null;const n=Number(v);return Number.isFinite(n)&&n>=min&&n<=max?n:null;};
const iso=v=>typeof v==="string"&&/^\d{4}-\d\d-\d\dT/.test(v)&&Number.isFinite(Date.parse(v))?new Date(v).toISOString():null;
export function sanitizeSnapshot(state){
  if(!state||!Array.isArray(state.printers))return null;
  const printers=state.printers.slice(0,100).flatMap(p=>{
    if(!p||typeof p!=="object")return [];
    const name=safeText(p.name,120);if(!name)return [];
    return [{name,state:safeText(p.state,50),job:safeText(p.job,500),lastSeen:iso(p.lastSeen),progress:safeNumber(p.progress,0,100),remainingMinutes:safeNumber(p.remainingMinutes,0,10080),currentLayer:safeNumber(p.currentLayer,0,1000000),totalLayers:safeNumber(p.totalLayers,0,1000000),nozzleTemperature:safeNumber(p.nozzleTemperature,0,500),bedTemperature:safeNumber(p.bedTemperature,0,200)}];
  });
  return {version:safeText(state.version,20),receivedAt:iso(state.receivedAt),timestamp:iso(state.timestamp),printers};
}
export function ownerTelemetryAccess(userId,env=process.env){
  if(!userId)return "signed-out";
  if(!env.JNC_OWNER_USER_ID)return "owner-not-configured";
  return userId===env.JNC_OWNER_USER_ID?"allowed":"forbidden";
}
export function combinedHealth(lastSeen,receivedAt,now=Date.now()){
  const a=getPrinterHealth(lastSeen,now), b=getPrinterHealth(receivedAt,now);
  return a==="offline"||b==="offline"?"offline":a==="stale"||b==="stale"?"stale":"live";
}
// Never infer an identity based on printer model / position. Explicit owner-saved names only.
export function mappedFleet(workspace,snapshot,now=Date.now(),available=true){
  const readings=snapshot?.printers??[], mappings=workspace?.bridgeMappings??[];
  const claimed=new Set();const fleet=planningPrinters(workspace??{}).map(slot=>{
    const bridgeName=mappings.find(m=>m.slotId===slot.id)?.bridgeName??"";
    const matches=bridgeName?readings.filter(r=>nameKey(r.name)===nameKey(bridgeName)):[];
    const duplicatedMapping=bridgeName&&mappings.filter(m=>nameKey(m.bridgeName)===nameKey(bridgeName)).length>1;
    const reading=matches.length===1&&!duplicatedMapping?matches[0]:null;
    if(reading)claimed.add(reading);
    const health=reading&&available?combinedHealth(reading.lastSeen,snapshot.receivedAt,now):"offline";
    const operationalState=reading?getOperationalState(reading.state):"unknown";
    const finish=health==="live"&&operationalState==="printing"&&reading.remainingMinutes!=null&&reading.remainingMinutes>0?Date.parse(reading.lastSeen)+reading.remainingMinutes*60000:null;
    return {...slot,bridgeName,reading,health,operationalState,finishAt:finish!=null&&finish>now?new Date(finish).toISOString():null,ambiguous:matches.length>1||!!duplicatedMapping};
  });
  const fresh=fleet.filter(p=>p.health==="live");
  return {fleet,unmapped:readings.filter(r=>!claimed.has(r)),fresh:fresh.length,printing:fresh.filter(p=>p.operationalState==="printing").length,ready:fresh.filter(p=>p.operationalState==="ready").length,mapped:fleet.filter(p=>p.bridgeName).length,cloudHealth:available?getPrinterHealth(snapshot?.receivedAt,now):"offline"};
}
