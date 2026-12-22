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
 * Uses whole-token matching for Latin/ASCII commands so sub-word classifier n-grams
 * (e.g. "inst" + "all") expand cleanly to whole tokens ("install", "reqeusts") instead of splitting words.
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

  const phraseTokens = cleaned.filter((t) => /\s/.test(t));
  const nonAsciiTokens = cleaned.filter((t) => /[^\x00-\x7F]/.test(t) && !/\s/.test(t));
  const asciiTokens = cleaned.filter((t) => !/[^\x00-\x7F]/.test(t) && !/\s/.test(t));

  // Step 1: Match exact multi-word phrase tokens first (e.g. "curl -X POST")
  const phraseChunks: Array<{ text: string; hit: boolean }> = [];
  if (phraseTokens.length > 0) {
    const escapedPhrases = phraseTokens.map((t) =>
      t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    );
    const phraseRe = new RegExp(`(${escapedPhrases.join("|")})`, "gi");
    for (const seg of payload.split(phraseRe)) {
      if (!seg) continue;
      const isPhraseHit = phraseTokens.some(
        (p) => p.toLowerCase() === seg.toLowerCase()
      );
      phraseChunks.push({ text: seg, hit: isPhraseHit });
    }
  } else {
    phraseChunks.push({ text: payload, hit: false });
  }

  // Step 2: For remaining segments, evaluate whole whitespace-separated tokens
  const rendered: React.ReactNode[] = [];
  let keyIdx = 0;

  for (const chunk of phraseChunks) {
    if (chunk.hit) {
      rendered.push(
        <mark key={keyIdx++} className="px-1 rounded-sm" style={markStyle}>
          {chunk.text}
        </mark>
      );
      continue;
    }

    const parts = chunk.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        rendered.push(<React.Fragment key={keyIdx++}>{part}</React.Fragment>);
        continue;
      }

      const lowPart = part.toLowerCase();

      // Non-ASCII / CJK tokens: highlight matched spans inside unspaced scripts cleanly
      if (/[^\x00-\x7F]/.test(part) && nonAsciiTokens.length > 0) {
        const escaped = nonAsciiTokens.map((t) =>
          t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        );
        const cjkRe = new RegExp(`(${escaped.join("|")})`, "gi");
        const subParts = part.split(cjkRe);
        for (const sp of subParts) {
          if (!sp) continue;
          const isCjkHit = nonAsciiTokens.some(
            (t) => t.toLowerCase() === sp.toLowerCase()
          );
          if (isCjkHit) {
            rendered.push(
              <mark key={keyIdx++} className="px-1 rounded-sm" style={markStyle}>
                {sp}
              </mark>
            );
          } else {
            rendered.push(<React.Fragment key={keyIdx++}>{sp}</React.Fragment>);
          }
        }
        continue;
      }

      // ASCII/Latin whole-token matching: never split inside a single word
      const isWholeTokenHit = asciiTokens.some((tok) => {
        const lowTok = tok.toLowerCase();
        if (lowPart === lowTok) return true;
        // Expand substantial sub-token n-grams (length >= 3) to highlight the whole word
        return lowTok.length >= 3 && lowPart.includes(lowTok);
      });

      if (isWholeTokenHit) {
        rendered.push(
          <mark key={keyIdx++} className="px-1 rounded-sm" style={markStyle}>
            {part}
          </mark>
        );
      } else {
        rendered.push(<React.Fragment key={keyIdx++}>{part}</React.Fragment>);
      }
    }
  }

  return <>{rendered}</>;
}
