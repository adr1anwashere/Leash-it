#!/usr/bin/env node
/**
 * Leash-it Local CLI & Pre-Tool Hook (ADR-003)
 * Calls the exact shared `evaluateToolCall` engine from `src/lib/leash-it/engine.ts`.
 *
 * Commands:
 *   leash-it hook                 Read Claude Code / Gemini CLI PreToolUse JSON from stdin
 *   leash-it inspect [flags]      Evaluate a single tool action from CLI flags
 *   leash-it audit [--last 10]    Print recent entries from ~/.leash-it/audit.jsonl
 *   leash-it init                 Print ready-to-paste PreToolUse hook snippet
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { evaluateToolCall } from "../src/lib/leash-it/engine";
import { AuditEntry, ToolCallEvent, ToolKind } from "../src/lib/leash-it/types";

function getAuditFilePath(): string {
  const override = process.env.LEASH_IT_AUDIT_FILE?.trim();
  if (override) return override;
  return path.join(os.homedir(), ".leash-it", "audit.jsonl");
}

function appendAuditEntry(entry: AuditEntry): void {
  const filePath = getAuditFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.appendFileSync(filePath, `${JSON.stringify(entry)}\n`, "utf8");
}

function mapHookToolName(name: string, payload: string): ToolKind {
  const low = name.toLowerCase();
  if (low === "bash" || low === "shell" || low === "run_command") {
    if (/^\s*(?:npm|yarn|pnpm|pip|pip3|uv\s+pip)\s+(?:install|i|add)\b/i.test(payload)) {
      return "pkg_install";
    }
    return "bash";
  }
  if (low === "write" || low === "edit" || low === "write_file" || low === "edit_file" || low === "file_write") {
    return "file_write";
  }
  if (low === "read" || low === "read_file" || low === "file_read") {
    return "file_read";
  }
  if (low === "pkg_install") return "pkg_install";
  if (low === "webfetch" || low === "http" || low === "fetch") return "http";
  // Fail-closed default: unknown tool names are evaluated under stricter shell rules
  return "bash";
}

export function normalizeHookInput(raw: unknown): ToolCallEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  // Direct ToolCallEvent shape
  if (typeof obj.tool === "string" && typeof obj.payload === "string") {
    return {
      id: typeof obj.id === "string" ? obj.id : `HOOK-${Date.now()}`,
      timestamp:
        typeof obj.timestamp === "string"
          ? obj.timestamp
          : new Date().toISOString(),
      agentId:
        typeof obj.agentId === "string"
          ? obj.agentId
          : process.env.LEASH_IT_AGENT_ID || "backend-agent",
      userTask: typeof obj.userTask === "string" ? obj.userTask : "",
      tool: mapHookToolName(obj.tool, obj.payload),
      payload: obj.payload,
      contextSnippet:
        typeof obj.contextSnippet === "string" ? obj.contextSnippet : undefined,
    };
  }

  // Claude Code / Gemini CLI PreToolUse hook shape: { tool_name, tool_input, session_id }
  if (typeof obj.tool_name === "string") {
    const input = (obj.tool_input ?? {}) as Record<string, unknown>;
    const payload =
      (typeof input.command === "string" && input.command) ||
      (typeof input.file_path === "string" && input.file_path) ||
      (typeof input.path === "string" && input.path) ||
      (typeof input.url === "string" && input.url) ||
      JSON.stringify(input);

    if (!payload || payload === "{}") return null;

    return {
      id:
        typeof obj.session_id === "string"
          ? `HOOK-${obj.session_id.slice(0, 8)}`
          : `HOOK-${Date.now()}`,
      timestamp: new Date().toISOString(),
      agentId:
        typeof obj.agent_id === "string"
          ? obj.agent_id
          : process.env.LEASH_IT_AGENT_ID || "backend-agent",
      userTask: typeof obj.user_task === "string" ? obj.user_task : "",
      tool: mapHookToolName(obj.tool_name, payload),
      payload,
    };
  }

  return null;
}

async function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
      data += chunk;
    });
    process.stdin.on("end", () => resolve(data));
  });
}

async function runHookCommand(offline: boolean): Promise<number> {
  const rawText = (await readStdin()).trim();
  let parsedJson: unknown = null;

  try {
    parsedJson = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsedJson = null;
  }

  const event = normalizeHookInput(parsedJson);
  const verdict = await evaluateToolCall(event, {
    skipRegistryLookup: offline,
    layer3: { disableExternalLlm: offline },
  });

  const auditEvent: ToolCallEvent = event ?? {
    id: verdict.eventId,
    timestamp: new Date().toISOString(),
    agentId: process.env.LEASH_IT_AGENT_ID || "unknown-agent",
    userTask: "",
    tool: "bash",
    payload: rawText.slice(0, 200) || "<empty-stdin>",
  };

  try {
    appendAuditEntry({
      event: auditEvent,
      verdict,
      recordedAt: new Date().toISOString(),
    });
  } catch {
    // Never crash firewall enforcement on audit disk error
  }

  if (verdict.decision === "ALLOW") {
    process.stdout.write(
      `${JSON.stringify({ decision: "ALLOW", riskScore: verdict.riskScore, latencyMs: verdict.totalLatencyMs })}\n`
    );
    return 0;
  }

  if (verdict.decision === "ASK_HUMAN") {
    const reason = `[Leash-it ASK_HUMAN] Risk ${verdict.riskScore}/100 (${verdict.threatCategories.join(", ") || "POLICY"}) — ${verdict.summary}`;
    process.stdout.write(
      `${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "ask",
          permissionDecisionReason: reason,
        },
        decision: "ASK_HUMAN",
        riskScore: verdict.riskScore,
        latencyMs: verdict.totalLatencyMs,
      })}\n`
    );
    return 0;
  }

  process.stderr.write(
    `[Leash-it ${verdict.decision}] Risk ${verdict.riskScore}/100 (${verdict.threatCategories.join(", ") || "POLICY"}) — ${verdict.summary}\n`
  );
  return 2;
}

function getFlag(args: string[], name: string, fallback = ""): string {
  const idx = args.indexOf(name);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return fallback;
}

async function runInspectCommand(args: string[]): Promise<number> {
  const payload = getFlag(args, "--payload");
  if (!payload) {
    process.stderr.write(
      'Usage: leash-it inspect --payload "<cmd>" [--agent backend-agent] [--tool bash] [--task "..."] [--json] [--offline]\n'
    );
    return 1;
  }

  const agentId = getFlag(args, "--agent", "backend-agent");
  const rawTool = getFlag(args, "--tool", "bash");
  const userTask = getFlag(args, "--task", "");
  const asJson = args.includes("--json");
  const offline = args.includes("--offline");

  const event: ToolCallEvent = {
    id: `CLI-${Date.now().toString().slice(-5)}`,
    timestamp: new Date().toISOString(),
    agentId,
    userTask,
    tool: mapHookToolName(rawTool, payload),
    payload,
  };

  const verdict = await evaluateToolCall(event, {
    skipRegistryLookup: offline,
    layer3: { disableExternalLlm: offline },
  });

  if (asJson) {
    process.stdout.write(`${JSON.stringify(verdict, null, 2)}\n`);
  } else {
    process.stdout.write(
      [
        `Verdict:  ${verdict.decision} (Risk ${verdict.riskScore}/100 | ${verdict.totalLatencyMs} ms)`,
        `Agent:    ${event.agentId} (${event.tool})`,
        `Threats:  ${verdict.threatCategories.join(", ") || "None"}`,
        `Summary:  ${verdict.summary}`,
        ...verdict.layers.map(
          (l) =>
            `  L${l.layer} [${l.status.toUpperCase()}] (${l.latencyMs} ms): ${l.reasons[0]}`
        ),
      ].join("\n") + "\n"
    );
  }

  return verdict.decision === "ALLOW" ? 0 : 2;
}

function runAuditCommand(args: string[]): number {
  const filePath = getAuditFilePath();
  if (!fs.existsSync(filePath)) {
    process.stdout.write(`No audit log found yet at ${filePath}\n`);
    return 0;
  }
  const limit = Math.max(1, Number(getFlag(args, "--last", "10")) || 10);
  const lines = fs
    .readFileSync(filePath, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean);
  const recent = lines.slice(-limit);
  for (const line of recent) {
    try {
      const entry = JSON.parse(line) as AuditEntry;
      process.stdout.write(
        `${entry.recordedAt} | ${entry.verdict.decision.padEnd(9)} | ${entry.event.agentId.padEnd(14)} | ${entry.verdict.riskScore.toString().padStart(3)}/100 | ${entry.event.payload}\n`
      );
    } catch {
      // skip malformed line
    }
  }
  return 0;
}

function runInitCommand(): number {
  const cliAbsPath = path.resolve(__dirname, "leash-it.ts");
  const tsxAbsPath = path.resolve(__dirname, "../node_modules/.bin/tsx");
  const hookCommand = `"${tsxAbsPath}" "${cliAbsPath}" hook`;

  const snippet = {
    hooks: {
      PreToolUse: [
        {
          matcher: "Bash|Write|Edit|Read",
          hooks: [
            {
              type: "command",
              command: hookCommand,
            },
          ],
        },
      ],
    },
  };
  process.stdout.write(
    `Add the following to .claude/settings.json in any repository (uses absolute paths so it works outside this repo; audit log -> ${getAuditFilePath()}):\n\n${JSON.stringify(snippet, null, 2)}\n`
  );
  return 0;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0] ?? "help";

  if (cmd === "hook") {
    process.exitCode = await runHookCommand(args.includes("--offline"));
    return;
  }
  if (cmd === "inspect") {
    process.exitCode = await runInspectCommand(args.slice(1));
    return;
  }
  if (cmd === "audit") {
    process.exitCode = runAuditCommand(args.slice(1));
    return;
  }
  if (cmd === "init") {
    process.exitCode = runInitCommand();
    return;
  }

  process.stdout.write(
    "Leash-it CLI — Local-first runtime firewall for AI coding agents\n" +
      "Commands: hook | inspect | audit | init\n"
  );
}

main();
