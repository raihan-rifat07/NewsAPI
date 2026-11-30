"use strict";

const env = require("../config/env");

let sdk = null;

async function start() {
  if (!env.hasOtel()) return null;
  try {
    const { NodeSDK } = require("@opentelemetry/sdk-node");
    const { getNodeAutoInstrumentations } = require("@opentelemetry/auto-instrumentations-node");
    const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");

    sdk = new NodeSDK({
      service: env.otelServiceName,
      traceExporter: new OTLPTraceExporter({ url: env.otelEndpoint }),
      instrumentations: [getNodeAutoInstrumentations()]
    });

    await sdk.start();
    return sdk;
  } catch {
    return null;
  }
}

async function shutdown() {
  if (sdk) await sdk.shutdown().catch(() => {});
}

module.exports = { start, shutdown };
