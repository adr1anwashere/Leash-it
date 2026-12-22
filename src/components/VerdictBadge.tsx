import React from "react";
import { VerdictDecision } from "@/lib/leash-it/types";
import { VerdictIcon } from "./Icons";

export function VerdictBadge({ decision }: { decision: VerdictDecision }) {
  const style =
    decision === "ALLOW"
      ? {
          color: "var(--allow)",
          backgroundColor: "var(--allow-soft)",
          border: "1px solid var(--allow-border)",
        }
      : decision === "ASK_HUMAN"
        ? {
            color: "var(--ask)",
            backgroundColor: "var(--ask-soft)",
            border: "1px solid var(--ask-border)",
          }
        : {
            color: "var(--block)",
            backgroundColor: "var(--block-soft)",
            border: "1px solid var(--block-border)",
          };

  return (
    <span
      className="inline-flex items-center gap-1 mono-num text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap"
      style={style}
    >
      <VerdictIcon decision={decision} />
      <span>{decision}</span>
    </span>
  );
}

/**
 * Safely highlights matched evidence tokens inside a payload string without raw HTML injection.
 */
export function HighlightedPayload({
  payload,
  tokens,
  decision,
}: {
  payload: string;
  tokens: string[];
  decision: VerdictDecision;
}) {
  const cleaned = tokens
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length);

  if (cleaned.length === 0 || decision === "ALLOW") {
    return <span>{payload}</span>;
  }

  const escaped = cleaned.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = payload.split(regex);

  const markStyle =
    decision === "BLOCK"
      ? {
          backgroundColor: "var(--block-soft)",
          color: "var(--block)",
          borderBottom: "1.5px solid var(--block)",
        }
      : {
          backgroundColor: "var(--ask-soft)",
          color: "var(--ask)",
          borderBottom: "1.5px solid var(--ask)",
        };

  return (
    <>
      {parts.map((part, i) => {
        const isHit = cleaned.some(
          (tok) => tok.toLowerCase() === part.toLowerCase()
        );
        if (!isHit) return <React.Fragment key={i}>{part}</React.Fragment>;
        return (
          <mark
            key={i}
            className="px-1 rounded-sm"
            style={markStyle}
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}
