"use client";

import React from "react";
import { FirewallVerdict, ToolCallEvent } from "@/lib/leash-it/types";

export interface StreamRecord {
  event: ToolCallEvent;
  verdict: FirewallVerdict;
}

interface Props {
  records: StreamRecord[];
  selectedEventId: string | null;
  agentFilter: string;
  onSelectAgent: (agentId: string) => void;
}

const AGENTS = ["backend-agent", "frontend-agent", "docs-agent"] as const;
const ROWS = [46, 88, 130] as const;
const STATIONS = [275, 480, 685, 865] as const;

export function TransitInterlockMap({
  records,
  selectedEventId,
  agentFilter,
  onSelectAgent,
}: Props) {
  const selectedAgent = records.find(
    (r) => r.event.id === selectedEventId
  )?.event.agentId;

  return (
    <svg
      className="w-full h-auto"
      viewBox="0 0 1000 156"
      fill="none"
      role="img"
      aria-label="Live 3-agent firewall transit interlock showing backend-agent, frontend-agent, and docs-agent across L1 Rules, L2 Adaption ML, L3 LLM Judge, and Execute stations"
    >
      {STATIONS.map((sx) => (
        <line
          key={sx}
          x1={sx}
          y1={22}
          x2={sx}
          y2={146}
          stroke="var(--border)"
          strokeWidth={1}
          strokeDasharray="3 4"
        />
      ))}

      <text x={275} y={14} textAnchor="middle" fill="var(--ink-3)" fontSize={12} className="mono-num">
        L1 Rules
      </text>
      <text x={480} y={14} textAnchor="middle" fill="var(--ink-3)" fontSize={12} className="mono-num">
        L2 Adaption ML
      </text>
      <text x={685} y={14} textAnchor="middle" fill="var(--ink-3)" fontSize={12} className="mono-num">
        L3 LLM Judge
      </text>
      <text x={865} y={14} textAnchor="middle" fill="var(--ink-3)" fontSize={12} className="mono-num">
        Execute
      </text>

      {AGENTS.map((agentId, idx) => {
        const y = ROWS[idx];
        const latest = records.find((r) => r.event.agentId === agentId);
        const decision = !latest
          ? "ALLOW"
          : latest.verdict.humanOverride === "APPROVED"
            ? "ALLOW"
            : latest.verdict.humanOverride === "DENIED"
              ? "BLOCK"
              : latest.verdict.decision;
        const stopStation = !latest
          ? 4
          : latest.verdict.humanOverride === "APPROVED"
            ? 4
            : latest.verdict.humanOverride === "DENIED"
              ? 3
              : latest.verdict.stopStation;
        const endX = STATIONS[Math.min(Math.max(stopStation - 1, 0), 3)];
        const strokeVar =
          decision === "ALLOW"
            ? "var(--allow)"
            : decision === "ASK_HUMAN"
              ? "var(--ask)"
              : "var(--block)";
        const statusText =
          decision === "ALLOW"
            ? "CLEARED"
            : decision === "ASK_HUMAN"
              ? "HOLD · APPROVAL"
              : "SUSPENDED";
        const pillW =
          decision === "ASK_HUMAN" ? 126 : decision === "BLOCK" ? 84 : 72;
        const isFocus = agentFilter === agentId || selectedAgent === agentId;
        const lineW = isFocus ? 4.5 : 3.2;

        const entryY = idx === 0 ? y - 10 : idx === 2 ? y + 10 : y;
        const pts =
          idx === 1
            ? `165,${y} ${endX},${y}`
            : `165,${entryY} 200,${entryY} 210,${y} ${endX},${y}`;
        const labelX = endX + 14;

        return (
          <g
            key={agentId}
            onClick={() => onSelectAgent(agentId)}
            style={{ cursor: "pointer" }}
          >
            <text
              x={10}
              y={entryY + 4}
              fill="var(--ink)"
              fontSize={12}
              fontWeight={isFocus ? 700 : 600}
              className="mono-num"
            >
              {agentId}
            </text>

            <polyline
              points={pts}
              stroke={strokeVar}
              strokeWidth={lineW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {endX < 865 && (
              <line
                x1={endX}
                y1={y}
                x2={865}
                y2={y}
                stroke="var(--track-idle)"
                strokeWidth={2.5}
                strokeDasharray="6 6"
              />
            )}

            {STATIONS.map((sx, sIdx) => {
              if (sx > endX) {
                return (
                  <circle
                    key={sx}
                    cx={sx}
                    cy={y}
                    r={4.5}
                    fill="var(--station-fill)"
                    stroke="var(--track-idle)"
                    strokeWidth={2}
                  />
                );
              }
              const isTerminal = sx === endX;
              const bypassedL3 = decision === "ALLOW" && sIdx === 2;
              if (bypassedL3) {
                return (
                  <circle
                    key={sx}
                    cx={sx}
                    cy={y}
                    r={4.5}
                    fill="var(--station-fill)"
                    stroke="var(--border-strong)"
                    strokeWidth={2}
                  />
                );
              }
              return (
                <circle
                  key={sx}
                  cx={sx}
                  cy={y}
                  r={isTerminal ? 7.5 : 5.5}
                  fill={isTerminal ? strokeVar : "var(--station-fill)"}
                  stroke={isTerminal ? "var(--station-fill)" : strokeVar}
                  strokeWidth={2.5}
                />
              );
            })}

            <rect
              x={labelX - 4}
              y={y - 11}
              width={pillW}
              height={22}
              rx={4}
              fill="var(--surface-alt)"
            />
            <text
              x={labelX + 2}
              y={y + 4}
              fill={strokeVar}
              fontSize={12}
              fontWeight={600}
              className="mono-num"
            >
              {statusText}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
