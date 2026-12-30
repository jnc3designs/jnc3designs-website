import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,normalizeWorkspace,applyBusinessAction} from "../lib/business/model.js";
import {savedPriorities,telemetryPriorities,dailyPriorities} from "../lib/business/priorities.js";
let n=0;const now="2026-12-30T18:00:00Z",ms=Date.parse(now);
const apply=(s,a,v,time=now)=>applyBusinessAction(s,a,v,{now:time,id:()=>String(++n)});
const customer=s=>apply(s,"customer.create",{name:"Test customer"});
const order=(s,fields={})=>apply(s,"order.create",{customerId:s.customers[0].id,item:"Test order",quantity:1,total:20,dueDate:"2026-12-30",priority:"Standard",...fields});
const alert=(s,id,t=ms)=>savedPriorities(s,t).find(a=>a.id===id);
test("empty workspace is empty, stale/unknown telemetry is not an all-clear",()=>{
  const s=normalizeWorkspace({revision:0,customers:[],orders:[],quotes:[]});
  assert.deepEqual(s.priorityReviews,[]);assert.deepEqual(savedPriorities(s,ms),[]);
  const rows=dailyPriorities(s,{status:"error",now:ms},ms);assert.equal(rows.length,1);assert.match(rows[0].title,/unavailable/);
  assert.equal(rows[0].reviewable,false);
});
test("order deadlines and payments derived from records; completion, cancellation and payment correction update alerts",()=>{
  let s=order(customer(emptyWorkspace()));const o=s.orders[0];
  assert.equal(alert(s,"order:"+o.id).level,"Urgent");assert.match(alert(s,"payment:"+o.id).detail,/\$20\.00/);
  s=apply(s,"payment.record",{id:o.id,amount:20,method:"Cash",date:"2026-12-30"});assert.equal(alert(s,"payment:"+o.id),undefined);assert.ok(alert(s,"unassigned:"+o.id));
  s=apply(s,"order.update",{id:o.id,stage:"Completed",dueDate:o.dueDate,priority:"Standard"});
  assert.equal(alert(s,"order:"+o.id),undefined);assert.equal(alert(s,"unassigned:"+o.id),undefined);
  s=apply(s,"payment.void",{id:o.id,paymentId:s.orders[0].payments[0].id,reason:"Test"});assert.equal(alert(s,"payment:"+o.id).level,"Attention");
  s=apply(s,"order.update",{id:o.id,stage:"Cancelled",dueDate:o.dueDate,priority:"Standard"});assert.equal(savedPriorities(s,ms).length,0);
});
test("review is scoped to day and exact condition, source unchanged, stale review rejected",()=>{
  let s=order(customer(emptyWorkspace()));const id="payment:"+s.orders[0].id,a=alert(s,id);
  const original=structuredClone(s.orders);
  s=apply(s,"priority.review",{id,signature:a.signature,reviewed:true});assert.equal(alert(s,id).reviewed,true);assert.deepEqual(s.orders,original);
  assert.equal(alert(s,id,Date.parse("2026-12-31T06:01:00Z")).reviewed,false);
  s=apply(s,"payment.record",{id:s.orders[0].id,amount:5,date:"2026-12-30",method:"Cash"});
  assert.equal(alert(s,id).reviewed,false);assert.throws(()=>apply(s,"priority.review",{id,signature:a.signature,reviewed:true}));
  const current=alert(s,id);s=apply(s,"priority.review",{id,signature:current.signature,reviewed:true});assert.equal(alert(s,id).reviewed,true);
  s=apply(s,"priority.review",{id,signature:current.signature,reviewed:false});assert.equal(alert(s,id).reviewed,false);
  assert.throws(()=>apply(s,"priority.review",{id:"telemetry:unavailable",signature:"fake",reviewed:true}));
});
test("planned time and order risk use schedule, ignore cancelled or finished jobs",()=>{
  let s=order(customer(emptyWorkspace()),{dueDate:"2026-12-30",priority:"Rush"});
  s=apply(s,"job.create",{orderId:s.orders[0].id,printerId:"slot-1",title:"Test print",startLocal:"2026-12-30T09:00",durationMinutes:60,units:1});
  const j=s.jobs[0];assert.equal(alert(s,"job:"+j.id).level,"Urgent");assert.match(alert(s,"job:"+j.id).title,/Past planned finish/);
  s=apply(s,"job.status",{id:j.id,status:"Cancelled"});assert.equal(alert(s,"job:"+j.id),undefined);
});
test("stock threshold, maintenance and events resolve as their saved source changes",()=>{
  let s=apply(emptyWorkspace(),"inventory.create",{kind:"retail",brand:"Test",material:"PLA",color:"White",weightGrams:1000,cost:10,threshold:2,rolls:1});
  const lot=s.inventory[0];assert.equal(alert(s,"stock:"+lot.id).level,"Plan ahead");
  s=apply(s,"inventory.adjust",{id:lot.id,balance:3,reason:"Restocked"});assert.equal(alert(s,"stock:"+lot.id),undefined);
  s=apply(s,"maintenance.task.create",{printerId:"slot-1",title:"Test inspection",type:"Inspection",intervalDays:30,firstDueDate:"2026-12-30",intervalHours:"",firstDueHours:""});
  const t=s.maintenanceTasks[0];assert.equal(alert(s,"maintenance:"+t.id).level,"Urgent");
  s=apply(s,"maintenance.service",{taskId:t.id,date:"2026-12-30",meterHours:"",expenseMode:"none"});assert.equal(alert(s,"maintenance:"+t.id),undefined);
  s=apply(s,"event.create",{title:"Market",type:"Market",priority:"Standard",allDay:true,startDate:"2027-01-02",endDate:"2027-01-02"});const e=s.events[0];assert.equal(alert(s,"event:"+e.id).level,"Plan ahead");
  s=apply(s,"event.status",{id:e.id,status:"Completed"});assert.equal(alert(s,"event:"+e.id),undefined);
});
test("quote reminders only unconverted and at least seven Central calendar days old",()=>{
  let s=customer(emptyWorkspace());const q={customerId:s.customers[0].id,item:"Test quote",mode:"material",grams:100,costPerKg:20,hours:1,machineRate:0,quantity:1,markup:300,discount:0,designFee:0};
  s=apply(s,"quote.create",q,"2026-12-23T18:00:00Z");assert.ok(alert(s,"quote:"+s.quotes[0].id));
  s=apply(s,"quote.convert",{id:s.quotes[0].id,dueDate:"2027-01-05",priority:"Standard"});assert.equal(savedPriorities(s,ms).filter(a=>a.category==="Quotes").length,0);
});
test("telemetry alerts require both fresh timestamps and exact name mapping; stale errors never presented as current",()=>{
  let s=emptyWorkspace();s=apply(s,"bridge.map",{slotId:"slot-1",bridgeName:"Bambu P1S"});
  const snap={receivedAt:now,printers:[{name:"Bambu P1S",state:"FAILED",lastSeen:now,job:"Test print"}]};
  let rows=telemetryPriorities(s,{status:"loaded",snapshot:snap,now:ms});assert.ok(rows.some(a=>a.id==="telemetry:slot-1"&&a.level==="Urgent"));assert.ok(rows.some(a=>a.id==="telemetry:mapping"));
  rows=telemetryPriorities(s,{status:"loaded",snapshot:snap,now:ms+300000});assert.ok(rows.some(a=>a.id==="telemetry:freshness"));assert.ok(!rows.some(a=>a.id==="telemetry:slot-1"));
  rows=telemetryPriorities(s,{status:"error",snapshot:snap,now:ms});assert.equal(rows.length,1);assert.equal(rows[0].id,"telemetry:unavailable");
});
