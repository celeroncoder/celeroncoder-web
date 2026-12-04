"use client";

import { useEffect } from "react";
import { getWebInstrumentations, initializeFaro } from "@grafana/faro-web-sdk";

// Same-origin proxy to the Faro collector (app/o/route.ts).
const COLLECTOR_PATH = "/o";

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
