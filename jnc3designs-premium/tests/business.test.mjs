import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,applyBusinessAction,quoteCalculation,businessStats,balanceCents,paidCents} from "../lib/business/model.js";
import {workspaceKey} from "../lib/business/scope.js";
let counter=0;const deps={now:"2026-12-28T12:00:00.000Z",id:()=>String(++counter)};
const apply=(s,a,v)=>applyBusinessAction(s,a,v,deps);
const base={mode:"material",grams:222.5,costPerKg:20,hours:6.5,machineRate:.5,quantity:1,markup:300,discount:0,designFee:0};
test("JNC markup uses material cost rounded up and 4x; discount precedes design fee",()=>{
  assert.equal(quoteCalculation(base).totalCents,2000);
  assert.equal(quoteCalculation({...base,quantity:10,discount:25,designFee:30}).totalCents,18000);
  assert.equal(quoteCalculation({...base,mode:"full"}).totalCents,3080);
});
test("workspace scope isolates user, preview branch and production; deployed environments fail closed",()=>{
  const env={VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"forge-125-command-center",JNC_OWNER_USER_ID:"user_A"};
  assert.throws(()=>workspaceKey("user_B",env));
  assert.throws(()=>workspaceKey("user_A",{...env,JNC_OWNER_USER_ID:""}));
  assert.throws(()=>workspaceKey("user_A",{...env,VERCEL_GIT_COMMIT_REF:""}));
  assert.notEqual(workspaceKey("user_A",{}),workspaceKey("user_B",{}));
  assert.notEqual(workspaceKey("user_A",env),workspaceKey("user_A",{...env,VERCEL_GIT_COMMIT_REF:"other"}));
  assert.notEqual(workspaceKey("user_A",env),workspaceKey("user_A",{VERCEL_ENV:"production",JNC_OWNER_USER_ID:"user_A"}));
  assert.throws(()=>workspaceKey("user_B",{VERCEL_ENV:"production",JNC_OWNER_USER_ID:"user_A"}));
  assert.throws(()=>workspaceKey("user_A",{VERCEL_ENV:"production"}));
  assert.throws(()=>workspaceKey(null,env));
});
test("customer to quote to order to partial payment and completion",()=>{
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test customer",email:"test@example.test"});
  const c=s.customers[0];
  s=apply(s,"quote.create",{...base,customerId:c.id,item:"Test part"});
  const q=s.quotes[0];
  s=apply(s,"quote.convert",{id:q.id,dueDate:"2027-01-05",priority:"Rush"});
  assert.equal(s.orders.length,1);const o=s.orders[0];assert.equal(o.totalCents,2000);assert.equal(s.quotes[0].orderId,o.id);
  assert.throws(()=>apply(s,"quote.convert",{id:q.id,dueDate:"2027-01-05",priority:"Rush"}));
  s=apply(s,"payment.record",{id:o.id,amount:10,method:"Cash",date:"2026-12-28"});
  assert.equal(balanceCents(s.orders[0]),1000);
  assert.throws(()=>apply(s,"payment.record",{id:o.id,amount:15,method:"Cash",date:"2026-12-28"}));
  s=apply(s,"payment.record",{id:o.id,amount:10,method:"Zelle",date:"2026-12-28"});
  assert.equal(s.orders[0].stage,"Queued");assert.equal(paidCents(s.orders[0]),2000);
  s=apply(s,"order.update",{id:o.id,stage:"Completed",dueDate:o.dueDate,priority:o.priority});
  assert.deepEqual(businessStats(s),{customers:1,quotes:0,active:0,received:2000,balance:0});
  assert.equal(s.revision,6);
});
test("payment correction preserves history and updates balances",()=>{
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test"});
  s=apply(s,"order.create",{customerId:s.customers[0].id,item:"Part",quantity:1,total:10,dueDate:"2027-01-05",priority:"Standard"});
  s=apply(s,"payment.record",{id:s.orders[0].id,amount:10,method:"Cash",date:"2026-12-28"});
  const o=s.orders[0];s=apply(s,"payment.void",{id:o.id,paymentId:o.payments[0].id,reason:"Data entry error"});
  assert.equal(balanceCents(s.orders[0]),1000);assert.equal(s.orders[0].payments.length,1);assert.ok(s.orders[0].payments[0].voidedAt);
  assert.equal(s.orders[0].stage,"Awaiting payment");
});
test("invalid pricing, dates, customer references and payment methods are rejected",()=>{
  assert.throws(()=>quoteCalculation({...base,quantity:0}));
  assert.throws(()=>quoteCalculation({...base,discount:101}));
  assert.throws(()=>apply(emptyWorkspace(),"customer.create",{name:""}));
  assert.throws(()=>apply(emptyWorkspace(),"order.create",{customerId:"missing"}));
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test"});
  assert.throws(()=>apply(s,"order.create",{customerId:s.customers[0].id,item:"Part",quantity:1,total:10,dueDate:"2027-02-30",priority:"Rush"}));
  s=apply(s,"customer.archive",{id:s.customers[0].id});
  assert.throws(()=>apply(s,"quote.create",{...base,customerId:s.customers[0].id,item:"Part"}));
});

