import Link from "next/link";
import FleetPanel from "./FleetPanel";

export default function CommandCenterOverview({ catalog }) {
  return (
    <main className="cc-overview">
      <div className="cc-page-head"><div><h1>Command Center</h1><p>Production and business at a glance.</p></div><Link className="cc-button cc-primary" href="/admin/orders">View orders</Link></div>
      <FleetPanel />
      <div className="cc-bottom-grid">
        <section className="cc-panel">
          <div className="cc-section-heading"><div><h2>Business snapshot</h2><p>Persistent business records are not connected yet.</p></div><span className="cc-status cc-status-unknown">Setup needed</span></div>
          <div className="cc-business-grid">{["Active orders", "Payments received", "Outstanding balances"].map((label) => <div className="cc-business-stat" key={label}><span>{label}</span><strong>—</strong><small>Awaiting data</small></div>)}</div>
          <div className="cc-divider" />
          <div className="cc-list"><Link href="/admin/orders"><strong>Customer orders</strong><span>Demo workspace · view</span></Link><Link href="/admin/customers"><strong>Customers</strong><span>Static records · view</span></Link><Link href="/admin/production"><strong>Production queue</strong><span>Demo workspace · view</span></Link></div>
        </section>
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
