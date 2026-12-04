import { registerOTel } from "@vercel/otel";

// Exports traces to the OTLP endpoint in OTEL_EXPORTER_OTLP_* (Grafana Cloud).
export function register() {
  registerOTel({
    serviceName: process.env.OTEL_SERVICE_NAME ?? "celeroncoder-web",
  });
}
