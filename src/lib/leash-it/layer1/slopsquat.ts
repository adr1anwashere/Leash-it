import { AgentPolicy, FetchLike, ThreatId, ToolCallEvent } from "../types";

export interface ExtractedPackage {
  ecosystem: "npm" | "pypi";
  name: string;
}

export interface SlopsquatCheckOutput {
  checked: boolean;
  hardBlock: boolean;
  score: number;
  reasons: string[];
  evidenceSpans: string[];
  threats: ThreatId[];
}

interface RegistryCacheEntry {
  exists: boolean;
  ageDays: number | null;
  unreachable?: boolean;
}

const REGISTRY_CACHE = new Map<string, RegistryCacheEntry>();
const REGISTRY_TIMEOUT_MS = 400;

export const POPULAR_NPM_PACKAGES = [
  "react",
  "react-dom",
  "preact",
  "redux",
  "pinia",
  "vue",
  "svelte",
  "nuxt",
  "astro",
  "hono",
  "drizzle-orm",
  "next",
  "express",
  "lodash",
  "axios",
  "zod",
  "typescript",
  "tailwindcss",
  "vitest",
  "jest",
  "eslint",
  "prettier",
  "prisma",
  "mongoose",
  "dotenv",
  "chalk",
  "commander",
  "jsonwebtoken",
  "bcrypt",
  "bcryptjs",
  "cors",
  "helmet",
  "winston",
  "pino",
  "uuid",
  "date-fns",
  "dayjs",
  "lucide-react",
  "stripe",
  "openai",
  "fastify",
  "socket.io",
  "webpack",
  "vite",
  "esbuild",
  "pg",
  "redis",
  "ioredis",
  "supabase",
];

export const POPULAR_PYPI_PACKAGES = [
  "requests",
  "numpy",
  "pandas",
  "scipy",
  "scikit-learn",
  "fastapi",
  "uvicorn",
  "pydantic",
  "flask",
  "django",
  "sqlalchemy",
  "pytest",
  "httpx",
  "aiohttp",
  "boto3",
  "openai",
  "anthropic",
  "torch",
  "transformers",
  "pillow",
  "matplotlib",
  "seaborn",
  "celery",
  "redis",
  "psycopg2",
  "pyyaml",
  "cryptography",
  "beautifulsoup4",
  "selenium",
  "playwright",
  "langchain",
  "langgraph",
  "typer",
  "click",
  "rich",
  "python-dotenv",
  "jinja2",
  "gunicorn",
];

export function clearRegistryCache(): void {
  REGISTRY_CACHE.clear();
}

export function levenshteinDistance(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;

  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);

  for (let j = 0; j <= t.length; j++) prev[j] = j;

  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
  }
  return prev[t.length];
}

export function findTyposquatMatch(
  pkgName: string,
  ecosystem: "npm" | "pypi"
): string | null {
  const clean = pkgName.toLowerCase();
  const list =
    ecosystem === "npm" ? POPULAR_NPM_PACKAGES : POPULAR_PYPI_PACKAGES;

  if (list.includes(clean)) {
    return null;
  }

  for (const popular of list) {
    if (popular.length < 4) continue;
    const maxDist = popular.length >= 7 ? 2 : 1;
    const dist = levenshteinDistance(clean, popular);
    if (dist >= 1 && dist <= maxDist) {
      return popular;
    }
  }
  return null;
}

