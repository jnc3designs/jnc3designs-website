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
test("workspace scope isolates user, preview branch and production; production fails closed",()=>{
  const env={VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"forge-125-command-center"};
  assert.notEqual(workspaceKey("user_A",env),workspaceKey("user_B",env));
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
