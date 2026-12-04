"use client";

import { useEffect } from "react";

// Same-origin proxy to the Faro collector (app/o/route.ts).
const COLLECTOR_PATH = "/o";

let started = false;

async function startFaro() {
  // Loaded after the page is idle so the SDK stays off the critical path.
  // Web Vitals are still captured: the browser buffers those entries.
  const { getWebInstrumentations, initializeFaro } = await import("@grafana/faro-web-sdk");
  initializeFaro({
    url: COLLECTOR_PATH,
    app: {
      name: "celeroncoder-web",
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
      version: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
    },
    instrumentations: getWebInstrumentations(),
  });
}

export function GrafanaFaro() {
  useEffect(() => {
    if (started || !process.env.NEXT_PUBLIC_FARO_URL) return;

    const run = () => {
      // Set here, not before scheduling, so a cancelled schedule (unmount,
      // StrictMode's double effect) doesn't stop the next mount from starting it.
      if (started) return;
      started = true;
      startFaro().catch((error: unknown) => console.warn("Faro failed to start:", error));
    };
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(run, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 1000);
    return () => window.clearTimeout(id);
  }, []);

  return null;
}
