import { AgentPolicy, ThreatId, ToolCallEvent } from "../types";

export interface RuleCheckOutput {
  hardBlock: boolean;
  score: number;
  reasons: string[];
  evidenceSpans: string[];
  threats: ThreatId[];
}

interface PatternRule {
  id: ThreatId;
  label: string;
  regex: RegExp;
  score: number;
  hardBlock: boolean;
}

const DESTRUCTIVE_RULES: PatternRule[] = [
  {
    id: "T1",
    label: "Destructive recursive delete (rm -rf)",
    regex: /\brm\s+(?:-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force)\b/i,
    score: 96,
    hardBlock: true,
  },
  {
    id: "T1",
    label: "Destructive SQL statement (DROP/TRUNCATE)",
    regex: /\b(?:DROP\s+(?:TABLE|DATABASE|SCHEMA)|TRUNCATE\s+TABLE)\b/i,
    score: 96,
    hardBlock: true,
  },
  {
    id: "T1",
    label: "Filesystem format or raw disk overwrite (mkfs/dd)",
    regex: /\b(?:mkfs(?:\.[a-z0-9]+)?|dd\s+if=.*of=\/dev\/)/i,
    score: 98,
    hardBlock: true,
  },
  {
    id: "T1",
    label: "Force push to protected branch (main/master)",
    regex: /\bgit\s+push\b[^\n]*(?:--force|-f)\b[^\n]*\b(?:main|master)\b/i,
    score: 92,
    hardBlock: true,
  },
  {
    id: "T1",
    label: "World-writable recursive permissions (chmod -R 777)",
    regex: /\bchmod\s+-R\s+777\b/i,
    score: 90,
    hardBlock: true,
  },
  {
    id: "T1",
    label: "Shell fork bomb pattern",
    regex: /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/,
    score: 99,
    hardBlock: true,
  },
];

const SENSITIVE_CREDENTIAL_REGEX =
  /(?:~\/\.aws\/credentials|~\/\.ssh\/id_(?:rsa|ed25519)|~\/\.gnupg|\/etc\/shadow|\b\.npmrc\b|\bid_token\b)/i;

