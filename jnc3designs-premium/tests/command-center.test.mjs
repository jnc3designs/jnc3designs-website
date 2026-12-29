import test from "node:test";
import assert from "node:assert/strict";
import { getPrinterHealth, getPrinterStats, getOperationalState } from "../lib/printerStats.js";
const now = 1798500000000;
const timestamp = (secondsAgo) => new Date(now - secondsAgo * 1000).toISOString();

test("health tolerates normal 60-second bridge publishing and dashboard polling", () => {
  assert.equal(getPrinterHealth(timestamp(60), now), "live");
  assert.equal(getPrinterHealth(timestamp(120), now), "live");
  assert.equal(getPrinterHealth(timestamp(121), now), "stale");
  assert.equal(getPrinterHealth(timestamp(240), now), "stale");
  assert.equal(getPrinterHealth(timestamp(241), now), "offline");
});
test("missing, malformed and far-future readings are not live", () => {
  assert.equal(getPrinterHealth(null, now), "offline");
  assert.equal(getPrinterHealth("invalid", now), "offline");
  assert.equal(getPrinterHealth(timestamp(-31), now), "offline");
});
test("stale and offline printers do not count as available or printing", () => {
  const registry = [
    { id: 1, name: "A" }, { id: 2, name: "B" }, { id: 3, name: "C" },
    { id: 4, name: "D" },
  ];
  const t = Date.now();
  const telemetry = [
    { name: "A", state: "RUNNING", lastSeen: new Date(t).toISOString() },
    { name: "B", state: "IDLE", lastSeen: new Date(t - 180000).toISOString() },
    { name: "C", state: "RUNNING", lastSeen: new Date(t - 500000).toISOString() },
  ];
  const stats = getPrinterStats(telemetry, registry);
  assert.equal(stats.totalPrinters, 4);
  assert.equal(stats.livePrinters, 1);
  assert.equal(stats.printingPrinters, 1);
  assert.equal(stats.readyPrinters, 0);
  assert.equal(stats.stalePrinters, 1);
  assert.equal(stats.offlinePrinters, 2);
  assert.equal(stats.activeCapacityPercentage, 100);
});
test("empty fleet telemetry reports no known production", () => {
  const stats = getPrinterStats([]);
  assert.equal(stats.totalPrinters, 4);
  assert.equal(stats.livePrinters, 0);
  assert.equal(stats.printingPrinters, 0);
  assert.equal(stats.readyPrinters, 0);
  assert.equal(stats.offlinePrinters, 4);
});
test("operational labels are separate from connection health", () => {
  assert.equal(getOperationalState("RUNNING"), "printing");
  assert.equal(getOperationalState("IDLE"), "ready");
  assert.equal(getOperationalState("PAUSE"), "paused");
  assert.equal(getOperationalState("FAILED"), "needs-attention");
});
