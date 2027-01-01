// Planning records are deliberately independent from physical printer identities / JNC Bridge.
export const SCHEDULE_ZONE = "America/Chicago";
export const DEFAULT_PLANNERS = [
  {id:"slot-1",name:"Bambu P1S"},{id:"slot-2",name:"Bambu X1C"},{id:"slot-3",name:"Bambu P2S"},
  {id:"slot-4",name:"Bambu H2D"},{id:"slot-5",name:"Bambu X2D"},{id:"slot-6",name:"Printer 6",confirmed:false},
].map(p=>({...p,confirmed:p.confirmed??true}));
export const planningPrinters = data => DEFAULT_PLANNERS.map(p=>({...p,...(data.planners??[]).find(x=>x.id===p.id)}));
const parts = new Intl.DateTimeFormat("en-CA",{timeZone:SCHEDULE_ZONE,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export function localInput(instant) {
  const p=Object.fromEntries(parts.formatToParts(new Date(instant)).map(({type,value})=>[type,value]));
  return p.year+"-"+p.month+"-"+p.day+"T"+p.hour+":"+p.minute;
}
export function centralInstant(local) {
  if(typeof local!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local))return null;
  const nominal=Date.parse(local+"Z");
  if(!Number.isFinite(nominal)||new Date(nominal).toISOString().slice(0,16)!==local)return null;
  // Central time has two contemporary offsets. Reject nonexistent and repeated DST times.
  const candidates=[5,6].map(offset=>nominal+offset*3600000).filter(ms=>localInput(ms)===local);
  return candidates.length===1?new Date(candidates[0]).toISOString():null;
}
export function nextDate(day,delta=1){
  const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10);
}
export function dayWindow(day){
  const start=centralInstant(day+"T00:00"),end=centralInstant(nextDate(day)+"T00:00");
  return {start:Date.parse(start),end:Date.parse(end)};
}
export const isActiveJob = job => ["Scheduled","Printing"].includes(job.status);
export const overlaps=(a,b)=> Date.parse(a.startAt)<Date.parse(b.endAt)&&Date.parse(b.startAt)<Date.parse(a.endAt);
export const dueLate=(job,order)=>!!order?.dueDate&&localInput(job.endAt).slice(0,10)>order.dueDate;
export const activeOrder = order=>["Awaiting payment","Queued","Printing","Quality check"].includes(order.stage);
export const dayJobs=(jobs,day)=>{const w=dayWindow(day);return jobs.filter(j=>j.status!=="Cancelled"&&Date.parse(j.startAt)<w.end&&Date.parse(j.endAt)>w.start);};
export function dayCapacity(jobs,day,printerCount){
  const w=dayWindow(day);
  const minutes=dayJobs(jobs,day).filter(isActiveJob).reduce((sum,j)=>sum+Math.max(0,Math.min(Date.parse(j.endAt),w.end)-Math.max(Date.parse(j.startAt),w.start))/60000,0);
  return {minutes, capacityMinutes:printerCount*(w.end-w.start)/60000};
}
