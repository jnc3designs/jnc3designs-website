"use client";
import {useState} from "react";
import Link from "next/link";
import useBusiness from "./useBusiness";
import {activeOrder,planningPrinters,localInput,nextDate,centralInstant,dayWindow,dayJobs,dayCapacity,dueLate,isActiveJob} from "../../lib/business/schedule";

const dateLabel=d=>new Date(d+"T12:00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
const timeLabel=v=>v?new Date(v).toLocaleString("en-US",{timeZone:"America/Chicago",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}):"—";
const durationLabel=m=>Math.floor(m/60)+"h "+m%60+"m";
const nowInput=()=>localInput(Math.ceil(Date.now()/900000)*900000);
const newForm=(day,printerId="slot-1")=>({orderId:"",printerId,title:"",startLocal:day===localInput(Date.now()).slice(0,10)?nowInput():day+"T08:00",hours:"2",minutes:"0",units:"1",notes:""});
const color=j=>j.status==="Printing"?"sch-printing":j.status==="Completed"?"sch-done":j.status==="Failed"?"sch-failed":"sch-planned";
function Field({label,name,form,set,options,type="text",min,max,step,required=true,disabled=false,wide=false}){
  const props={value:form[name]??"",onChange:e=>set({...form,[name]:e.target.value}),required,disabled};
  return <label className={"biz-field"+(wide?" biz-wide":"")}><span>{label}</span>{options?<select {...props}>{options.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>:type==="textarea"?<textarea {...props} rows={3}/>:<input {...props} type={type} min={min} max={max} step={step}/>}</label>;
}
function Timeline({data,day,select,add}){
  const window=dayWindow(day),jobs=dayJobs(data.jobs,day),slots=planningPrinters(data),span=window.end-window.start;
  const ticks=Array.from({length:Math.floor(span/3600000/4)+1},(_,i)=>window.start+i*4*3600000).filter(ms=>ms<window.end);
  return <div className="sch-timeline-scroll"><div className="sch-timeline"><div className="sch-time-axis"><span>Printer</span><div className="sch-axis-inner">{ticks.map(ms=><span key={ms} style={{left:((ms-window.start)/span*100)+"%"}}>{new Date(ms).toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric"})}</span>)}</div></div>
    {slots.map(p=><div className="sch-lane" key={p.id}><div className="sch-lane-name"><strong>{p.name}</strong><small>{p.confirmed?"Planning slot":"Name required"}</small>{p.confirmed&&<button className="sch-add" onClick={()=>add(p.id)} aria-label={"Schedule job on "+p.name}>+ Job</button>}</div>
      <div className="sch-lane-track">{ticks.map(ms=><i key={ms} aria-hidden="true" style={{left:((ms-window.start)/span*100)+"%"}}/>)}{jobs.filter(j=>j.printerId===p.id).sort((a,b)=>Number(isActiveJob(a))-Number(isActiveJob(b))).map(j=>{
        const start=Math.max(window.start,Date.parse(j.startAt)),end=Math.min(window.end,Date.parse(j.endAt));const order=data.orders.find(o=>o.id===j.orderId);
        return <button key={j.id} className={"sch-bar "+color(j)+(order?.priority==="Rush"?" sch-rush":"")} style={{left:((start-window.start)/span*100)+"%",width:((end-start)/span*100)+"%"}} title={j.title+" · "+j.status+" · "+timeLabel(j.startAt)+" – "+timeLabel(j.endAt)} onClick={()=>select(j)} aria-label={j.title+" "+j.status+" "+timeLabel(j.startAt)}><strong>{j.title}</strong><small>{durationLabel(j.durationMinutes)}</small></button>;
      })}</div></div>)}
  </div></div>;
}
export function SchedulingSnapshot(){
  const {data,error,loading}=useBusiness();
  const jobs=data?.jobs??[],active=jobs.filter(isActiveJob),today=localInput(Date.now()).slice(0,10);
  return <section className="cc-panel"><div className="cc-section-heading"><div><h2>Production schedule</h2><p>Manual planning · independent of printer telemetry</p></div><Link href="/admin/schedule" className="cc-button">Schedule</Link></div>{loading?<p>Loading schedule…</p>:error?<p className="cc-muted">{error}</p>:<><div className="cc-catalog-grid">{[[dayJobs(jobs,today).filter(isActiveJob).length,"Planned today"],[active.filter(j=>j.status==="Printing").length,"Marked printing"],[active.filter(j=>Date.parse(j.endAt)<Date.now()).length,"Past planned finish"],[data.orders.filter(o=>activeOrder(o)&&!active.some(j=>j.orderId===o.id)).length,"Unassigned orders"]].map(([v,l])=><div key={l}><strong>{v}</strong><span>{l}</span></div>)}</div><div className="cc-stock-list">{active.sort((a,b)=>a.startAt.localeCompare(b.startAt)).slice(0,4).map(j=><div key={j.id}><span>{j.title}<small className="sch-small">{planningPrinters(data).find(p=>p.id===j.printerId)?.name}</small></span><span>{timeLabel(j.startAt)}</span></div>)}</div></>}</section>;
}
function PrinterNames({data,save,busy}){
  const [names,setNames]=useState(()=>Object.fromEntries(planningPrinters(data).map(p=>[p.id,p.name])));
  return <section className="cc-panel biz-section"><h2>Planning printer names</h2><p className="cc-muted">These names are only used for scheduling. They do not register or connect printers to JNC Bridge.</p><div className="sch-name-grid">{planningPrinters(data).map(p=><form className="sch-name" key={p.id} onSubmit={e=>{e.preventDefault();save("planner.rename",{id:p.id,name:names[p.id]});}}><label className="biz-field"><span>{p.confirmed?"Planning slot "+p.id.slice(-1):"Confirm actual sixth printer"}</span><input required maxLength={80} value={names[p.id]} onChange={e=>setNames({...names,[p.id]:e.target.value})}/></label><button className="cc-button" disabled={busy} type="submit">{p.confirmed?"Save":"Confirm"}</button></form>)}</div></section>;
}
export default function SchedulingWorkspace(){
  const state=useBusiness();
  const [day,setDay]=useState(()=>localInput(Date.now()).slice(0,10)),[form,set]=useState(()=>newForm(localInput(Date.now()).slice(0,10))),[selected,setSelected]=useState(null),[editing,setEditing]=useState(null),[notice,setNotice]=useState(""),[names,setNames]=useState(false),[filter,setFilter]=useState("active");
  const data=state.data;
  const save=async(action,value)=>{setNotice("");const ok=await state.mutate(action,value);if(ok)setNotice("Saved successfully.");return ok;};
  const slots=data?planningPrinters(data):[];
  const orders=(data?.orders??[]).filter(activeOrder).sort((a,b)=>(a.priority==="Rush"?0:1)-(b.priority==="Rush"?0:1)||a.dueDate.localeCompare(b.dueDate));
  const active=(data?.jobs??[]).filter(isActiveJob);
  const unassigned=orders.filter(o=>!active.some(j=>j.orderId===o.id));
  const job=data?.jobs.find(j=>j.id===selected);
  const editingJob=data?.jobs.find(j=>j.id===editing);
  const chosenOrder=orders.find(o=>o.id===form.orderId);
  const plannedStart=centralInstant(form.startLocal);
  const totalMinutes=Number(form.hours)*60+Number(form.minutes);
  const finish=plannedStart&&Number.isFinite(totalMinutes)&&totalMinutes>0&&totalMinutes<=10080?new Date(Date.parse(plannedStart)+totalMinutes*60000).toISOString():null;
  const cap=data?dayCapacity(data.jobs,day,slots.filter(p=>p.confirmed).length):null;
  const shown=(data?.jobs??[]).filter(j=>filter==="active"?isActiveJob(j):filter==="day"?dayJobs([j],day).length:!isActiveJob(j)).sort((a,b)=>a.startAt.localeCompare(b.startAt));
  function changeDay(next){if(!next||!/^\d{4}-\d\d-\d\d$/.test(next))return;setDay(next);if(!editing)set({...form,startLocal:next===localInput(Date.now()).slice(0,10)?nowInput():next+"T08:00"});}
  function scrollForm(){setTimeout(()=>document.getElementById("sch-form")?.scrollIntoView({behavior:"smooth",block:"nearest"}),50);}
  function newJob(printerId=form.printerId,orderId=""){setEditing(null);setSelected(null);const f=newForm(day,printerId);const order=orders.find(o=>o.id===orderId);set({...f,orderId,title:order?order.item+" · Plate 1":""});scrollForm();}
  function edit(j){setSelected(j.id);setEditing(j.id);set({orderId:j.orderId,printerId:j.printerId,title:j.title,startLocal:localInput(j.startAt),hours:String(Math.floor(j.durationMinutes/60)),minutes:String(j.durationMinutes%60),units:String(j.units),notes:j.notes});scrollForm();}
  async function submit(e){
    e.preventDefault();const ok=await save(editing?"job.update":"job.create",{...form,id:editing,durationMinutes:totalMinutes});if(ok){setDay(form.startLocal.slice(0,10));setEditing(null);set(newForm(form.startLocal.slice(0,10),form.printerId));}
  }
  return <main className="cc-overview biz-workspace"><div className="cc-page-head"><div><h1>Production scheduling</h1><p>Plan customer orders across your six-printer farm.</p></div><div className="cc-actions"><Link className="cc-button" href="/admin/production">Print farm</Link><button className="cc-button" onClick={state.refresh} disabled={state.busy}>Refresh</button></div></div>
    <div className="biz-workspace-notice">Central Time (Midland, TX) · manual schedule, not actual printer availability · no printer commands sent</div>{state.error&&<div role="alert" className="cc-notice">{state.error}</div>}{notice&&<div role="status" className="biz-success">{notice}</div>}
    {!data?<section className="cc-panel">{state.loading?"Loading saved schedule…":"Schedule unavailable."}</section>:<>
    <div className="inv-metrics">{[["Jobs planned today",dayJobs(data.jobs,localInput(Date.now()).slice(0,10)).filter(isActiveJob).length,"Active jobs"],["Orders needing assignment",unassigned.length,"No active print job"],["Planned time for selected day",durationLabel(Math.round(cap.minutes)),slots.filter(p=>p.confirmed).length+" named planning slots"],["Past planned finish",active.filter(j=>Date.parse(j.endAt)<Date.now()).length,"Needs manual review"]].map(([l,v,s])=><div className="cc-panel inv-metric" key={l}><span>{l}</span><strong>{v}</strong><small>{s}</small></div>)}</div>
    <section className="cc-panel"><div className="cc-section-heading"><div><h2>{dateLabel(day)}</h2><p>Planned jobs by printer · all times Central</p></div><div className="cc-actions"><button className="cc-button" aria-label="Previous day" onClick={()=>changeDay(nextDate(day,-1))}>‹</button><button className="cc-button" onClick={()=>changeDay(localInput(Date.now()).slice(0,10))}>Today</button><button className="cc-button" aria-label="Next day" onClick={()=>changeDay(nextDate(day))}>›</button><input className="biz-select" type="date" aria-label="Schedule date" value={day} onChange={e=>changeDay(e.target.value)}/></div></div>
    <Timeline data={data} day={day} select={j=>{setSelected(j.id);setTimeout(()=>document.getElementById("sch-job-detail")?.scrollIntoView({behavior:"smooth",block:"nearest"}),50);}} add={id=>newJob(id)}/>
    <div className="sch-legend"><span><i className="sch-planned"/> Scheduled</span><span><i className="sch-printing"/> Marked printing</span><span><i className="sch-done"/> Completed</span><span><i className="sch-failed"/> Failed</span><span>Orange border = rush order</span><button className="cc-button" onClick={()=>setNames(!names)}>{names?"Hide printer names":"Configure printer names"}</button></div></section>
    {names&&<PrinterNames data={data} save={save} busy={state.busy}/>}
    <div className="biz-grid biz-section"><section className="cc-panel" id="sch-form"><div className="cc-section-heading"><h2>{editing?"Edit scheduled job":"Schedule a print job"}</h2>{editing&&<button className="cc-button" onClick={()=>newJob()}>Cancel edit</button>}</div>
    <form className="biz-form" onSubmit={submit}>
      <label className="biz-field biz-wide"><span>Customer order</span><select required value={form.orderId} disabled={editingJob?.status==="Printing"} onChange={e=>{const order=orders.find(o=>o.id===e.target.value);set({...form,orderId:e.target.value,title:order?order.item+" · Plate 1":"",units:"1"});}}><option value="">Select active order</option>{orders.map(o=><option key={o.id} value={o.id}>{o.priority==="Rush"?"RUSH · ":""}{o.item} · due {o.dueDate} · {o.stage}</option>)}</select></label>
      <Field label="Job / plate name" name="title" form={form} set={set} wide/><Field label="Planning printer" name="printerId" form={form} set={set} disabled={editingJob?.status==="Printing"} options={slots.filter(p=>p.confirmed).map(p=>[p.id,p.name])}/><Field label="Start (Central Time)" name="startLocal" type="datetime-local" form={form} set={set} disabled={editingJob?.status==="Printing"}/>
      <Field label="Estimated hours" name="hours" type="number" min={0} max={168} step={1} form={form} set={set}/><Field label="Estimated minutes" name="minutes" type="number" min={0} max={59} step={1} form={form} set={set}/>
      <Field label="Units planned for this job" name="units" type="number" min={1} max={chosenOrder?.quantity??100000} step={1} form={form} set={set}/><div className="biz-field"><span>Estimated finish</span><strong>{finish?timeLabel(finish):"Enter a valid start and duration"}</strong></div>
      <Field label="Job notes" name="notes" form={form} set={set} type="textarea" wide required={false}/>
      {chosenOrder&&<p className={"biz-wide "+(finish&&dueLate({endAt:finish},chosenOrder)?"sch-warning":"cc-muted")}>Order due {chosenOrder.dueDate} · {chosenOrder.quantity} units · {chosenOrder.stage}{finish&&dueLate({endAt:finish},chosenOrder)?" · Estimated finish is after deadline":""}</p>}
      {chosenOrder?.stage==="Awaiting payment"&&<p className="biz-wide sch-warning">This order is awaiting payment. Scheduling does not confirm payment.</p>}
      <div className="biz-wide"><button className="cc-button cc-primary" disabled={state.busy||!finish||!chosenOrder}>{state.busy?"Saving…":editing?"Save schedule changes":"Save scheduled job"}</button></div>
    </form></section>
    <section className="cc-panel"><h2>Orders needing assignment ({unassigned.length})</h2><p className="cc-muted">Rush orders first, then by due date. Orders may have multiple print jobs.</p>{!unassigned.length?<div className="biz-empty">No active unassigned orders.</div>:<div className="biz-cards sch-order-list">{unassigned.map(o=><article key={o.id} className="biz-record"><div className="biz-record-head"><div className="biz-grow"><strong>{o.item}</strong><p>{data.customers.find(c=>c.id===o.customerId)?.name||"Customer"} · {o.quantity} units · due {o.dueDate}</p><p>{o.stage} {o.priority==="Rush"&&" · RUSH"}</p></div><button className="cc-button" onClick={()=>newJob(form.printerId,o.id)}>Schedule</button></div></article>)}</div>}</section></div>
    {job&&<section className="cc-panel biz-section" id="sch-job-detail"><div className="cc-section-heading"><div><h2>{job.title}</h2><p>{slots.find(p=>p.id===job.printerId)?.name} · {job.status} · {job.units} planned units</p></div><button className="cc-button" onClick={()=>setSelected(null)}>Close</button></div>
      <div className="sch-job-info"><div><small>Planned start</small><strong>{timeLabel(job.startAt)}</strong></div><div><small>Planned finish</small><strong>{timeLabel(job.endAt)}</strong></div><div><small>Actual start (manual)</small><strong>{timeLabel(job.actualStartAt)}</strong></div><div><small>Actual end (manual)</small><strong>{timeLabel(job.actualEndAt)}</strong></div></div>
      <p>{job.notes}</p>{dueLate(job,data.orders.find(o=>o.id===job.orderId))&&<p className="sch-warning">Estimated finish is after order deadline.</p>}
      {isActiveJob(job)&&<div className="cc-actions sch-actions"><button className="cc-button" disabled={state.busy} onClick={()=>edit(job)}>Edit schedule</button>{(job.status==="Scheduled"?["Printing","Cancelled"]:["Completed","Failed","Cancelled"]).map(status=><button className={"cc-button "+(status==="Printing"||status==="Completed"?"cc-primary":"")} key={status} disabled={state.busy} onClick={()=>{if(window.confirm("Record job as "+status+"? This is a manual record only; no printer command will be sent."))save("job.status",{id:job.id,status});}}>{status==="Printing"?"Mark printing":status==="Completed"?"Mark completed":status==="Failed"?"Mark failed":"Cancel job"}</button>)}</div>}
      <p className="cc-muted">Job status is separate from customer order status. Record actual filament usage in Inventory and update the order when all work is done.</p><Link className="cc-button" href="/admin/orders">Manage orders</Link></section>}
    <section className="cc-panel biz-section"><div className="cc-section-heading"><h2>Print jobs ({shown.length})</h2><select className="biz-select" aria-label="Filter jobs" value={filter} onChange={e=>setFilter(e.target.value)}><option value="active">All active jobs</option><option value="day">Selected day</option><option value="history">Closed jobs</option></select></div>{!shown.length?<div className="biz-empty">No matching print jobs.</div>:<div className="biz-table-wrap"><table className="biz-table"><thead><tr><th>Job</th><th>Printer</th><th>Planned start</th><th>Planned finish</th><th>Priority / due</th><th>Status</th><th>Action</th></tr></thead><tbody>{shown.map(j=>{const o=data.orders.find(o=>o.id===j.orderId);return <tr key={j.id}><td><strong>{j.title}</strong><small>{o?.item} · {j.units} units</small></td><td>{slots.find(p=>p.id===j.printerId)?.name}</td><td>{timeLabel(j.startAt)}</td><td>{timeLabel(j.endAt)}</td><td>{o?.priority} · {o?.dueDate}{dueLate(j,o)&&<small className="sch-warning">After deadline</small>}</td><td><span className={"sch-pill "+color(j)}>{j.status}</span>{isActiveJob(j)&&Date.parse(j.endAt)<Date.now()&&<small className="sch-warning">Past planned finish</small>}</td><td><button className="cc-button" onClick={()=>{setSelected(j.id);setTimeout(()=>document.getElementById("sch-job-detail")?.scrollIntoView({behavior:"smooth",block:"nearest"}),50);}}>Manage</button></td></tr>;})}</tbody></table></div>}</section>
    </>}
  </main>;
}
