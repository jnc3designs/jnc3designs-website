"use client";

import Link from "next/link";
import { getPrinterStats } from "../../lib/printerStats";
import useFleetTelemetry from "./useFleetTelemetry";

const states = { printing: "Printing", ready: "Ready", paused: "Paused", "needs-attention": "Needs attention", unknown: "Unknown" };
function safeNumber(value) { return value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value); }
function numberLabel(value, suffix = "") { const n = safeNumber(value); return n === null ? "—" : Math.round(n) + suffix; }
function remainingLabel(value) {
  const n = safeNumber(value);
  if (n === null || n < 0) return "—";
  const min = Math.round(n);
  return min >= 60 ? Math.floor(min / 60) + "h " + (min % 60) + "m" : min + "m";
}
function updatedLabel(value) {
  const d = new Date(value || "");
  return Number.isNaN(d.getTime()) ? "Not received" : d.toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}
function PrinterCard({ printer, connectionFailed }) {
  const reading = printer.live;
  const current = !connectionFailed && printer.connectionHealth === "live";
  const status = current ? states[printer.operationalState] || "Unknown" : !reading ? "No telemetry" : "Last known";
  const rawProgress = safeNumber(reading?.progress);
  const progress = rawProgress === null ? null : Math.max(0, Math.min(100, rawProgress));
  const stateLabel = states[printer.operationalState] || "Unknown";
  return (
    <article className="cc-printer">
      <div className="cc-card-heading"><div><h3>{printer.name}</h3><span className="cc-muted">{printer.model}</span></div>
        <span className={"cc-status " + (current ? "cc-status-live" : "cc-status-unknown")}>{status}</span></div>
      <p className="cc-job" title={reading?.job || undefined}>{reading?.job || (current && printer.operationalState === "ready" ? "Available for work" : "No reported job")}</p>
      {!current && reading && <p className="cc-muted cc-last-known">Last reported: {stateLabel} · {updatedLabel(reading.lastSeen)}</p>}
      <div className="cc-progress" role="progressbar" aria-label={current ? "Print progress" : "Last known print progress"} aria-valuemin={0} aria-valuemax={100} {...(progress === null ? {} : { "aria-valuenow": progress })}><span style={{ width: (progress ?? 0) + "%", background: current ? undefined : "#aab6c5" }} /></div>
      <div className="cc-progress-label"><span>{progress === null ? "No progress data" : Math.round(progress) + "% complete"}</span><span>{current ? "Remaining " : "Last remaining "}{remainingLabel(reading?.remainingMinutes)}</span></div>
      <div className="cc-printer-metrics"><div><small>Nozzle</small><strong>{numberLabel(reading?.nozzleTemperature, "°C")}</strong></div><div><small>Bed</small><strong>{numberLabel(reading?.bedTemperature, "°C")}</strong></div><div><small>Layer</small><strong>{numberLabel(reading?.currentLayer)} / {numberLabel(reading?.totalLayers)}</strong></div></div>
    </article>
  );
}
export default function FleetPanel({ detailed = false }) {
  const { printers, receivedAt, status, error, refreshing, refresh } = useFleetTelemetry();
  const { fleet, livePrinters, printingPrinters, readyPrinters, stalePrinters, offlinePrinters } = getPrinterStats(printers);
  const loaded = status === "loaded";
  const unavailable = !loaded || livePrinters === 0;
  const unregistered = Math.max(0, 6 - fleet.length);
  return (
    <section className="cc-fleet" aria-label="Printer fleet">
      <div className="cc-stat-grid">
        {[["Registered printers", fleet.length, unregistered ? unregistered + " of 6 still to register" : "Registered fleet"], ["Printing", unavailable ? "—" : printingPrinters, "Fresh telemetry only"], ["Available", unavailable ? "—" : readyPrinters, "Fresh telemetry only"], ["Stale / offline", loaded ? stalePrinters + offlinePrinters : "—", "Registered printers"]].map(([label, value, detail]) => (
          <div className="cc-stat" key={label}><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
        ))}
      </div>
      <div className="cc-section-heading"><div><h2>Printer fleet</h2><p>{status === "loading" ? "Checking JNC Bridge…" : status === "error" ? "Connection unavailable" : livePrinters ? "Read-only · last cloud update " + updatedLabel(receivedAt) : "No fresh printer telemetry · last update " + updatedLabel(receivedAt)}</p></div>
        <div className="cc-actions"><button className="cc-button" type="button" disabled={refreshing} onClick={refresh}>{refreshing ? "Refreshing…" : "Refresh"}</button>{!detailed && <Link className="cc-button cc-primary" href="/admin/production">Production</Link>}</div>
      </div>
      {error && <div className="cc-notice" role="status">{error}</div>}
      {loaded && livePrinters === 0 && <div className="cc-notice">JNC Bridge is not reporting fresh data. Stale readings must not be used to assign or start production.</div>}
      <div className="cc-fleet-grid">
        {fleet.map((printer) => <PrinterCard key={printer.id} printer={printer} connectionFailed={!loaded} />)}
        {Array.from({ length: unregistered }, (_, i) => <article key={"pending-" + i} className="cc-printer cc-pending"><div className="cc-card-heading"><h3>Unregistered printer {fleet.length + i + 1}</h3><span className="cc-status cc-status-unknown">Not configured</span></div><p>Confirm model and bridge identity before enabling this printer.</p></article>)}
      </div>
    </section>
  );
}
