import {savedPriorities} from "./priorities.js";
import {MAINTENANCE_TYPES, latestService} from "./maintenance.js";
import {EVENT_TYPES,EVENT_STATUSES} from "./calendar.js";
import {planningPrinters, isActiveJob, overlaps, activeOrder, centralInstant, localInput} from "./schedule.js";
// The business engine is shared by the UI and server. All monetary records use integer US cents.
export const STAGES = ["Awaiting payment", "Queued", "Printing", "Quality check", "Ready for pickup", "Completed", "Cancelled"];
export const METHODS = ["Cash", "Cash App", "Venmo", "Zelle", "PayPal", "Square", "Other"];
export const EXPENSE_KINDS = ["Inventory purchase", "Direct job cost", "Overhead"];
export const EXPENSE_CATEGORIES = ["Filament / inventory", "Packaging", "Shipping", "Design / prototyping", "Equipment", "Maintenance", "Market fees", "Software", "Utilities", "Other"];
export const MATERIALS = ["PLA", "PLA+", "PETG", "ASA", "ABS", "TPU", "Other"];
export const emptyWorkspace = () => ({ revision: 0, customers: [], quotes: [], orders: [], inventory: [], movements: [], jobs: [], planners: [], bridgeMappings: [], expenses: [], retailSales: [], events: [], maintenanceProfiles: [], maintenanceTasks: [], maintenanceServices: [], priorityReviews: [] });
export function normalizeWorkspace(workspace) { return {...workspace, inventory: workspace.inventory ?? [], movements: workspace.movements ?? [], jobs: workspace.jobs ?? [], planners: workspace.planners ?? [], bridgeMappings: workspace.bridgeMappings ?? [], expenses: workspace.expenses ?? [], retailSales: workspace.retailSales ?? [], events: workspace.events ?? [], maintenanceProfiles: workspace.maintenanceProfiles ?? [], maintenanceTasks: workspace.maintenanceTasks ?? [], maintenanceServices: workspace.maintenanceServices ?? [], priorityReviews: workspace.priorityReviews ?? []}; }
export const usd = cents => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
export class BusinessError extends Error { constructor(message, status=400) { super(message); this.status=status; } }
const fail = (message, status) => { throw new BusinessError(message, status); };
const text = (value, label, max, required=false) => {
  if (typeof value !== "string" && value != null) fail(label + " must be text.");
  const result = String(value ?? "").trim();
  if (required && !result) fail(label + " is required.");
  if (result.length > max) fail(label + " is too long.");
  return result;
};
const number = (value, label, min, max, integer=false) => {
  if (value === "" || value == null || !["string","number"].includes(typeof value)) fail(label + " is required.");
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) fail(label + " is invalid.");
  return n;
};
const cents = (value, label) => Math.round(number(value, label, 0, 1e6) * 100);
const date = (value, label) => {
  const s = text(value, label, 10, true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)) || new Date(s).toISOString().slice(0,10) !== s) fail(label + " is invalid.");
  return s;
};
const choice = (value, choices, label) => { if (!choices.includes(value)) fail(label + " is invalid."); return value; };
const record = (records, id, label) => { const item = records.find(x => x.id === id); if (!item) fail(label + " not found.", 404); return item; };
const cap = (records) => { if (records.length >= 1500) fail("Workspace record limit reached. Export your records and contact support.", 409); };
export const stockAmount = item => item.kind==="production" ? item.remainingGrams : item.rolls;
export const stockLow = item => stockAmount(item)<=item.threshold;
export const spoolLabel = item => [item.brand,item.material,item.color].join(" ");
export const costPerKg = item => item.costCents==null ? null : Math.round(item.costCents*1000/item.weightGrams)/100;
export function inventoryStats(workspace) {
  const rows=workspace.inventory??[], movements=workspace.movements??[];
  const production=rows.filter(x=>x.kind==="production"), retail=rows.filter(x=>x.kind==="retail");
  const knownValue=rows.reduce((n,x)=>n+(x.costCents==null?0:(x.kind==="production"?Math.round(x.costCents*x.remainingGrams/x.weightGrams):x.costCents*x.rolls)),0);
  return {productionGrams:production.reduce((n,x)=>n+x.remainingGrams,0), productionSpools:production.filter(x=>x.remainingGrams>0).length, retailRolls:retail.reduce((n,x)=>n+x.rolls,0), low:rows.filter(stockLow).length, knownValue, unknown:rows.filter(x=>stockAmount(x)>0&&x.costCents==null).length, usedGrams:movements.filter(x=>x.type==="usage"&&!x.voidedAt).reduce((n,x)=>n-x.delta,0)};
}
export function quoteInventoryInput(workspace,input) {
  if(!input.inventoryId)return input;
  const spool=record(workspace.inventory??[],input.inventoryId,"Production spool");
  if(spool.kind!=="production"||spool.remainingGrams<=0||spool.costCents==null)fail("Select an available production spool with a known cost.");
  return {...input,costPerKg:costPerKg(spool)};
}
export function quoteCalculation(input) {
  const mode = choice(input.mode, ["material", "full"], "Pricing method");
  const grams = number(input.grams,"Filament grams per unit",0,100000);
  const costPerKg = cents(input.costPerKg, "Filament cost per kg");
  const hours = number(input.hours,"Print hours per unit",0,10000);
  const machineRate = cents(input.machineRate,"Machine rate per hour");
  const quantity = number(input.quantity,"Quantity",1,100000,true);
  const markup = number(input.markup,"Markup",0,10000);
  const discount = number(input.discount,"Discount",0,100);
  const designCents = cents(input.designFee,"Design fee");
  const materialCents = Math.round(grams * costPerKg / 1000);
  const machineCents = Math.round(hours * machineRate);
  const baseCents = mode === "material" ? Math.ceil(grams * costPerKg / 1000 / 100) * 100 : materialCents + machineCents;
  const unitCents = Math.round(baseCents * (1 + markup / 100));
  const subtotalCents = unitCents * quantity;
  const discountCents = Math.round(subtotalCents * discount / 100);
  const totalCents = subtotalCents - discountCents + designCents;
  if (!Number.isSafeInteger(totalCents) || totalCents > 100000000) fail("Quote total exceeds $1,000,000.");
  return { mode, grams, costPerKg, hours, machineRate, quantity, markup, discount, designCents, materialCents, machineCents, unitCents, subtotalCents, discountCents, totalCents };
}
export const paidCents = order => order.payments.filter(p=>!p.voidedAt).reduce((sum,p) => sum + p.amountCents,0);
export const balanceCents = order => Math.max(0,order.totalCents - paidCents(order));
export function businessStats(workspace) {
  const valid = workspace.orders.filter(o => o.stage !== "Cancelled");
  return { customers: workspace.customers.filter(c => !c.archived).length, quotes: workspace.quotes.filter(q => !q.orderId).length,
    active: valid.filter(o => o.stage !== "Completed").length, received: workspace.orders.reduce((s,o)=>s+paidCents(o),0), balance: valid.reduce((s,o)=>s+balanceCents(o),0) };
}
export function applyBusinessAction(workspace, action, value, deps) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("Invalid request.");
  const data = structuredClone(normalizeWorkspace(workspace));
  const now = deps.now, id = deps.id;
  const customerFor = customerId => { const c=record(data.customers,customerId,"Customer"); if (c.archived) fail("Customer is archived."); return c; };
  const customerFields = () => ({
    name: text(value.name,"Customer name",150,true), company: text(value.company,"Company",150),
    email: text(value.email,"Email",200), phone: text(value.phone,"Phone",60), notes: text(value.notes,"Notes",2000),
  });
  const orderFields = () => ({ item: text(value.item,"Project",200,true), quantity: number(value.quantity,"Quantity",1,100000,true), dueDate: date(value.dueDate,"Due date"), priority: choice(value.priority,["Standard","Rush"],"Priority"), notes: text(value.notes,"Notes",2000) });
  const inventoryFields=(v,kind)=>({
    brand:text(v.brand,"Brand",100,true),material:text(v.material,"Material",80,true),color:text(v.color,"Color",100,true),
    label:text(v.label,"Spool label",80),weightGrams:number(v.weightGrams,"Full roll net grams",1,50000,true),
    costCents:v.cost===""||v.cost==null?null:cents(v.cost,"Purchase cost per roll"),
    threshold:number(v.threshold,"Low-stock threshold",0,kind==="production"?50000:10000,true)
  });
  const move=(item,type,delta,reason,extra={})=>{
    if(data.movements.length>=5000) fail("Movement history limit reached. Export records before continuing.",409);
    data.movements.unshift({id:id(),itemId:item.id,label:spoolLabel(item),kind:item.kind,type,delta,balance:stockAmount(item),reason,at:now,...extra});
  };
  const addInventory=(v,kind,catalogId=null)=>{
    cap(data.inventory);const fields=inventoryFields(v,kind);
    const item={id:id(),kind,...fields,catalogId,createdAt:now,updatedAt:now};
    if(kind==="production"){
      item.remainingGrams=number(v.remainingGrams,"Remaining filament grams",0,item.weightGrams,true);
      if(item.threshold>item.weightGrams)fail("Threshold cannot exceed full spool weight.");
    }else item.rolls=number(v.rolls,"Available rolls",0,10000,true);
    data.inventory.unshift(item);move(item,"opening",stockAmount(item),"Opening stock");return item;
  };
  const jobFields=(value,existing=null)=>{
    const order=record(data.orders,value.orderId,"Customer order");
    if(!activeOrder(order))fail("Select an active production order.");
    const printer=record(planningPrinters(data),value.printerId,"Planning printer");
    if(!printer.confirmed)fail("Confirm this printer's planning name first.");
    const startAt=centralInstant(value.startLocal);
    if(!startAt)fail("Enter a valid Central Time start; repeated or missing daylight-saving hours are not supported.");
    const durationMinutes=number(value.durationMinutes,"Estimated minutes",1,10080,true);
    const endAt=new Date(Date.parse(startAt)+durationMinutes*60000).toISOString();
    const fields={orderId:order.id,printerId:printer.id,title:text(value.title,"Job / plate name",150,true),startAt,endAt,durationMinutes,units:number(value.units,"Planned units",1,order.quantity,true),notes:text(value.notes,"Job notes",1000)};
    if(existing?.status==="Printing"&&(existing.printerId!==fields.printerId||existing.orderId!==fields.orderId||existing.startAt!==startAt))fail("A printing job cannot change its printer, order or planned start. Adjust its estimate or finish it first.");
    const conflict=data.jobs.find(j=>j.id!==existing?.id&&j.printerId===printer.id&&isActiveJob(j)&&overlaps(fields,j));
    if(conflict)fail("Time conflicts with "+conflict.title+". Choose a different printer or start time.",409);
    return fields;
  };
  switch(action) {
    case "customer.create": {
      cap(data.customers);
      const fields=customerFields();
      if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) fail("Enter a valid email.");
      data.customers.unshift({id:id(),...fields,createdAt:now,updatedAt:now,archived:false}); break;
    }
    case "customer.update": {
      const item=record(data.customers,value.id,"Customer");
      const fields=customerFields(); if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) fail("Enter a valid email.");
      Object.assign(item,fields,{updatedAt:now}); break;
    }
    case "customer.archive": {
      const item=record(data.customers,value.id,"Customer"); item.archived=true;item.updatedAt=now;break;
    }
    case "customer.restore": {
      const item=record(data.customers,value.id,"Customer");item.archived=false;item.updatedAt=now;break;
    }
    case "quote.create": {
      cap(data.quotes); const customer=customerFor(value.customerId); const costInput=quoteInventoryInput(data,value); const price=quoteCalculation(costInput);
      const spool=value.inventoryId?record(data.inventory,value.inventoryId,"Production spool"):null;
      data.quotes.unshift({id:id(),customerId:customer.id,customerName:customer.name,company:customer.company,item:text(value.item,"Project",200,true),notes:text(value.notes,"Notes",2000),...price,inventoryId:spool?.id??null,inventoryLabel:spool?spoolLabel(spool):null,createdAt:now,orderId:null}); break;
    }
    case "quote.convert": {
      const q=record(data.quotes,value.id,"Quote");
      if(q.orderId) fail("This quote already has an order.",409);
      customerFor(q.customerId); cap(data.orders);
      const order={id:id(),quoteId:q.id,customerId:q.customerId,item:q.item,quantity:q.quantity,totalCents:q.totalCents,dueDate:date(value.dueDate,"Due date"),priority:choice(value.priority,["Standard","Rush"],"Priority"),notes:q.notes,stage:"Awaiting payment",payments:[],createdAt:now,updatedAt:now};
      data.orders.unshift(order);q.orderId=order.id;break;
    }
    case "order.create": {
      cap(data.orders);const c=customerFor(value.customerId);
      data.orders.unshift({id:id(),quoteId:null,customerId:c.id,...orderFields(),totalCents:cents(value.total,"Order total"),stage:"Awaiting payment",payments:[],createdAt:now,updatedAt:now});break;
    }
    case "order.update": {
      const o=record(data.orders,value.id,"Order");
      const stage=choice(value.stage,STAGES,"Stage");
      if (["Completed","Cancelled","Ready for pickup"].includes(stage)&&data.jobs.some(j=>j.orderId===o.id&&isActiveJob(j)))fail("Finish or cancel active print jobs before closing this order.",409);
      if (stage==="Cancelled" && paidCents(o)>0) fail("Cannot cancel an order with recorded payments. Resolve payment records first.");
      Object.assign(o,{stage,dueDate:date(value.dueDate,"Due date"),priority:choice(value.priority,["Standard","Rush"],"Priority"),notes:text(value.notes,"Notes",2000),updatedAt:now});break;
    }
    case "payment.record": {
      const o=record(data.orders,value.id,"Order"); if(o.stage==="Cancelled") fail("Cannot record a payment on a cancelled order.");
      if (o.payments.length>=100) fail("Payment record limit reached.",409);
      const amountCents=cents(value.amount,"Payment"); if(amountCents<1 || amountCents>balanceCents(o)) fail("Payment must be positive and cannot exceed the outstanding balance.");
      o.payments.push({id:id(),amountCents,method:choice(value.method,METHODS,"Payment method"),date:date(value.date,"Payment date"),note:text(value.note,"Reference",150),recordedAt:now});
      o.updatedAt=now; if(o.stage==="Awaiting payment" && balanceCents(o)===0)o.stage="Queued";break;
    }
    case "payment.void": {
      const o=record(data.orders,value.id,"Order");
      const payment=record(o.payments,value.paymentId,"Payment");
      if(payment.voidedAt) fail("This payment has already been voided.",409);
      const reason=text(value.reason,"Correction reason",250,true);
      payment.voidedAt=now;payment.voidReason=reason;o.updatedAt=now;
      if(o.stage==="Queued" && balanceCents(o)>0)o.stage="Awaiting payment";
      break;
    }
    case "priority.review": {
      if(typeof value.reviewed!=="boolean")fail("Invalid review state.");
      const alert=savedPriorities(data,Date.parse(now)).find(a=>a.id===value.id);
      if(!alert||alert.signature!==value.signature)fail("This priority changed. Refresh before reviewing.",409);
      const day=localInput(now).slice(0,10);
      data.priorityReviews=data.priorityReviews.filter(r=>r.day===day&&r.id!==alert.id);
      if(value.reviewed){cap(data.priorityReviews);data.priorityReviews.push({id:alert.id,signature:alert.signature,day,reviewedAt:now});}
      break;
    }
    case "maintenance.profile": {
      const printer=record(planningPrinters(data),value.printerId,"Planning printer");
      const meterHours=value.meterHours===""||value.meterHours==null?null:Math.round(number(value.meterHours,"Manual meter hours",0,1000000)*100)/100;
      const previous=data.maintenanceProfiles.find(p=>p.printerId===printer.id);
      const maxLogged=Math.max(0,...data.maintenanceServices.filter(r=>r.printerId===printer.id&&!r.voidedAt).map(r=>r.meterHours??0));
      if(meterHours!=null&&meterHours<maxLogged)fail("Meter cannot be below recorded service hours. Correct the service history first.");
      const fields={printerId:printer.id,meterHours,notes:text(value.notes,"Printer notes",1500),updatedAt:now};
      if(previous)Object.assign(previous,fields);else data.maintenanceProfiles.push(fields);break;
    }
    case "maintenance.task.create":
    case "maintenance.task.update": {
      const existing=action==="maintenance.task.update"?record(data.maintenanceTasks,value.id,"Maintenance task"):null;
      if(existing?.archived)fail("Restore this task before editing it.");
      if(!existing)cap(data.maintenanceTasks);
      const printer=record(planningPrinters(data),existing?.printerId??value.printerId,"Planning printer");
      const intervalDays=value.intervalDays===""||value.intervalDays==null?null:number(value.intervalDays,"Interval days",1,3650,true);
      const intervalHours=value.intervalHours===""||value.intervalHours==null?null:Math.round(number(value.intervalHours,"Interval print hours",1,1000000)*100)/100;
      if(intervalDays==null&&intervalHours==null)fail("Specify at least one interval.");
      const firstDueDate=intervalDays==null?null:date(value.firstDueDate,"First due date");
      if(firstDueDate&&(firstDueDate<"2000-01-01"||firstDueDate>"2100-12-31"))fail("First due date is outside the supported calendar range.");
      const firstDueHours=intervalHours==null?null:Math.round(number(value.firstDueHours,"First due meter hours",0,1000000)*100)/100;
      if(existing&&intervalHours!=null&&latestService(data,existing.id)?.meterHours===null)fail("Latest service lacks a meter reading. Create a new hourly task with its own baseline instead.");
      const fields={printerId:printer.id,title:text(value.title,"Task title",150,true),type:choice(value.type,MAINTENANCE_TYPES,"Maintenance category"),intervalDays,intervalHours,firstDueDate,firstDueHours,notes:text(value.notes,"Task notes",1000),updatedAt:now};
      if(existing)Object.assign(existing,fields);else data.maintenanceTasks.unshift({id:id(),...fields,createdAt:now,archived:false});break;
    }
    case "maintenance.task.archive":
    case "maintenance.task.restore": {
      const task=record(data.maintenanceTasks,value.id,"Maintenance task");
      task.archived=action==="maintenance.task.archive";task.updatedAt=now;break;
    }
    case "maintenance.service": {
      cap(data.maintenanceServices);
      const task=record(data.maintenanceTasks,value.taskId,"Maintenance task");
      if(task.archived)fail("Restore this task before logging a service.");
      const printer=record(planningPrinters(data),task.printerId,"Planning printer");
      const serviceDate=date(value.date,"Service date"),today=localInput(now).slice(0,10);
      if(serviceDate>today||serviceDate<"2000-01-01")fail("Service date must be today or earlier.");
      const last=latestService(data,task.id);
      if(last&&serviceDate<last.date)fail("Service date cannot precede the latest service for this task.");
      const meterHours=value.meterHours===""||value.meterHours==null?null:Math.round(number(value.meterHours,"Service meter hours",0,1000000)*100)/100;
      if(task.intervalHours!=null&&meterHours==null)fail("Enter the actual meter reading for hourly maintenance.");
      const profile=data.maintenanceProfiles.find(p=>p.printerId===printer.id);
      if(meterHours!=null&&(profile?.meterHours==null||meterHours>profile.meterHours))fail("Record the current manual printer meter first; service hours cannot exceed it.");
      if(last?.meterHours!=null&&meterHours!=null&&meterHours<last.meterHours)fail("Service meter cannot be below the previous service meter.");
      const service={id:id(),taskId:task.id,printerId:printer.id,title:task.title,type:task.type,date:serviceDate,meterHours,parts:text(value.parts,"Parts / components",200),notes:text(value.notes,"Service notes",1500),expenseId:null,recordedAt:now};
      const expenseMode=choice(value.expenseMode,["none","new","existing"],"Expense option");
      if(expenseMode==="new"){
        cap(data.expenses);const amountCents=cents(value.amount,"Expense paid");
        if(amountCents<1)fail("Paid expense must be positive.");
        const paidDate=date(value.paidDate,"Paid date");if(paidDate>today)fail("Paid date cannot be in the future.");
        const expense={id:id(),kind:"Overhead",orderId:null,category:"Maintenance",description:(printer.name+" · "+task.title).slice(0,200),amountCents,date:paidDate,method:choice(value.method,METHODS,"Payment method"),reference:service.parts.slice(0,150),recordedAt:now,maintenanceServiceId:service.id};
        data.expenses.unshift(expense);service.expenseId=expense.id;
      }else if(expenseMode==="existing"){
        const expense=record(data.expenses,value.expenseId,"Maintenance expense");
        if(expense.voidedAt||expense.category!=="Maintenance"||expense.kind!=="Overhead"||data.maintenanceServices.some(s=>!s.voidedAt&&s.expenseId===expense.id))fail("Select an unlinked, active overhead maintenance expense.");
        service.expenseId=expense.id;
      }
      data.maintenanceServices.unshift(service);break;
    }
    case "maintenance.service.void": {
      const service=record(data.maintenanceServices,value.id,"Service record");
      if(service.voidedAt)fail("Service record already voided.");
      service.voidReason=text(value.reason,"Correction reason",250,true);service.voidedAt=now;break;
    }
    case "event.create":
    case "event.update": {
      const existing=action==="event.update"?record(data.events,value.id,"Calendar event"):null;
      if(existing?.status==="Cancelled")fail("Cancelled events cannot be edited.");
      if(!existing)cap(data.events);
      const type=choice(value.type,EVENT_TYPES,"Event type");
      const title=text(value.title,"Event title",150,true);
      const priority=choice(value.priority,["Standard","Rush"],"Priority");
      if(typeof value.allDay!=="boolean")fail("Select all-day or timed event.");
      const allDay=value.allDay;
      const order=value.orderId?record(data.orders,value.orderId,"Order"):null;
      if(order?.stage==="Cancelled"&&order.id!==existing?.orderId)fail("Select a non-cancelled order.");
      let startDate=null,endDate=null,startAt=null,endAt=null;
      if(allDay){
        startDate=date(value.startDate,"Start date");endDate=date(value.endDate,"End date");
        if(endDate<startDate||Date.parse(endDate)-Date.parse(startDate)>365*86400000)fail("Choose an end date on or after start, within 366 days.");
      }else{
        startAt=centralInstant(value.startLocal);endAt=centralInstant(value.endLocal);
        if(!startAt||!endAt||endAt<=startAt||Date.parse(endAt)-Date.parse(startAt)>366*86400000)fail("Choose valid Central Time start and end within 366 days; end must follow start. Ambiguous DST times are not supported.");
      }
      const fields={type,title,priority,allDay,startDate,endDate,startAt,endAt,orderId:order?.id??null,location:text(value.location,"Location",200),notes:text(value.notes,"Event notes",1000),updatedAt:now};
      if(existing)Object.assign(existing,fields);else data.events.unshift({id:id(),...fields,status:"Planned",createdAt:now});break;
    }
    case "event.status": {
      const event=record(data.events,value.id,"Calendar event");
      const status=choice(value.status,EVENT_STATUSES,"Event status");
      if(event.status==="Cancelled")fail("Cancelled events cannot be changed.");
      if(event.status===status)fail("Event status is unchanged.");
      event.status=status;event.updatedAt=now;break;
    }
    case "expense.create": {
      cap(data.expenses);
      const kind=choice(value.kind,EXPENSE_KINDS,"Expense type");
      const order=kind==="Direct job cost"?record(data.orders,value.orderId,"Order"):null;
      const amountCents=cents(value.amount,"Expense amount");
      if(amountCents<1)fail("Expense must be positive.");
      data.expenses.unshift({id:id(),kind,orderId:order?.id??null,category:choice(value.category,EXPENSE_CATEGORIES,"Category"),description:text(value.description,"Description",200,true),amountCents,date:date(value.date,"Payment date"),method:choice(value.method,METHODS,"Payment method"),reference:text(value.reference,"Reference",150),recordedAt:now});break;
    }
    case "expense.void": {
      const expense=record(data.expenses,value.id,"Expense");
      if(expense.voidedAt)fail("Expense is already voided.",409);
      expense.voidReason=text(value.reason,"Correction reason",250,true);expense.voidedAt=now;break;
    }
    case "retail.sale": {
      cap(data.retailSales);
      const item=record(data.inventory,value.inventoryId,"Retail stock lot");
      if(item.kind!=="retail")fail("Select retail inventory, not production filament.");
      const rolls=number(value.rolls,"Rolls sold",1,item.rolls,true);
      const unitPriceCents=cents(value.unitPrice,"Sale price per roll");
      const totalCents=unitPriceCents*rolls;
      if(totalCents<1||totalCents>100000000)fail("Sale total must be positive and at most $1,000,000.");
      const sale={id:id(),inventoryId:item.id,label:spoolLabel(item),rolls,unitPriceCents,totalCents,costCents:item.costCents==null?null:item.costCents*rolls,date:date(value.date,"Sale date"),method:choice(value.method,METHODS,"Payment method"),reference:text(value.reference,"Reference",150),recordedAt:now};
      item.rolls-=rolls;item.updatedAt=now;
      data.retailSales.unshift(sale);
      move(item,"retail sale",-rolls,"Recorded retail sale",{saleId:sale.id,costCents:sale.costCents});break;
    }
    case "retail.void": {
      const sale=record(data.retailSales,value.id,"Retail sale");
      if(sale.voidedAt)fail("Sale is already voided.",409);
      const item=record(data.inventory,sale.inventoryId,"Retail lot");
      if(item.rolls+sale.rolls>10000)fail("Correction exceeds stock limit. Verify stock first.");
      const reason=text(value.reason,"Correction reason",250,true);
      sale.voidedAt=now;sale.voidReason=reason;item.rolls+=sale.rolls;item.updatedAt=now;
      move(item,"retail sale correction",sale.rolls,reason,{saleId:sale.id,costCents:sale.costCents==null?null:-sale.costCents});break;
    }
    case "inventory.create": {
      addInventory(value,choice(value.kind,["production","retail"],"Inventory type"));break;
    }
    case "inventory.import": {
      if(!Array.isArray(value.rows)||!value.rows.length||value.rows.length>100)fail("Select catalog rows to import.");
      for(const row of value.rows){
        if(!row||typeof row!=="object")fail("Invalid catalog item.");
        const catalogId=text(row.catalogId,"Catalog ID",80,true);
        if(data.inventory.some(x=>x.kind==="retail"&&x.catalogId===catalogId))fail("Catalog item already imported. Adjust its counts instead.",409);
        addInventory(row,"retail",catalogId);
      }
      break;
    }
    case "inventory.update": {
      const item=record(data.inventory,value.id,"Inventory item");
      const cost=value.cost===""||value.cost==null?null:cents(value.cost,"Purchase cost per roll");
      const threshold=number(value.threshold,"Low-stock threshold",0,item.kind==="production"?item.weightGrams:10000,true);
      Object.assign(item,{costCents:cost,threshold,label:text(value.label,"Spool label",80),updatedAt:now});break;
    }
    case "inventory.adjust": {
      const item=record(data.inventory,value.id,"Inventory item");
      const target=number(value.balance,"Verified balance",0,item.kind==="production"?item.weightGrams:10000,true);
      const reason=text(value.reason,"Adjustment reason",250,true),delta=target-stockAmount(item);
      if(!delta)fail("Stock is unchanged.");
      if(item.kind==="production")item.remainingGrams=target;else item.rolls=target;
      item.updatedAt=now;move(item,"adjustment",delta,reason);break;
    }
    case "inventory.usage": {
      const item=record(data.inventory,value.id,"Production spool");
      if(item.kind!=="production")fail("Only production spools can record usage.");
      const grams=number(value.grams,"Grams consumed",1,item.remainingGrams,true);
      const order=value.orderId?record(data.orders,value.orderId,"Order"):null;
      if(order?.stage==="Cancelled")fail("Cannot link usage to a cancelled order.");
      const reason=text(value.reason,"Usage reference",250,true);
      item.remainingGrams-=grams;item.updatedAt=now;
      move(item,"usage",-grams,reason,{orderId:order?.id??null,costCents:item.costCents==null?null:Math.round(item.costCents*grams/item.weightGrams)});break;
    }
    case "inventory.voidUsage": {
      const usage=record(data.movements,value.id,"Stock movement");
      if(usage.type!=="usage"||usage.voidedAt)fail("Only an uncorrected usage entry can be voided.",409);
      const spool=record(data.inventory,usage.itemId,"Production spool");
      const restored=-usage.delta;
      if(spool.remainingGrams+restored>spool.weightGrams)fail("Correction would exceed full spool weight; verify stock first.");
      const reason=text(value.reason,"Correction reason",250,true);
      spool.remainingGrams+=restored;spool.updatedAt=now;
      usage.voidedAt=now;usage.voidReason=reason;
      move(spool,"usage correction",restored,reason,{relatedId:usage.id,orderId:usage.orderId,costCents:usage.costCents==null?null:-usage.costCents});break;
    }
    case "inventory.transfer": {
      const item=record(data.inventory,value.id,"Retail inventory");
      if(item.kind!=="retail"||item.rolls<1)fail("No retail roll available to transfer.");
      cap(data.inventory);
      const threshold=number(value.threshold,"Production low threshold",0,item.weightGrams,true);
      const spool={...item,id:id(),kind:"production",label:text(value.label,"Spool label",80),remainingGrams:item.weightGrams,threshold,sourceRetailId:item.id,createdAt:now,updatedAt:now};
      delete spool.rolls;delete spool.catalogId;
      item.rolls--;item.updatedAt=now;data.inventory.unshift(spool);
      move(item,"transfer",-1,"Transfer to production",{relatedId:spool.id});
      move(spool,"transfer",spool.weightGrams,"Transfer from retail",{relatedId:item.id});break;
    }
    case "bridge.map": {
      const slot=record(planningPrinters(data),value.slotId,"Planning printer");
      if(!slot.confirmed)fail("Confirm the planning printer name first.");
      const bridgeName=text(value.bridgeName,"Exact Bridge name",120);
      if(bridgeName&&data.bridgeMappings.some(m=>m.slotId!==slot.id&&m.bridgeName.toLowerCase()===bridgeName.toLowerCase()))fail("This Bridge name is already assigned to another slot.",409);
      data.bridgeMappings=data.bridgeMappings.filter(m=>m.slotId!==slot.id);
      if(bridgeName)data.bridgeMappings.push({slotId:slot.id,bridgeName,updatedAt:now});
      break;
    }
    case "planner.rename": {
      const slot=record(planningPrinters(data),value.id,"Planning printer");
      const name=text(value.name,"Printer name",80,true);
      if(planningPrinters(data).some(p=>p.id!==slot.id&&p.name.toLowerCase()===name.toLowerCase()))fail("Printer names must be distinct.");
      const existing=data.planners.find(p=>p.id===slot.id);
      const update={id:slot.id,name,confirmed:true};
      if(existing)Object.assign(existing,update);else data.planners.push(update);
      break;
    }
    case "job.create": {
      cap(data.jobs);
      data.jobs.unshift({id:id(),...jobFields(value),status:"Scheduled",createdAt:now,updatedAt:now,actualStartAt:null,actualEndAt:null});
      break;
    }
    case "job.update": {
      const j=record(data.jobs,value.id,"Print job");
      if(!isActiveJob(j))fail("Closed jobs cannot be rescheduled.");
      Object.assign(j,jobFields(value,j),{updatedAt:now});break;
    }
    case "job.status": {
      const j=record(data.jobs,value.id,"Print job");
      const target=choice(value.status,["Printing","Completed","Failed","Cancelled"],"Job status");
      if(!isActiveJob(j))fail("This job is already closed.",409);
      if(target==="Printing"){
        if(j.status!=="Scheduled")fail("Job is already marked printing.");
        const order=record(data.orders,j.orderId,"Order");
        if(!activeOrder(order))fail("Order is no longer active.");
        if(data.jobs.some(x=>x.id!==j.id&&x.printerId===j.printerId&&x.status==="Printing"))fail("Another job is marked printing on this printer. Finish it first.",409);
        j.actualStartAt=now;
      }else if(target==="Completed"||target==="Failed"){
        if(j.status!=="Printing")fail("Mark the job printing before recording its outcome.");
        j.actualEndAt=now;
      }else if(j.status==="Printing")j.actualEndAt=now;
      j.status=target;j.updatedAt=now;break;
    }
    default: fail("Unknown action.");
  }
  data.revision=workspace.revision+1;
  return data;
}
