import {emptyWorkspace,normalizeWorkspace} from "./model.js";
export function decodeWorkspace(data){
  if (data===null) return emptyWorkspace();
  if (!data || !Number.isSafeInteger(data.revision) || !Array.isArray(data.customers) || !Array.isArray(data.quotes) || !Array.isArray(data.orders)) throw new Error("Invalid business storage format");
  if ((data.inventory!=null&&!Array.isArray(data.inventory))||(data.movements!=null&&!Array.isArray(data.movements))) throw new Error("Invalid inventory storage format");
  if ((data.jobs!=null&&!Array.isArray(data.jobs))||(data.planners!=null&&!Array.isArray(data.planners))) throw new Error("Invalid scheduling storage format");
  if(data.bridgeMappings!=null&&!Array.isArray(data.bridgeMappings))throw new Error("Invalid mapping storage format");
  if ((data.expenses!=null&&!Array.isArray(data.expenses))||(data.retailSales!=null&&!Array.isArray(data.retailSales))) throw new Error("Invalid finance storage format");
  if(data.events!=null&&!Array.isArray(data.events))throw new Error("Invalid calendar storage format");
  for(const key of ["maintenanceProfiles","maintenanceTasks","maintenanceServices"])if(data[key]!=null&&!Array.isArray(data[key]))throw new Error("Invalid maintenance storage format");
  if(data.priorityReviews!=null&&!Array.isArray(data.priorityReviews))throw new Error("Invalid priority review storage format");
  return normalizeWorkspace(data);
}
