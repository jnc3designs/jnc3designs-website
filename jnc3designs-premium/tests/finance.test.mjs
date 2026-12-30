import test from "node:test";
import assert from "node:assert/strict";
import {emptyWorkspace,normalizeWorkspace,applyBusinessAction} from "../lib/business/model.js";
import {centralDate,financeSummary,orderContribution} from "../lib/business/finance.js";
let n=0;const apply=(s,a,v,now="2027-01-01T04:00:00Z")=>applyBusinessAction(s,a,v,{now,id:()=>String(++n)});
function fixture(){
  let s=apply(emptyWorkspace(),"customer.create",{name:"Test"});
  s=apply(s,"order.create",{customerId:s.customers[0].id,item:"Part",quantity:1,total:20,dueDate:"2027-01-05",priority:"Standard"});
  s=apply(s,"inventory.create",{kind:"retail",brand:"Test",material:"PLA",color:"White",weightGrams:1000,cost:10,threshold:1,rolls:4});
  s=apply(s,"inventory.create",{kind:"production",brand:"Test",material:"PLA",color:"Blue",weightGrams:1000,cost:20,threshold:100,remainingGrams:1000});
  return s;
}
const sale=(s,fields={})=>apply(s,"retail.sale",{inventoryId:s.inventory.find(i=>i.kind==="retail").id,rolls:2,unitPrice:15,date:"2026-12-31",method:"Cash",...fields});
const expense=(s,fields={})=>apply(s,"expense.create",{description:"Test expense",kind:"Inventory purchase",category:"Filament / inventory",amount:40,date:"2026-12-31",method:"Cash",...fields});
test("legacy workspaces gain new arrays without losing existing records",()=>{
  const s=normalizeWorkspace({revision:1,customers:[{id:"x"}],orders:[],quotes:[]});
  assert.deepEqual(s.expenses,[]);assert.deepEqual(s.retailSales,[]);assert.equal(s.customers[0].id,"x");
});
test("retail sale and correction are atomic, snapshot cost, preserve audit and reject duplicates",()=>{
  let s=fixture();const lot=s.inventory.find(i=>i.kind==="retail");
  assert.throws(()=>sale(s,{rolls:5}));assert.throws(()=>sale(s,{inventoryId:s.inventory[0].id}));assert.throws(()=>sale(s,{unitPrice:0}));
  s=sale(s);assert.equal(s.inventory.find(i=>i.id===lot.id).rolls,2);
  const r=s.retailSales[0];assert.equal(r.costCents,2000);assert.equal(r.totalCents,3000);
  assert.equal(s.movements[0].saleId,r.id);
  s=apply(s,"inventory.update",{id:lot.id,cost:12,threshold:1});
  assert.equal(s.retailSales[0].costCents,2000);
  s=apply(s,"retail.void",{id:r.id,reason:"Test correction"});assert.equal(s.inventory.find(i=>i.id===lot.id).rolls,4);
  assert.ok(s.retailSales[0].voidedAt);assert.equal(financeSummary(s,"2026-12").retailReceipts,0);
  assert.throws(()=>apply(s,"retail.void",{id:r.id,reason:"Again"}));
});
test("month cashflow uses dates, cash only; production allocation stays separate",()=>{
  let s=fixture();const o=s.orders[0].id;
  s=apply(s,"payment.record",{id:o,amount:10,method:"Cash",date:"2026-12-31"});
  s=apply(s,"payment.record",{id:o,amount:5,method:"Cash",date:"2027-01-01"});
  s=sale(s);s=expense(s);s=expense(s,{kind:"Direct job cost",category:"Packaging",orderId:o,amount:2});
  s=apply(s,"inventory.usage",{id:s.inventory[0].id,grams:100,orderId:o,reason:"Print"});
  const m=financeSummary(s,"2026-12");
  assert.equal(centralDate("2027-01-01T04:00:00Z"),"2026-12-31");
  assert.equal(m.netCash,-200);assert.equal(m.materialCost,200);assert.equal(m.retailCost,2000);assert.equal(m.outstanding,500);
  assert.equal(financeSummary(s,"2027-01").orderReceipts,500);
  const c=orderContribution(s,s.orders[0]);assert.equal(c.contribution,1600);assert.equal(c.directCost,200);
  s=apply(s,"expense.void",{id:s.expenses[0].id,reason:"Correction"});
  assert.equal(financeSummary(s,"2026-12").outflows,4000);assert.equal(orderContribution(s,s.orders[0]).contribution,1800);
});
test("unknown costs and invalid expenses are not silently treated as known",()=>{
  let s=fixture();
  assert.throws(()=>expense(s,{kind:"Direct job cost",orderId:"missing"}));assert.throws(()=>expense(s,{amount:0}));assert.throws(()=>expense(s,{date:"2026-02-30"}));
  s=apply(s,"inventory.update",{id:s.inventory[0].id,cost:"",threshold:100});
  s=apply(s,"inventory.usage",{id:s.inventory[0].id,grams:100,orderId:s.orders[0].id,reason:"Print"});
  assert.equal(financeSummary(s,"2026-12").unknownUsage,1);assert.equal(orderContribution(s,s.orders[0]).unknown,1);
  s=apply(s,"inventory.update",{id:s.inventory[1].id,cost:"",threshold:1});s=sale(s);
  assert.equal(financeSummary(s,"2026-12").unknownSales,1);
});
