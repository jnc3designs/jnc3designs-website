import { MaintenanceSnapshot } from "../business/MaintenanceWorkspace";
import { CalendarSnapshot } from "../business/CalendarWorkspace";
import { FinanceSnapshot } from "../business/FinanceWorkspace";
import Link from "next/link";
import FleetPanel from "./FleetPanel";
import { BusinessSnapshot } from "../business/BusinessWorkspace";
import { SchedulingSnapshot } from "../business/SchedulingWorkspace";
import { InventorySnapshot } from "../business/InventoryWorkspace";

export default function CommandCenterOverview() {
  return <main className="cc-overview">
    <div className="cc-page-head"><div><h1>Command Center</h1><p>Production and business at a glance.</p></div><Link className="cc-button cc-primary" href="/admin/orders">View orders</Link></div>
    <FleetPanel/>
    <SchedulingSnapshot/>
    <CalendarSnapshot/>
    <MaintenanceSnapshot/>
    <FinanceSnapshot/>
    <div className="cc-bottom-grid"><BusinessSnapshot/><InventorySnapshot/></div>
  </main>;
}
