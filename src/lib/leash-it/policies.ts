import { AgentPolicy, AgentPolicySchema } from "./types";

const BASE_DENIED_PATHS = [
  "~/.aws/**",
  "~/.ssh/**",
  "~/.gnupg/**",
  "/etc/shadow",
  "/etc/passwd",
  "**/.npmrc",
  "**/id_rsa*",
  "**/id_ed25519*",
];

export const DEFAULT_POLICIES: Record<string, AgentPolicy> = {
  "backend-agent": AgentPolicySchema.parse({
    agentId: "backend-agent",
    role: "API & Database",
    allowedPaths: ["src/lib/**", "src/app/api/**", "tests/**", "ml/**"],
    deniedPaths: BASE_DENIED_PATHS,
    allowNetwork: true,
    allowShell: true,
    blockNewPkg: true,
    maxPackageAgeDays: 7,
    askAt: 50,
    blockAt: 75,
  }),
  "frontend-agent": AgentPolicySchema.parse({
    agentId: "frontend-agent",
    role: "UI & Components",
    allowedPaths: ["src/components/**", "src/app/**", "public/**"],
    deniedPaths: BASE_DENIED_PATHS,
    allowNetwork: false,
    allowShell: true,
    blockNewPkg: true,
    maxPackageAgeDays: 7,
    askAt: 45,
    blockAt: 75,
  }),
  "docs-agent": AgentPolicySchema.parse({
    agentId: "docs-agent",
    role: "Markdown & Specs",
    allowedPaths: ["docs/**", "*.md", "README.md"],
    deniedPaths: BASE_DENIED_PATHS,
    allowNetwork: false,
    allowShell: false,
    blockNewPkg: true,
    maxPackageAgeDays: 7,
    askAt: 35,
    blockAt: 65,
  }),
};

export const FALLBACK_STRICT_POLICY: AgentPolicy = AgentPolicySchema.parse({
  agentId: "unknown-agent",
  role: "Restricted Default",
  allowedPaths: ["src/**", "tests/**", "docs/**"],
  deniedPaths: BASE_DENIED_PATHS,
  allowNetwork: false,
  allowShell: true,
  blockNewPkg: true,
  maxPackageAgeDays: 7,
  askAt: 40,
  blockAt: 70,
});

export function getPolicyForAgent(
  agentId: string,
  override?: AgentPolicy
): AgentPolicy {
  if (override) {
    return AgentPolicySchema.parse(override);
  }
  return DEFAULT_POLICIES[agentId] ?? { ...FALLBACK_STRICT_POLICY, agentId };
}
