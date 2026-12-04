"use client";

import { useEffect } from "react";
import { getWebInstrumentations, initializeFaro } from "@grafana/faro-web-sdk";

// Same-origin path that next.config.ts rewrites to the Faro collector,
// so ad blockers that block grafana.net don't drop page views.
const COLLECTOR_PATH = "/_o";

let started = false;

export function GrafanaFaro() {
  useEffect(() => {
    if (started || !process.env.NEXT_PUBLIC_FARO_URL) return;
    started = true;

    initializeFaro({
      url: COLLECTOR_PATH,
      app: {
        name: "celeroncoder-web",
        environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
        version: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
      },
      instrumentations: getWebInstrumentations(),
    });
  }, []);

  return null;
}
