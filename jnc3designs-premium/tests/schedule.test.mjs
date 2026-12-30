import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,applyBusinessAction} from "../lib/business/model.js";
import {centralInstant,localInput,planningPrinters,dayWindow,dayCapacity,dueLate} from "../lib/business/schedule.js";
let counter=0;const deps={now:"2026-12-29T16:00:00.000Z",id:()=>String(++counter)};
const apply=(s,a,v)=>applyBusinessAction(s,a,v,deps);
function setup(){
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test"});
  s=apply(s,"order.create",{customerId:s.customers[0].id,item:"Fixture",quantity:5,total:100,dueDate:"2027-01-03",priority:"Rush"});return s;
}
const job=(s,overrides={})=>({orderId:s.orders[0].id,printerId:"slot-1",title:"Plate 1",startLocal:"2026-12-29T10:00",durationMinutes:120,units:2,notes:"",...overrides});
test("Central time parsing and DST, including overnight windows",()=>{
  assert.equal(centralInstant("2026-12-29T10:00"),"2026-12-29T16:00:00.000Z");
  assert.equal(centralInstant("2027-07-01T10:00"),"2027-07-01T15:00:00.000Z");
  assert.equal(centralInstant("2027-03-14T02:30"),null);
  assert.equal(centralInstant("2027-11-07T01:30"),null);
  assert.equal(centralInstant("2027-02-30T10:00"),null);
  assert.equal(localInput("2026-12-29T16:00:00Z"),"2026-12-29T10:00");
  assert.equal((dayWindow("2027-03-14").end-dayWindow("2027-03-14").start)/3600000,23);
  assert.equal((dayWindow("2027-11-07").end-dayWindow("2027-11-07").start)/3600000,25);
});
test("jobs persist with saved order; same-printer overlap rejects, touching times and other slots work",()=>{
  let s=setup();s=apply(s,"job.create",job(s));const id=s.jobs[0].id;
  assert.equal(s.jobs[0].endAt,"2026-12-29T18:00:00.000Z");
  assert.throws(()=>apply(s,"job.create",job(s,{startLocal:"2026-12-29T11:00"})),/conflict/);
  s=apply(s,"job.create",job(s,{startLocal:"2026-12-29T12:00",title:"Plate 2"}));
  s=apply(s,"job.create",job(s,{printerId:"slot-2",title:"Parallel"}));
  assert.equal(s.jobs.length,3);
  assert.throws(()=>apply(s,"job.update",job(s,{id,startLocal:"2026-12-29T13:00"})),/conflict/);
  assert.equal(s.orders[0].stage,"Awaiting payment");
});
test("sixth planning slot requires owner name, names unique, no physical connections",()=>{
  let s=setup();assert.equal(planningPrinters(s).length,6);
  assert.throws(()=>apply(s,"job.create",job(s,{printerId:"slot-6"})),/Confirm/);
  assert.throws(()=>apply(s,"planner.rename",{id:"slot-6",name:"Bambu P1S"}),/distinct/);
  s=apply(s,"planner.rename",{id:"slot-6",name:"My sixth printer"});
  s=apply(s,"job.create",job(s,{printerId:"slot-6"}));
  assert.equal(planningPrinters(s)[5].name,"My sixth printer");assert.equal(s.jobs[0].printerId,"slot-6");
});
test("manual status updates independent of orders and prevent two printing jobs",()=>{
  let s=setup();s=apply(s,"job.create",job(s));const first=s.jobs[0].id;
  s=apply(s,"job.create",job(s,{startLocal:"2026-12-29T12:00",title:"Second"}));const second=s.jobs[0].id;
  assert.throws(()=>apply(s,"job.status",{id:first,status:"Completed"}));
  s=apply(s,"job.status",{id:first,status:"Printing"});
  assert.throws(()=>apply(s,"job.status",{id:second,status:"Printing"}),/Another job/);
  assert.throws(()=>apply(s,"job.update",job(s,{id:first,printerId:"slot-2"})),/cannot change/);
  const o=s.orders[0];assert.throws(()=>apply(s,"order.update",{id:o.id,stage:"Completed",dueDate:o.dueDate,priority:o.priority,notes:""}),/active print jobs/);
  s=apply(s,"job.status",{id:first,status:"Completed"});
  assert.equal(s.jobs.find(j=>j.id===first).actualEndAt,deps.now);assert.equal(s.orders[0].stage,"Awaiting payment");
  s=apply(s,"job.status",{id:second,status:"Printing"});s=apply(s,"job.status",{id:second,status:"Failed"});
  assert.equal(s.jobs[0].status,"Failed");assert.throws(()=>apply(s,"job.status",{id:second,status:"Printing"}));
});
test("old workspace records preserved; capacity clips overnight job and deadline flags correct",()=>{
  let s=setup();delete s.jobs;delete s.planners;
  s=apply(s,"job.create",job(s,{startLocal:"2027-01-03T23:00",durationMinutes:180}));
  assert.equal(s.orders.length,1);assert.equal(s.jobs.length,1);
  assert.equal(dayCapacity(s.jobs,"2027-01-03",5).minutes,60);
  assert.equal(dayCapacity(s.jobs,"2027-01-04",5).minutes,120);
  assert.equal(dueLate(s.jobs[0],s.orders[0]),true);
  s=apply(s,"job.status",{id:s.jobs[0].id,status:"Cancelled"});assert.equal(dayCapacity(s.jobs,"2027-01-03",5).minutes,0);
});