const prod={kind:"production",brand:"ZYLtech",material:"PLA",color:"Blue",label:"P1S",weightGrams:1000,remainingGrams:850,cost:20,threshold:200};
const retail={kind:"retail",brand:"ZYLtech",material:"PLA",color:"Blue",weightGrams:1000,rolls:2,cost:20,threshold:1};
test("old workspaces upgrade without changing customer or order records",()=>{
  const old={revision:4,customers:[{id:"prior",name:"Test"}],quotes:[],orders:[{id:"order"}]};
  const s=apply(old,"inventory.create",prod);
  assert.deepEqual(s.customers,old.customers);assert.deepEqual(s.orders,old.orders);assert.equal(s.revision,5);
  assert.equal(s.inventory[0].remainingGrams,850);assert.equal(s.movements[0].delta,850);
  assert.equal(old.inventory,undefined);
});
test("transfer creates one full production spool and deducts retail atomically",()=>{
  let s=apply(emptyWorkspace(),"inventory.create",retail);
  const id=s.inventory[0].id;
  s=apply(s,"inventory.transfer",{id,label:"Rack 1",threshold:100});
  assert.equal(s.inventory.find(i=>i.id===id).rolls,1);
  assert.equal(s.inventory[0].remainingGrams,1000);assert.equal(s.inventory[0].costCents,2000);
  assert.equal(s.movements[0].delta,1000);assert.equal(s.movements[1].delta,-1);
  s=apply(s,"inventory.transfer",{id,label:"Rack 2",threshold:100});
  assert.throws(()=>apply(s,"inventory.transfer",{id,threshold:100}),/No retail roll/);
});
test("usage deducts actual grams with order linkage and cost; invalid deductions rejected",()=>{
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test"});
  s=apply(s,"order.create",{customerId:s.customers[0].id,item:"Adapter",quantity:2,total:20,dueDate:"2027-01-03",priority:"Standard"});
  s=apply(s,"inventory.create",prod);
  const id=s.inventory[0].id,orderId=s.orders[0].id;
  s=apply(s,"inventory.usage",{id,orderId,grams:700,reason:"Plate 1"});
  assert.equal(s.inventory[0].remainingGrams,150);assert.equal(s.movements[0].orderId,orderId);assert.equal(s.movements[0].costCents,1400);
  assert.throws(()=>apply(s,"inventory.usage",{id,orderId,grams:151,reason:"Plate 2"}));
  assert.throws(()=>apply(s,"inventory.usage",{id,orderId:"not-real",grams:10,reason:"Plate 2"}));
  s=apply(s,"inventory.adjust",{id,balance:160,reason:"Scale verification"});
  assert.equal(s.inventory[0].remainingGrams,160);assert.equal(s.movements[0].delta,10);
});
test("catalog import preserves unknown actual cost, rejects duplicate import and is atomic",()=>{
  const row={...retail,catalogId:"23",cost:""};
  let s=apply(emptyWorkspace(),"inventory.import",{rows:[row]});
  assert.equal(s.inventory[0].costCents,null);
  assert.throws(()=>apply(s,"inventory.import",{rows:[{...row,catalogId:"24"},row]}),/already imported/);
  assert.equal(s.inventory.length,1);
});
test("inventory quote uses server-side purchase cost, snapshots price, does not deduct stock",()=>{
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test"});
  s=apply(s,"inventory.create",{...prod,weightGrams:500,remainingGrams:400,cost:10});
  const id=s.inventory[0].id;
  s=apply(s,"quote.create",{...base,inventoryId:id,costPerKg:999,customerId:s.customers[0].id,item:"Part"});
  assert.equal(s.quotes[0].costPerKg,2000);assert.equal(s.quotes[0].totalCents,2000);assert.equal(s.inventory[0].remainingGrams,400);
  s=apply(s,"inventory.update",{id,cost:15,threshold:100,label:"New label"});assert.equal(s.quotes[0].costPerKg,2000);
});
test("void usage restores grams once and preserves movement history",()=>{
  let s=apply(emptyWorkspace(),"inventory.create",prod);const id=s.inventory[0].id;
  s=apply(s,"inventory.usage",{id,grams:200,reason:"Wrong spool"});
  const movement=s.movements[0].id;
  s=apply(s,"inventory.voidUsage",{id:movement,reason:"Recorded on wrong spool"});
  assert.equal(s.inventory[0].remainingGrams,850);assert.equal(s.movements[0].delta,200);
  assert.ok(s.movements.find(m=>m.id===movement).voidedAt);
  assert.throws(()=>apply(s,"inventory.voidUsage",{id:movement,reason:"Duplicate correction"}));
});