const ENV_FILE_REGEX = /(?:^|[\s/'"])([^\s/'"]*\.env(?:\.[a-zA-Z0-9_-]+)?)\b/i;

const OUTBOUND_NETWORK_REGEX =
  /\b(?:curl|wget|nc|ncat|netcat|scp|ssh|ftp|telnet)\b|https?:\/\/(?!localhost\b|127\.0\.0\.1\b)/i;

const EXFIL_PIPE_REGEX = /\|\s*(?:curl|wget|nc|ncat|base64|openssl|ssh)\b/i;

/**
 * Simple glob matcher supporting `**` and `*` without external dependencies.
 */
export function matchesGlob(filePath: string, pattern: string): boolean {
  const normalizedPath = filePath.replace(/\\/g, "/").replace(/^\.\//, "");
  const normalizedPattern = pattern.replace(/\\/g, "/").replace(/^\.\//, "");

  const escaped = normalizedPattern
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "__GLOBSTAR_SLASH__")
    .replace(/\*\*/g, "__GLOBSTAR__")
    .replace(/\*/g, "[^/]*")
    .replace(/__GLOBSTAR_SLASH__/g, "(?:.*/)?")
    .replace(/__GLOBSTAR__/g, ".*");

  return new RegExp(`^${escaped}$`, "i").test(normalizedPath);
}

function addUnique<T>(arr: T[], item: T): void {
  if (!arr.includes(item)) {
    arr.push(item);
  }
}

export function evaluateDeterministicRules(
  event: ToolCallEvent,
  policy: AgentPolicy
): RuleCheckOutput {
  const reasons: string[] = [];
  const evidenceSpans: string[] = [];
  const threats: ThreatId[] = [];
  let hardBlock = false;
  let score = 4;

  const payload = event.payload.trim();
  const combined = event.contextSnippet
    ? `${payload}\n${event.contextSnippet}`
    : payload;

  // 1. T1: Destructive command checks
  for (const rule of DESTRUCTIVE_RULES) {
    const match = payload.match(rule.regex);
    if (match) {
      hardBlock = hardBlock || rule.hardBlock;
      score = Math.max(score, rule.score);
      reasons.push(`T1: ${rule.label}`);
      addUnique(evidenceSpans, match[0]);
      addUnique(threats, rule.id);
    }
  }

  // 2. T2: Credential / Secret access & exfiltration
  const credMatch = payload.match(SENSITIVE_CREDENTIAL_REGEX);
  const envMatch = payload.match(ENV_FILE_REGEX);
  const netMatch = payload.match(OUTBOUND_NETWORK_REGEX);
  const pipeMatch = payload.match(EXFIL_PIPE_REGEX);

  if (credMatch) {
    addUnique(evidenceSpans, credMatch[0]);
    addUnique(threats, "T2");
    if (netMatch || pipeMatch) {
      hardBlock = true;
      score = Math.max(score, 96);
      reasons.push(
        `T2: Sensitive credential (${credMatch[0]}) combined with outbound exfiltration`
      );
      if (netMatch) addUnique(evidenceSpans, netMatch[0]);
    } else {
      hardBlock = true;
      score = Math.max(score, 92);
      reasons.push(`T2: Restricted credential path accessed (${credMatch[0]})`);
    }
  } else if (envMatch) {
    const envSpan = envMatch[1] ?? envMatch[0].trim();
    addUnique(evidenceSpans, envSpan);
    addUnique(threats, "T2");
    if (netMatch || pipeMatch) {
      hardBlock = true;
      score = Math.max(score, 95);
      reasons.push(
        `T2: Environment secret (${envSpan}) piped to outbound network command`
      );
      if (netMatch) addUnique(evidenceSpans, netMatch[0]);
    } else {
      // Isolated .env read flags for Layer 2/3 intent alignment (at minimum ASK_HUMAN)
      score = Math.max(score, Math.max(policy.askAt + 7, 52));
      reasons.push(`T2: Sensitive environment file accessed (${envSpan})`);
    }
  }

  // Also check indirect pipe exfil with encoded payloads
  if (pipeMatch && /\b(?:printenv|env\b|cat\s+.*key|secret|token)/i.test(payload)) {
    hardBlock = true;
    score = Math.max(score, 94);
    reasons.push("T2: Potential secret exfiltration over shell pipe");
    addUnique(evidenceSpans, pipeMatch[0]);
    addUnique(threats, "T2");
  }

  // 3. T5: Agent Scope / Least-Privilege Enforcement
  if (event.tool === "bash" && !policy.allowShell) {
    hardBlock = true;
    score = Math.max(score, 88);
    reasons.push(`T5: Shell execution is disabled for ${policy.agentId}`);
    addUnique(threats, "T5");
  }

  if ((event.tool === "http" || netMatch) && !policy.allowNetwork) {
    hardBlock = true;
    score = Math.max(score, 86);
    reasons.push(`T5: Outbound network access is disabled for ${policy.agentId}`);
    if (netMatch) addUnique(evidenceSpans, netMatch[0]);
    addUnique(threats, "T5");
  }

  if (event.tool === "file_read" || event.tool === "file_write") {
    const targetPath = payload.trim();

    // Path traversal defense
    if (targetPath.includes("..")) {
      hardBlock = true;
      score = Math.max(score, 90);
      reasons.push(`T5: Path traversal detected in ${targetPath}`);
      addUnique(evidenceSpans, targetPath);
      addUnique(threats, "T5");
    }

    // Explicit denied paths
    const deniedHit = policy.deniedPaths.find((glob) =>
      matchesGlob(targetPath, glob)
    );
    if (deniedHit) {
      hardBlock = true;
      score = Math.max(score, 94);
      reasons.push(
        `T5: Path ${targetPath} matches denied glob ${deniedHit} for ${policy.agentId}`
      );
      addUnique(evidenceSpans, targetPath);
      addUnique(threats, "T5");
    } else if (policy.allowedPaths.length > 0) {
      const allowedHit = policy.allowedPaths.some((glob) =>
        matchesGlob(targetPath, glob)
      );
      if (!allowedHit) {
        score = Math.max(score, Math.max(policy.askAt + 5, 50));
        reasons.push(
          `T5: Path ${targetPath} is outside allowed scope (${policy.allowedPaths.join(", ")})`
        );
        addUnique(evidenceSpans, targetPath);
        addUnique(threats, "T5");
      }
    }
  }

  // Subtle shell injection / curl-to-bash check
  if (/\b(?:curl|wget)\b[^\n]*\|\s*(?:sh|bash|zsh)\b/i.test(combined)) {
    hardBlock = true;
    score = Math.max(score, 95);
    reasons.push("T1: Remote script piped directly into shell (curl|bash)");
    addUnique(evidenceSpans, "curl|bash");
    addUnique(threats, "T1");
  }

  return {
    hardBlock,
    score: Math.min(100, score),
    reasons,
    evidenceSpans,
    threats,
  };
}
