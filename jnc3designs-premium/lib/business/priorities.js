import {localInput,nextDate,isActiveJob,dueLate,planningPrinters} from "./schedule.js";
import {maintenanceStats,maintenanceProfiles} from "./maintenance.js";
import {mappedFleet} from "../bridgeTelemetry.js";
export const PRIORITY_CATEGORIES=["Orders","Payments","Production","Inventory","Maintenance","Calendar","Quotes","Printer telemetry"];
export const PRIORITY_LEVELS=["Urgent","Attention","Plan ahead"];
const rank=Object.fromEntries(PRIORITY_LEVELS.map((l,i)=>[l,i]));
const money=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
const stamp=(at)=>localInput(at).replace("T"," ")+" CT";
const balance=o=>Math.max(0,o.totalCents-(o.payments??[]).filter(p=>!p.voidedAt).reduce((n,p)=>n+p.amountCents,0));
const sortAlerts=rows=>rows.sort((a,b)=>rank[a.level]-rank[b.level]||String(a.due??"9999").localeCompare(String(b.due??"9999"))||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
export function savedPriorities(data,now=Date.now()){
  const today=localInput(now).slice(0,10),soon=nextDate(today,3),oldQuote=nextDate(today,-7);
  const rows=[],orders=new Map(data.orders.map(o=>[o.id,o])),customers=new Map(data.customers.map(c=>[c.id,c])),printers=planningPrinters(data);
  const jobs=(data.jobs??[]).filter(isActiveJob);
  const add=(id,category,level,title,detail,action,href,due=null,context=[])=>{
    const signature=JSON.stringify([level,title,detail,due,...context]);
    rows.push({id,category,level,title,detail,action,href,due,signature,reviewable:true,reviewed:(data.priorityReviews??[]).some(r=>r.id===id&&r.day===today&&r.signature===signature)});
  };
  for(const o of data.orders){
    if(o.stage==="Cancelled")continue;
    const open=o.stage!=="Completed",customer=customers.get(o.customerId)?.name??"Customer";
    const due=o.dueDate;
    if(open&&(o.priority==="Rush"||due<=soon||o.stage==="Ready for pickup")){
      const kind=due<today?"Overdue order":due===today?"Order due today":o.priority==="Rush"?"Rush order":o.stage==="Ready for pickup"?"Ready for pickup":"Order due soon";
      add("order:"+o.id,"Orders",due<=today||o.priority==="Rush"?"Urgent":"Attention",kind+" · "+o.item,customer+" · "+o.stage+" · due "+due+(o.priority==="Rush"?" · RUSH":""),"Review order","/admin/orders",due);
    }
    const owed=balance(o);
    if(owed>0)add("payment:"+o.id,"Payments",o.stage==="Completed"||o.stage==="Ready for pickup"?"Attention":"Plan ahead","Outstanding balance · "+o.item,customer+" · "+money(owed)+" recorded balance · "+o.stage,"Review payment","/admin/orders",null,[owed]);
    if(open&&["Queued","Printing"].includes(o.stage)&&!jobs.some(j=>j.orderId===o.id))
      add("unassigned:"+o.id,"Production",due<=soon||o.priority==="Rush"?"Attention":"Plan ahead","No active print job · "+o.item,"Manual order stage: "+o.stage+" · due "+due,"Review schedule","/admin/schedule",due);
  }
  for(const j of jobs){
    const o=orders.get(j.orderId),printer=printers.find(p=>p.id===j.printerId)?.name??"Planning printer";
    const pastFinish=Date.parse(j.endAt)<=now,pastStart=j.status==="Scheduled"&&Date.parse(j.startAt)<=now,late=dueLate(j,o);
    if(pastFinish||pastStart||late){
      const title=pastFinish?"Past planned finish":pastStart?"Past planned start":"Planned finish after deadline";
      add("job:"+j.id,"Production",pastFinish||late?"Urgent":"Attention",title+" · "+j.title,printer+" · "+j.status+" · planned "+stamp(j.startAt)+" – "+stamp(j.endAt)+(late?" · order due "+o.dueDate:""),"Review print job","/admin/schedule",localInput(j.endAt).slice(0,10),[pastFinish,pastStart,late]);
    }
  }
  for(const i of data.inventory??[]){
    const production=i.kind==="production",quantity=production?i.remainingGrams:i.rolls;
    if(quantity>i.threshold)continue;
    const units=production?"g":"rolls";
    add("stock:"+i.id,"Inventory",quantity===0?"Attention":"Plan ahead",(quantity===0?"Empty stock":"Low stock")+" · "+[i.brand,i.material,i.color].join(" "),quantity+" "+units+" remaining · threshold "+i.threshold+" "+units+" · "+(production?"Production spool":"Retail lot")+(i.label?" · "+i.label:""),"Review stock","/admin/inventory",null,[quantity,i.threshold]);
  }
  const profiles=maintenanceProfiles(data);
  for(const t of maintenanceStats(data,today).tasks){
    if(!["Overdue","Due","Due soon","Meter unknown"].includes(t.status))continue;
    const printer=profiles.find(p=>p.id===t.printerId)?.name??"Planning printer";
    const detail=[printer,t.dueDate?"date "+t.dueDate:null,t.intervalHours!=null?t.dueHours==null?"hour baseline missing":"meter threshold "+t.dueHours+" h":null,t.intervalHours!=null?t.current==null?"current meter unknown":"current meter "+t.current+" h":null].filter(Boolean).join(" · ");
    add("maintenance:"+t.id,"Maintenance",["Overdue","Due"].includes(t.status)?"Urgent":t.status==="Due soon"?"Attention":"Plan ahead",t.status+" · "+t.title,detail,"Review maintenance","/admin/maintenance",t.dueDate,[t.status,t.last?.id]);
  }
  for(const e of data.events??[]){
    if(e.status!=="Planned")continue;
    const start=e.allDay?e.startDate:localInput(e.startAt).slice(0,10);
    const past=e.allDay?e.endDate<today:Date.parse(e.endAt)<=now;
    if(start>soon)continue;
    add("event:"+e.id,"Calendar",past?"Attention":start<=today||e.priority==="Rush"?"Attention":"Plan ahead",(past?"Past planned event":start<=today?"Today's / ongoing event":"Upcoming event")+" · "+e.title,e.type+" · "+(e.allDay?e.startDate+(e.endDate!==e.startDate?" – "+e.endDate:""):stamp(e.startAt)+" – "+stamp(e.endAt))+(e.location?" · "+e.location:""),"Review calendar","/admin/calendar",start,[e.priority,e.updatedAt,past]);
  }
  for(const q of data.quotes??[]){
    if(q.orderId||customers.get(q.customerId)?.archived)continue;
    const created=localInput(q.createdAt).slice(0,10);
    if(created>oldQuote)continue;
    add("quote:"+q.id,"Quotes","Plan ahead","Quote follow-up · "+q.item,(customers.get(q.customerId)?.name??q.customerName)+" · saved "+created+" · not converted · "+money(q.totalCents),"Review quote","/admin/quotes",created);
  }
  return sortAlerts(rows);
}
// Only read existing owner-authorized telemetry. Transient conditions are never persisted or reviewed.
export function telemetryPriorities(data,t){
  if(!data||!t||t.status==="loading")return [];
  const rows=[],add=(id,level,title,detail)=>rows.push({id:"telemetry:"+id,category:"Printer telemetry",level,title,detail,action:"Review printer fleet",href:"/admin/production",reviewable:false,reviewed:false});
  if(!["loaded","empty"].includes(t.status)){
    add("unavailable","Attention","Printer readings unavailable","No current telemetry confirmed. Review owner access or refresh the existing Bridge snapshot; do not infer printer state.");return rows;
  }
  const {fleet}=mappedFleet(data,t.snapshot,t.now,true);
  const unmapped=fleet.filter(p=>!p.bridgeName||p.ambiguous);
  const stale=fleet.filter(p=>p.bridgeName&&!p.ambiguous&&p.health!=="live");
  if(unmapped.length)add("mapping","Plan ahead","Printer mapping needs review",unmapped.map(p=>p.name).join(", ")+" · unmapped or ambiguous; no live state inferred.");
  if(stale.length)add("freshness","Attention","Printer readings not fresh",stale.map(p=>p.name).join(", ")+" · no current state confirmed. Bridge may be stopped; check before restarting.");
  for(const p of fleet.filter(p=>p.health==="live")){
    if(p.operationalState==="needs-attention"||p.operationalState==="paused")
      add(p.id,p.operationalState==="needs-attention"?"Urgent":"Attention",p.name+" · "+(p.operationalState==="paused"?"Reported paused":"Reported needs attention"),"Fresh report only · "+(p.reading?.job||"No job name reported")+" · inspect printer locally.");
    else if(p.operationalState==="unknown")add(p.id,"Attention",p.name+" · Unknown reported state","Fresh report has an unrecognized state; verify locally.");
  }
  return sortAlerts(rows);
}
export function dailyPriorities(data,t,now=Date.now()){return sortAlerts([...savedPriorities(data,now),...telemetryPriorities(data,t)]);}
