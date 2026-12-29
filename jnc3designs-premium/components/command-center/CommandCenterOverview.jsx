import Link from "next/link";
import FleetPanel from "./FleetPanel";
import { BusinessSnapshot } from "../business/BusinessWorkspace";

export default function CommandCenterOverview({ catalog }) {
  return (
    <main className="cc-overview">
      <div className="cc-page-head"><div><h1>Command Center</h1><p>Production and business at a glance.</p></div><Link className="cc-button cc-primary" href="/admin/orders">View orders</Link></div>
      <FleetPanel />
      <div className="cc-bottom-grid">
        <BusinessSnapshot />
        <section className="cc-panel">
          <div className="cc-section-heading"><div><h2>JNC3 Supply catalog</h2><p>Static catalog snapshot; verify against physical stock.</p></div><Link className="cc-button" href="/admin/inventory">Inventory</Link></div>
          <div className="cc-catalog-grid">
            {[[catalog.products, "Products"], [catalog.rolls, "Listed rolls"], [catalog.low, "Low stock"], [catalog.out, "Out of stock"]].map(([value, label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}
          </div>
          <h3 className="cc-small-heading">Catalog items needing review</h3>
          <div className="cc-stock-list">{catalog.attention.length ? catalog.attention.map((item) => <div key={item.id}><span>{item.name}</span><span className="cc-status cc-status-unknown">{item.stock} listed</span></div>) : <p className="cc-muted">No low-stock items in this catalog snapshot.</p>}</div>
        </section>
      </div>
    </main>
  );
}
