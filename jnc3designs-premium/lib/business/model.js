// The business engine is shared by the UI and server. All monetary records use integer US cents.
export const STAGES = ["Awaiting payment", "Queued", "Printing", "Quality check", "Ready for pickup", "Completed", "Cancelled"];
export const METHODS = ["Cash", "Cash App", "Venmo", "Zelle", "PayPal", "Square", "Other"];
export const MATERIALS = ["PLA", "PLA+", "PETG", "ASA", "ABS", "TPU", "Other"];
export const emptyWorkspace = () => ({ revision: 0, customers: [], quotes: [], orders: [] });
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
  const data = structuredClone(workspace);
  const now = deps.now, id = deps.id;
  const customerFor = customerId => { const c=record(data.customers,customerId,"Customer"); if (c.archived) fail("Customer is archived."); return c; };
  const customerFields = () => ({
    name: text(value.name,"Customer name",150,true), company: text(value.company,"Company",150),
    email: text(value.email,"Email",200), phone: text(value.phone,"Phone",60), notes: text(value.notes,"Notes",2000),
  });
  const orderFields = () => ({ item: text(value.item,"Project",200,true), quantity: number(value.quantity,"Quantity",1,100000,true), dueDate: date(value.dueDate,"Due date"), priority: choice(value.priority,["Standard","Rush"],"Priority"), notes: text(value.notes,"Notes",2000) });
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
      cap(data.quotes); const customer=customerFor(value.customerId); const price=quoteCalculation(value);
      data.quotes.unshift({id:id(),customerId:customer.id,customerName:customer.name,company:customer.company,item:text(value.item,"Project",200,true),notes:text(value.notes,"Notes",2000),...price,createdAt:now,orderId:null}); break;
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
    default: fail("Unknown action.");
  }
  data.revision=workspace.revision+1;
  return data;
}
