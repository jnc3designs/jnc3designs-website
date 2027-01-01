"use client";
import {PrioritySnapshot} from "../business/PriorityWorkspace";
import useFleetTelemetry from "./useFleetTelemetry";
import { MaintenanceSnapshot } from "../business/MaintenanceWorkspace";
import { CalendarSnapshot } from "../business/CalendarWorkspace";
import { FinanceSnapshot } from "../business/FinanceWorkspace";
import Link from "next/link";
import {FleetPanelWithTelemetry} from "./FleetPanel";
import { BusinessSnapshot } from "../business/BusinessWorkspace";
import { SchedulingSnapshot } from "../business/SchedulingWorkspace";
import { InventorySnapshot } from "../business/InventoryWorkspace";

export default function CommandCenterOverview() {
  const telemetry=useFleetTelemetry();
  return <main className="cc-overview">
    <div className="cc-page-head"><div><h1>Command Center</h1><p>Production and business at a glance.</p></div><Link className="cc-button cc-primary" href="/admin/orders">View orders</Link></div>
    <PrioritySnapshot telemetry={telemetry}/>
    <FleetPanelWithTelemetry telemetry={telemetry}/>
    <SchedulingSnapshot/>
    <CalendarSnapshot/>
    <MaintenanceSnapshot/>
    <FinanceSnapshot/>
    <div className="cc-bottom-grid"><BusinessSnapshot/><InventorySnapshot/></div>
  </main>;
}
