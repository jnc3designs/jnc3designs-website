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
        description="Monitor live printer activity, production jobs, maintenance, and print workflow."
        backHref="/admin"
        backLabel="Operations"
      />

      <section className="section">
        <Badge color="yellow">
          🏗 Live Production Workspace
        </Badge>

        <h2>Print Farm Activity</h2>

        <p className="operations-muted">
          Read-only JNC Bridge telemetry. Last-known readings are distinguished from fresh data.
        </p>

        <FleetPanel detailed />
      </section>

      <BusinessProductionQueue />

    </main>
  );
}