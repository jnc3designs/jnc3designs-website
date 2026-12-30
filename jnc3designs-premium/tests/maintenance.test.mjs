import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,normalizeWorkspace,applyBusinessAction} from "../lib/business/model.js";
import {maintenanceProfiles,maintenanceStats,taskDue,latestService} from "../lib/business/maintenance.js";
import {calendarEntries,entriesOnDay} from "../lib/business/calendar.js";
import {financeSummary} from "../lib/business/finance.js";
let n=0;const apply=(s,a,v,now="2026-12-30T12:00:00Z")=>applyBusinessAction(s,a,v,{now,id:()=>String(++n)});
const task={printerId:"slot-1",title:"Clean and inspect",type:"Cleaning",intervalDays:30,firstDueDate:"2026-12-30",intervalHours:100,firstDueHours:500};
const profile=(s,h=500)=>apply(s,"maintenance.profile",{printerId:"slot-1",meterHours:h,notes:"Verified manually"});
const add=s=>apply(s,"maintenance.task.create",task);
const log=(s,fields={})=>apply(s,"maintenance.service",{taskId:s.maintenanceTasks[0].id,date:"2026-12-30",meterHours:500,parts:"Wiper",notes:"Test",expenseMode:"none",...fields});
test("six stable printer profiles and backward-compatible records; unknown is not zero",()=>{
  let s=normalizeWorkspace({revision:1,customers:[],quotes:[],orders:[]});
  assert.equal(maintenanceProfiles(s).length,6);assert.equal(maintenanceProfiles(s)[0].meterHours,undefined);
  s=profile(s,0);assert.equal(maintenanceProfiles(s)[0].meterHours,0);
  s=apply(s,"planner.rename",{id:"slot-1",name:"P1S Main"});assert.equal(maintenanceProfiles(s)[0].name,"P1S Main");assert.equal(maintenanceProfiles(s)[0].meterHours,0);
  assert.throws(()=>apply(s,"maintenance.profile",{printerId:"missing",meterHours:12}));
});
test("date and meter thresholds; manual readings and unknown meter",()=>{
  let s=add(emptyWorkspace());const t=s.maintenanceTasks[0];
  assert.equal(taskDue(s,t,"2026-12-30").status,"Due");assert.equal(taskDue(s,t,"2026-12-01").status,"Meter unknown");
  s=profile(s,491);assert.equal(taskDue(s,t,"2026-12-01").status,"Due soon");s=profile(s,501);assert.equal(taskDue(s,t,"2026-12-01").status,"Overdue");
  assert.equal(maintenanceStats(s,"2026-12-01").overdue.length,1);
});
test("service recurs from actual date and meter; calendar moves without creating events",()=>{
  let s=add(profile(emptyWorkspace()));const t=s.maintenanceTasks[0];
  assert.equal(entriesOnDay(calendarEntries(s),"2026-12-30").filter(e=>e.source==="maintenance").length,1);
  s=log(s);let due=taskDue(s,t,"2026-12-30");assert.equal(due.dueDate,"2027-01-29");assert.equal(due.dueHours,600);assert.equal(s.events.length,0);
  assert.equal(entriesOnDay(calendarEntries(s),"2026-12-30").length,0);assert.equal(entriesOnDay(calendarEntries(s),"2027-01-29").length,1);
  const service=s.maintenanceServices[0];s=apply(s,"maintenance.service.void",{id:service.id,reason:"Entry error"});assert.equal(taskDue(s,t,"2026-12-30").dueDate,"2026-12-30");assert.ok(s.maintenanceServices[0].voidedAt);
  s=apply(s,"maintenance.task.archive",{id:t.id});assert.equal(calendarEntries(s).length,0);s=apply(s,"maintenance.task.restore",{id:t.id});assert.equal(calendarEntries(s).length,1);
});
test("service records paid expense atomically once and links existing without duplicate expense",()=>{
  let s=add(profile(emptyWorkspace()));
  s=log(s,{expenseMode:"new",amount:12.50,paidDate:"2026-12-30",method:"Cash"});
  assert.equal(s.expenses.length,1);assert.equal(s.expenses[0].category,"Maintenance");assert.equal(s.maintenanceServices[0].expenseId,s.expenses[0].id);
  assert.equal(financeSummary(s,"2026-12").outflows,1250);
  assert.throws(()=>log(s,{expenseMode:"existing",expenseId:s.expenses[0].id}));
  const service=s.maintenanceServices[0];s=apply(s,"maintenance.service.void",{id:service.id,reason:"Wrong task"});
  assert.equal(financeSummary(s,"2026-12").outflows,1250);s=log(s,{expenseMode:"existing",expenseId:s.expenses[0].id});assert.equal(s.expenses.length,1);
  s=apply(s,"expense.void",{id:s.expenses[0].id,reason:"Entered twice"});assert.equal(financeSummary(s,"2026-12").outflows,0);assert.ok(latestService(s,s.maintenanceTasks[0].id));
});
test("hour-only tasks never fabricate a calendar date; invalid or future service rejected",()=>{
  let s=apply(profile(emptyWorkspace()),"maintenance.task.create",{...task,intervalDays:"",firstDueDate:""});
  assert.equal(calendarEntries(s).length,0);
  assert.throws(()=>log(s,{meterHours:""}));assert.throws(()=>log(s,{meterHours:501}));assert.throws(()=>log(s,{date:"2027-01-01"}));
  assert.throws(()=>apply(s,"maintenance.task.create",{...task,intervalDays:"",intervalHours:""}));assert.throws(()=>log(s,{expenseMode:"new",amount:0,paidDate:"2026-12-30",method:"Cash"}));
  s=log(s);assert.throws(()=>profile(s,499));
  assert.equal(taskDue(s,s.maintenanceTasks[0],"2026-12-30").dueHours,600);
});
test("date-only service works with no meter and task editing preserves service history",()=>{
  let s=apply(emptyWorkspace(),"maintenance.task.create",{...task,intervalHours:"",firstDueHours:""});
  s=log(s,{meterHours:""});const t=s.maintenanceTasks[0];
  s=apply(s,"maintenance.task.update",{...t,intervalDays:60});
  assert.equal(taskDue(s,s.maintenanceTasks[0],"2026-12-30").dueDate,"2027-02-28");assert.equal(s.maintenanceServices.length,1);
  assert.throws(()=>apply(s,"maintenance.task.update",{...t,intervalHours:100,firstDueHours:500}));
});
