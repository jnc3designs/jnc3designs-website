import {maintenanceCalendar} from "./maintenance.js";
import {localInput,nextDate,planningPrinters,dayWindow} from "./schedule.js";
export const EVENT_TYPES=["Market","Pickup","Delivery","Maintenance","Business"];
export const EVENT_STATUSES=["Planned","Completed","Cancelled"];
export const CALENDAR_TYPES=["Order deadline","Print job",...EVENT_TYPES];
export const todayCentral=()=>localInput(Date.now()).slice(0,10);
export function calendarDays(day,view){
  if(view==="day")return [day];
  const first=view==="month"?day.slice(0,7)+"-01":day;
  const weekday=new Date(first+"T12:00:00Z").getUTCDay();
  const start=nextDate(first,-weekday);
  return Array.from({length:view==="month"?42:7},(_,i)=>nextDate(start,i));
}
export function shiftCalendar(day,view,delta){
  if(view!=="month")return nextDate(day,delta*(view==="week"?7:1));
  const d=new Date(day.slice(0,7)+"-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth()+delta);
  return d.toISOString().slice(0,10);
}
export function calendarEntries(data,{closed=false,types=CALENDAR_TYPES}={}){
  const printers=planningPrinters(data),customers=new Map(data.customers.map(c=>[c.id,c.name])),orders=new Map(data.orders.map(o=>[o.id,o]));
  const entries=[
    ...data.orders.filter(o=>o.dueDate&&o.stage!=="Cancelled"&&(closed||o.stage!=="Completed")).map(o=>({key:"order:"+o.id,id:o.id,type:"Order deadline",title:o.item,detail:customers.get(o.customerId)||"Customer order",startDate:o.dueDate,endDate:o.dueDate,allDay:true,status:o.stage,priority:o.priority,source:"order"})),
    ...(data.jobs??[]).filter(j=>j.status!=="Cancelled"&&(closed||!["Completed","Failed"].includes(j.status))).map(j=>({key:"job:"+j.id,id:j.id,type:"Print job",title:j.title,detail:printers.find(p=>p.id===j.printerId)?.name||"Planning printer",startAt:j.startAt,endAt:j.endAt,allDay:false,status:j.status,priority:orders.get(j.orderId)?.priority||"Standard",source:"job"})),
    ...maintenanceCalendar(data),
    ...(data.events??[]).filter(e=>closed||(!["Completed","Cancelled"].includes(e.status))).map(e=>({...e,key:"event:"+e.id,source:"event",detail:e.location||orders.get(e.orderId)?.item||""}))
  ];
  return entries.filter(e=>types.includes(e.type));
}
export function entriesOnDay(entries,day){
  const w=dayWindow(day);
  const contains=e=>e.allDay?e.startDate<=day&&e.endDate>=day:Date.parse(e.startAt)<w.end&&Date.parse(e.endAt)>w.start;
  return entries.filter(contains).sort((a,b)=>Number(b.priority==="Rush")-Number(a.priority==="Rush")||Number(b.allDay)-Number(a.allDay)||(a.startAt||a.startDate).localeCompare(b.startAt||b.startDate)||a.title.localeCompare(b.title));
}
export function calendarTime(entry,day){
  if(entry.allDay)return "All day";
  const w=dayWindow(day),fmt=v=>new Date(v).toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"});
  const start=Date.parse(entry.startAt),end=Date.parse(entry.endAt);
  return (start<w.start?"Continues":fmt(start))+" – "+(end>=w.end?"Midnight":fmt(end));
}
