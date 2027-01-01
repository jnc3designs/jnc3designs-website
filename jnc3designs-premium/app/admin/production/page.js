import Link from "next/link";
import OperationsHeader from "../../../components/OperationsHeader";
import Badge from "../../../components/Badge";
import FleetPanel from "../../../components/command-center/FleetPanel";
import { BusinessProductionQueue } from "../../../components/business/BusinessWorkspace";

export default function ProductionPage() {
  return (
    <main>
      <OperationsHeader
        badge="🖨️ Operations Module"
        badgeColor="yellow"
        title="Production"
        description="Review printer readings and planned production."
        backHref="/admin"
        backLabel="Operations"
      />

      <section className="section">
        <Badge color="yellow">
          🏗 Printer telemetry
        </Badge>

        <h2>Print Farm Activity</h2>

        <p className="operations-muted">
          Read-only JNC Bridge telemetry. Last-known readings are distinguished from fresh data.
        </p>

        <FleetPanel detailed />
      </section>

      <section className="cc-panel"><div className="cc-section-heading"><div><h2>Production scheduling</h2><p>Plan print jobs across six printers. Manual schedule separate from telemetry.</p></div><Link className="cc-button cc-primary" href="/admin/schedule">Open schedule</Link></div></section>
      <BusinessProductionQueue />

    </main>
  );
}