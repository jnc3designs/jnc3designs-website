"use client";

import { useEffect, useRef, useState } from "react";

export const POLL_INTERVAL = 60000;

export default function useFleetTelemetry() {
  const [snapshot, setSnapshot] = useState({ printers: [], receivedAt: null, status: "loading", error: "", refreshing: false });
  const refreshRef = useRef(null);
  useEffect(() => {
    let active = true;
    let timeout;
    let controller;
    let inFlight = false;
    const schedule = () => {
      clearTimeout(timeout);
      if (active && document.visibilityState === "visible") timeout = setTimeout(load, POLL_INTERVAL);
    };
    async function load() {
      if (!active || inFlight || document.visibilityState !== "visible") return;
      clearTimeout(timeout);
      inFlight = true;
      controller = new AbortController();
      setSnapshot((old) => ({ ...old, refreshing: true }));
      // Cap request duration; never leave the next refresh blocked indefinitely.
      const deadline = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch("/api/bridge/printers", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Printer telemetry unavailable");
        const data = await response.json();
        if (!Array.isArray(data.printers)) throw new Error("Invalid printer telemetry");
        if (active) setSnapshot({
          printers: data.printers, receivedAt: data.receivedAt || data.timestamp || null,
          status: "loaded", error: "", refreshing: false,
        });
      } catch {
        if (active) setSnapshot((old) => ({ ...old, status: "error", error: "Unable to refresh JNC Bridge. Any displayed readings are last known.", refreshing: false }));
      } finally {
        clearTimeout(deadline);
        inFlight = false;
        if (active) schedule();
      }
    }
    function visibilityChanged() {
      if (document.visibilityState === "visible") load();
      else clearTimeout(timeout);
    }
    refreshRef.current = load;
    load();
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      active = false;
      refreshRef.current = null;
      clearTimeout(timeout);
      controller?.abort();
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, []);
  return { ...snapshot, refresh: () => refreshRef.current?.() };
}
