import fs from "node:fs";
import path from "node:path";
import React, { Suspense } from "react";
import {
  BenchmarkReportData,
  MissionControlClient,
} from "@/components/MissionControlClient";
import { StreamRecord } from "@/components/TransitInterlockMap";
import { evaluateToolCall } from "@/lib/leash-it/engine";
import { INITIAL_CONSOLE_EVENTS } from "@/lib/leash-it/scenarios";

function loadBenchmarkSummary(): BenchmarkReportData | null {
  try {
    const filePath = path.join(
      process.cwd(),
      "ml",
      "results",
      "benchmark-summary.json"
    );
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as BenchmarkReportData;
  } catch {
    return null;
  }
}

export default async function ConsolePage() {
  // Pre-evaluate initial console events using the real 3-layer engine (zero mocked responses)
  const initialRecords: StreamRecord[] = await Promise.all(
    INITIAL_CONSOLE_EVENTS.map(async (event) => {
      const verdict = await evaluateToolCall(event, {
        skipRegistryLookup: event.tool !== "pkg_install",
        layer3: { disableExternalLlm: true },
      });
      return { event, verdict };
    })
  );

  const benchmarkData = loadBenchmarkSummary();

  return (
    <Suspense fallback={<div className="p-8 text-xs">Loading Mission Control...</div>}>
      <MissionControlClient
        initialRecords={initialRecords}
        benchmarkData={benchmarkData}
      />
    </Suspense>
  );
}