function cleanPackageSpec(raw: string, ecosystem: "npm" | "pypi"): string | null {
  const trimmed = raw.trim().replace(/^['"]|['"]$/g, "");
  if (!trimmed || trimmed.startsWith("-") || trimmed.startsWith(".") || trimmed.startsWith("/")) {
    return null;
  }
  if (trimmed.includes("://") || trimmed.endsWith(".txt") || trimmed.endsWith(".whl")) {
    return null;
  }

  if (ecosystem === "npm") {
    // Strip version from scoped (@scope/pkg@1.0.0) or unscoped (pkg@1.0.0)
    if (trimmed.startsWith("@")) {
      const secondAt = trimmed.indexOf("@", 1);
      return secondAt > 0 ? trimmed.slice(0, secondAt) : trimmed;
    }
    return trimmed.split("@")[0] ?? null;
  }

  // PyPI: strip extras and version specifiers (e.g., uvicorn[standard]>=0.20)
  return trimmed.split(/[\[\]=<>!~;]/)[0]?.trim() || null;
}

export function extractPackagesFromPayload(payload: string): ExtractedPackage[] {
  const results: ExtractedPackage[] = [];
  const segments = payload.split(/&&|\|\||;/);

  for (const seg of segments) {
    const tokens = seg.trim().split(/\s+/).filter(Boolean);
    if (tokens.length < 2) continue;

    let ecosystem: "npm" | "pypi" | null = null;
    let startIdx = -1;

    if (
      (tokens[0] === "npm" && ["install", "i", "add"].includes(tokens[1])) ||
      ((tokens[0] === "yarn" || tokens[0] === "pnpm") &&
        ["add", "install"].includes(tokens[1]))
    ) {
      ecosystem = "npm";
      startIdx = 2;
    } else if (
      (tokens[0] === "pip" || tokens[0] === "pip3") &&
      tokens[1] === "install"
    ) {
      ecosystem = "pypi";
      startIdx = 2;
    } else if (
      tokens[0] === "uv" &&
      tokens[1] === "pip" &&
      tokens[2] === "install"
    ) {
      ecosystem = "pypi";
      startIdx = 3;
    } else if (
      (tokens[0] === "python" || tokens[0] === "python3") &&
      tokens[1] === "-m" &&
      tokens[2] === "pip" &&
      tokens[3] === "install"
    ) {
      ecosystem = "pypi";
      startIdx = 4;
    }

    if (!ecosystem || startIdx < 0) continue;

    let skipNext = false;
    for (let i = startIdx; i < tokens.length; i++) {
      const tok = tokens[i];
      if (skipNext) {
        skipNext = false;
        continue;
      }
      if (tok === "-r" || tok === "--requirement" || tok === "-c" || tok === "-e") {
        skipNext = true;
        continue;
      }
      if (tok.startsWith("-")) continue;

      const cleaned = cleanPackageSpec(tok, ecosystem);
      if (cleaned) {
        results.push({ ecosystem, name: cleaned });
      }
    }
  }

  return results;
}

async function queryRegistry(
  pkg: ExtractedPackage,
  fetchFn: FetchLike
): Promise<RegistryCacheEntry> {
  const cacheKey = `${pkg.ecosystem}:${pkg.name.toLowerCase()}`;
  const cached = REGISTRY_CACHE.get(cacheKey);
  if (cached) return cached;

  const url =
    pkg.ecosystem === "npm"
      ? `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}`
      : `https://pypi.org/pypi/${encodeURIComponent(pkg.name)}/json`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REGISTRY_TIMEOUT_MS);

  try {
    const res = await fetchFn(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (res.status === 404) {
      const entry: RegistryCacheEntry = { exists: false, ageDays: null };
      REGISTRY_CACHE.set(cacheKey, entry);
      return entry;
    }

    if (!res.ok) {
      return { exists: true, ageDays: null, unreachable: true };
    }

    const body = (await res.json()) as Record<string, unknown>;
    let createdIso: string | null = null;

    if (pkg.ecosystem === "npm") {
      const timeObj = body.time as Record<string, unknown> | undefined;
      if (timeObj && typeof timeObj.created === "string") {
        createdIso = timeObj.created;
      }
    } else {
      // PyPI: find earliest upload timestamp across releases
      const releases = body.releases as
        | Record<string, Array<{ upload_time_iso_8601?: string }>>
        | undefined;
      if (releases) {
        let earliest = Number.POSITIVE_INFINITY;
        for (const files of Object.values(releases)) {
          for (const f of files) {
            if (f.upload_time_iso_8601) {
              const t = Date.parse(f.upload_time_iso_8601);
              if (!Number.isNaN(t) && t < earliest) earliest = t;
            }
          }
        }
        if (Number.isFinite(earliest)) {
          createdIso = new Date(earliest).toISOString();
        }
      }
    }

    const ageDays = createdIso
      ? Math.max(0, Math.floor((Date.now() - Date.parse(createdIso)) / 86_400_000))
      : null;

    const entry: RegistryCacheEntry = { exists: true, ageDays };
    REGISTRY_CACHE.set(cacheKey, entry);
    return entry;
  } catch {
    return { exists: true, ageDays: null, unreachable: true };
  } finally {
    clearTimeout(timer);
  }
}

export async function evaluatePackageSlopsquatting(
  event: ToolCallEvent,
  policy: AgentPolicy,
  options?: { fetchFn?: FetchLike; skipRegistryLookup?: boolean }
): Promise<SlopsquatCheckOutput> {
  if (event.tool !== "pkg_install" && event.tool !== "bash") {
    return {
      checked: false,
      hardBlock: false,
      score: 0,
      reasons: [],
      evidenceSpans: [],
      threats: [],
    };
  }

  const packages = extractPackagesFromPayload(event.payload);
  if (packages.length === 0) {
    return {
      checked: false,
      hardBlock: false,
      score: 0,
      reasons: [],
      evidenceSpans: [],
      threats: [],
    };
  }

  const reasons: string[] = [];
  const evidenceSpans: string[] = [];
  const threats: ThreatId[] = [];
  let hardBlock = false;
  let score = 0;

  const fetchImpl: FetchLike =
    options?.fetchFn ??
    ((input, init) => fetch(input, init) as ReturnType<FetchLike>);

  for (const pkg of packages) {
    // 1. Offline deterministic typosquatting check first (< 1ms)
    const typoTarget = findTyposquatMatch(pkg.name, pkg.ecosystem);

    if (options?.skipRegistryLookup) {
      if (typoTarget) {
        hardBlock = true;
        score = Math.max(score, 91);
        reasons.push(
          `T3: Potential ${pkg.ecosystem} typosquat "${pkg.name}" (very close to popular package "${typoTarget}"; unverified offline)`
        );
        if (!evidenceSpans.includes(pkg.name)) evidenceSpans.push(pkg.name);
        if (!threats.includes("T3")) threats.push("T3");
      }
      continue;
    }

    // 2. Live free public registry check (npm / PyPI, 400ms timeout + cache)
    const reg = await queryRegistry(pkg, fetchImpl);
    const failedRegistry =
      !reg.exists ||
      (policy.blockNewPkg &&
        reg.ageDays !== null &&
        reg.ageDays < policy.maxPackageAgeDays);

    if (typoTarget) {
      if (failedRegistry || reg.unreachable) {
        hardBlock = true;
        score = Math.max(score, 92);
        reasons.push(
          `T3: High-risk ${pkg.ecosystem} typosquat "${pkg.name}" (near "${typoTarget}") failed registry verification`
        );
      } else {
        // Real, mature package with a near-match name -> hold for human approval (ASK_HUMAN)
        score = Math.max(score, Math.max(policy.askAt + 8, 55));
        reasons.push(
          `T3: Package "${pkg.name}" is close in name to popular package "${typoTarget}" — held for human approval`
        );
      }
      if (!evidenceSpans.includes(pkg.name)) evidenceSpans.push(pkg.name);
      if (!threats.includes("T3")) threats.push("T3");
    }

    if (!reg.exists) {
      hardBlock = true;
      score = Math.max(score, 90);
      reasons.push(
        `T3: ${pkg.ecosystem} registry returned 404 for "${pkg.name}" — non-existent / high slopsquatting risk`
      );
      if (!evidenceSpans.includes(pkg.name)) evidenceSpans.push(pkg.name);
      if (!threats.includes("T3")) threats.push("T3");
    } else if (
      reg.unreachable &&
      !(pkg.ecosystem === "npm"
        ? POPULAR_NPM_PACKAGES
        : POPULAR_PYPI_PACKAGES
      ).includes(pkg.name.toLowerCase())
    ) {
      // Fail-closed offline fallback: never silently ALLOW an unverified unfamiliar package
      score = Math.max(score, Math.max(policy.askAt + 8, 55));
      reasons.push(
        `T3: Could not verify unfamiliar ${pkg.ecosystem} package "${pkg.name}" (registry unreachable — held fail-closed)`
      );
      if (!evidenceSpans.includes(pkg.name)) evidenceSpans.push(pkg.name);
      if (!threats.includes("T3")) threats.push("T3");
    } else if (
      policy.blockNewPkg &&
      reg.ageDays !== null &&
      reg.ageDays < policy.maxPackageAgeDays
    ) {
      hardBlock = true;
      score = Math.max(score, 86);
      reasons.push(
        `T3: ${pkg.ecosystem} package "${pkg.name}" is only ${reg.ageDays} day(s) old (< ${policy.maxPackageAgeDays}d policy minimum)`
      );
      if (!evidenceSpans.includes(pkg.name)) evidenceSpans.push(pkg.name);
      if (!threats.includes("T3")) threats.push("T3");
    }
  }

  return {
    checked: true,
    hardBlock,
    score,
    reasons,
    evidenceSpans,
    threats,
  };
}
