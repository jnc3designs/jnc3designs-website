import {planningPrinters,nextDate,localInput} from "./schedule.js";
export const MAINTENANCE_TYPES=["Cleaning","Lubrication","Nozzle / hotend","Build plate","Belts / motion","Filter / ventilation","Inspection","Other"];
export const maintenanceToday=()=>localInput(Date.now()).slice(0,10);
export const maintenanceProfiles=data=>planningPrinters(data).map(p=>({...p,...(data.maintenanceProfiles??[]).find(x=>x.printerId===p.id)}));
export function latestService(data,taskId){
  return (data.maintenanceServices??[]).filter(s=>s.taskId===taskId&&!s.voidedAt).sort((a,b)=>b.date.localeCompare(a.date)||b.recordedAt.localeCompare(a.recordedAt))[0]??null;
}
export function taskDue(data,t,today=maintenanceToday()){
  const p=maintenanceProfiles(data).find(p=>p.id===t.printerId),last=latestService(data,t.id);
  const dueDate=t.intervalDays==null?null:last?nextDate(last.date,t.intervalDays):t.firstDueDate;
  const dueHours=t.intervalHours==null?null:last?(last.meterHours==null?null:Math.round((last.meterHours+t.intervalHours)*100)/100):t.firstDueHours;
  const current=p?.meterHours??null;
  const days=dueDate==null?null:Math.round((Date.parse(dueDate)-Date.parse(today))/86400000);
  const hours=dueHours==null||current==null?null:Math.round((dueHours-current)*100)/100;
  const status=t.archived?"Archived":days<0&&days!==null||hours<0&&hours!==null?"Overdue":days===0||hours===0?"Due":days!==null&&days<=7||hours!==null&&hours<=10?"Due soon":t.intervalHours!=null&&(current==null||dueHours==null)?"Meter unknown":"Upcoming";
  return {dueDate,dueHours,days,hours,status,last,current};
}
export function maintenanceStats(data,today=maintenanceToday()){
  const tasks=(data.maintenanceTasks??[]).filter(t=>!t.archived).map(t=>({...t,...taskDue(data,t,today)}));
  return {tasks,overdue:tasks.filter(t=>t.status==="Overdue"),due:tasks.filter(t=>t.status==="Due"),soon:tasks.filter(t=>t.status==="Due soon"),unknown:tasks.filter(t=>t.status==="Meter unknown")};
}
export function maintenanceCalendar(data){
  return maintenanceStats(data).tasks.filter(t=>t.dueDate).map(t=>({key:"maintenance:"+t.id,id:t.id,type:"Maintenance",title:t.title,detail:maintenanceProfiles(data).find(p=>p.id===t.printerId)?.name??"Planning printer",startDate:t.dueDate,endDate:t.dueDate,allDay:true,status:t.status,priority:t.status==="Overdue"||t.status==="Due"?"Rush":"Standard",source:"maintenance",notes:t.notes}));
}
