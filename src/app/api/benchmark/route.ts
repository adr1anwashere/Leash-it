import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const filePath = path.join(
      process.cwd(),
      "ml",
      "results",
      "benchmark-summary.json"
    );
    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { error: "Benchmark summary not generated yet. Run npm run benchmark." },
        { status: 404 }
      );
    }
    const raw = fs.readFileSync(filePath, "utf8");
    return NextResponse.json(JSON.parse(raw));
  } catch {
    return NextResponse.json(
      { error: "Failed to read benchmark summary." },
      { status: 500 }
    );
  }
}
