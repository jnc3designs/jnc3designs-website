import {paidCents,balanceCents} from "./model.js";
export const centralDate = (value=new Date()) => {
  const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(value));
  const get=type=>parts.find(p=>p.type===type).value;
  return get("year")+"-"+get("month")+"-"+get("day");
};
const active=rows=>rows.filter(r=>!r.voidedAt);
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]??0),0);
export function financeSummary(data,month){
  const inMonth=date=>date?.slice(0,7)===month;
  const payments=data.orders.flatMap(o=>o.payments.map(p=>({...p,orderId:o.id,label:o.item}))).filter(p=>inMonth(p.date));
  const expenses=(data.expenses??[]).filter(e=>inMonth(e.date));
  const sales=(data.retailSales??[]).filter(s=>inMonth(s.date));
  const usage=active(data.movements??[]).filter(m=>m.type==="usage"&&inMonth(centralDate(m.at)));
  const orderReceipts=sum(active(payments),"amountCents"), retailReceipts=sum(active(sales),"totalCents"), outflows=sum(active(expenses),"amountCents");
  return {payments,expenses,sales,orderReceipts,retailReceipts,outflows,netCash:orderReceipts+retailReceipts-outflows,
    outstanding:data.orders.filter(o=>o.stage!=="Cancelled").reduce((n,o)=>n+balanceCents(o),0),
    materialCost:sum(usage,"costCents"),unknownUsage:usage.filter(m=>m.costCents==null).length,
    retailCost:sum(active(sales),"costCents"),unknownSales:active(sales).filter(s=>s.costCents==null).length,
    expenseKinds:Object.fromEntries(["Inventory purchase","Direct job cost","Overhead"].map(k=>[k,sum(active(expenses).filter(e=>e.kind===k),"amountCents")]))};
}
export function orderContribution(data,order){
  const usage=active(data.movements??[]).filter(m=>m.type==="usage"&&m.orderId===order.id);
  const direct=active(data.expenses??[]).filter(e=>e.kind==="Direct job cost"&&e.orderId===order.id);
  const material=sum(usage,"costCents"),directCost=sum(direct,"amountCents");
  const unknown=usage.filter(m=>m.costCents==null).length;
  const quote=data.quotes.find(q=>q.id===order.quoteId);
  return {material,directCost,unknown,usageCount:usage.length,paid:paidCents(order),balance:balanceCents(order),contribution:order.totalCents-material-directCost,
    quoteEstimate:quote?(quote.materialCents+quote.machineCents)*quote.quantity:null};
}
