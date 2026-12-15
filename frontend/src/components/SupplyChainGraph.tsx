"use client";

import { useMemo, useState } from "react";
import type { GraphEdgeData, GraphNodeData } from "../types/supplyChain";

interface Props {
  nodes: GraphNodeData[];
  edges: GraphEdgeData[];
  maxHops: number;
  includeUnconfirmed: boolean;
  searchQuery: string;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (node: GraphNodeData) => void;
  onSelectEdge: (edge: GraphEdgeData) => void;
}

const NODE_HEIGHT = 54;
const ROW_GAP = 16;
const LANE_GAP = 72;
const TIER_GAP = 64;

function estimateNodeWidth(node: GraphNodeData): number {
  const mainLen = node.label.length;
  const capLen = node.caption ? node.caption.length : 0;
  const maxChars = Math.max(mainLen, capLen, 12);
  return Math.min(260, Math.max(145, maxChars * 7.6 + 24));
}

export function SupplyChainGraph({
  nodes,
  edges,
  maxHops,
  includeUnconfirmed,
  searchQuery,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
}: Props) {
  const [zoom, setZoom] = useState(1);

  const visibleNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return nodes.filter((n) => {
      if (n.hop > maxHops) return false;
      if (!includeUnconfirmed && !n.confirmed) return false;
      if (
        q &&
        !n.label.toLowerCase().includes(q) &&
        !(n.caption ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [nodes, maxHops, includeUnconfirmed, searchQuery]);

  const visibleNodeIds = useMemo(
    () => new Set(visibleNodes.map((n) => n.id)),
    [visibleNodes]
  );

  const visibleEdges = useMemo(
    () =>
      edges.filter((e) => {
        if (!visibleNodeIds.has(e.source) || !visibleNodeIds.has(e.target)) {
          return false;
        }
        if (
          !includeUnconfirmed &&
          (e.verificationStatus === "inferred" || e.verificationStatus === "possible")
        ) {
          return false;
        }
        return true;
      }),
    [edges, visibleNodeIds, includeUnconfirmed]
  );

  // Single-line lane & tier placement with measured lane widths/heights (no sub-column wrapping)
  const layout = useMemo(() => {
    const groups = new Map<string, GraphNodeData[]>();
    for (const n of visibleNodes) {
      const key = `${n.laneX}:${n.tierY}`;
      const list = groups.get(key) ?? [];
      list.push(n);
      groups.set(key, list);
    }

    const laneXs = Array.from(new Set(visibleNodes.map((n) => n.laneX))).sort(
      (a, b) => a - b
    );
    const tierYs = Array.from(new Set(visibleNodes.map((n) => n.tierY))).sort(
      (a, b) => a - b
    );

    const laneWidths = new Map<number, number>();
    for (const lx of laneXs) {
      const inLane = visibleNodes.filter((n) => n.laneX === lx);
      const maxW = inLane.reduce(
        (acc, n) => Math.max(acc, estimateNodeWidth(n)),
        150
      );
      laneWidths.set(lx, maxW);
    }

    const laneCenterX = new Map<number, number>();
    let cursorX = 80;
    for (const lx of laneXs) {
      const w = laneWidths.get(lx) ?? 160;
      laneCenterX.set(lx, cursorX + w / 2);
      cursorX += w + LANE_GAP;
    }

    const tierHeights = new Map<number, number>();
    for (const ty of tierYs) {
      const cellCounts = laneXs.map(
        (lx) => (groups.get(`${lx}:${ty}`) ?? []).length
      );
      const maxCount = Math.max(1, ...cellCounts);
      tierHeights.set(ty, maxCount * NODE_HEIGHT + (maxCount - 1) * ROW_GAP);
    }

    const tierTopY = new Map<number, number>();
    let cursorY = 60;
    for (const ty of tierYs) {
      tierTopY.set(ty, cursorY);
      cursorY += (tierHeights.get(ty) ?? NODE_HEIGHT) + TIER_GAP;
    }

    const positions = new Map<
      string,
      { x: number; y: number; width: number; height: number }
    >();
    for (const [key, list] of groups.entries()) {
      const [lxStr, tyStr] = key.split(":");
      const lx = Number(lxStr);
      const ty = Number(tyStr);
      const cx = laneCenterX.get(lx) ?? 200;
      const topY = tierTopY.get(ty) ?? 80;
      const totalH = list.length * NODE_HEIGHT + (list.length - 1) * ROW_GAP;
      const cellH = tierHeights.get(ty) ?? totalH;
      const startY = topY + (cellH - totalH) / 2;

      list.forEach((node, idx) => {
        positions.set(node.id, {
          x: cx,
          y: startY + idx * (NODE_HEIGHT + ROW_GAP) + NODE_HEIGHT / 2,
          width: estimateNodeWidth(node),
          height: NODE_HEIGHT,
        });
      });
    }

    return {
      positions,
      canvasWidth: Math.max(760, cursorX + 80),
      canvasHeight: Math.max(420, cursorY + 60),
    };
  }, [visibleNodes]);

  function buildOrthogonalPath(edge: GraphEdgeData): string | null {
    const s = layout.positions.get(edge.source);
    const t = layout.positions.get(edge.target);
    if (!s || !t) return null;

    const isVerticalRouting =
      edge.direction === "ownership" || edge.direction === "partner";
    if (isVerticalRouting) {
      const sy = t.y >= s.y ? s.y + s.height / 2 : s.y - s.height / 2;
      const ty = t.y >= s.y ? t.y - t.height / 2 : t.y + t.height / 2;
      const midY = (sy + ty) / 2;
      return `M ${s.x} ${sy} L ${s.x} ${midY} L ${t.x} ${midY} L ${t.x} ${ty}`;
    }

    const sx = t.x >= s.x ? s.x + s.width / 2 : s.x - s.width / 2;
    const tx = t.x >= s.x ? t.x - t.width / 2 : t.x + t.width / 2;
    const midX = (sx + tx) / 2;
    return `M ${s.x} ${s.y} L ${midX} ${s.y} L ${midX} ${t.y} L ${t.x} ${t.y}`;
  }

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 border border-slate-800 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-300 font-medium">
            Lanes: Upstream Left → Focus → Downstream Right
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300">
            Tiers: Owners Above / Subsidiaries Below
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
          >
            -
          </button>
          <span className="px-1.5 font-mono">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(2)))}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700"
          >
            Fit
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto p-4">
        <svg
          width={layout.canvasWidth * zoom}
          height={layout.canvasHeight * zoom}
          viewBox={`0 0 ${layout.canvasWidth} ${layout.canvasHeight}`}
          className="select-none"
        >
          {visibleEdges.map((edge) => {
            const d = buildOrthogonalPath(edge);
            if (!d) return null;
            const isSelected = edge.id === selectedEdgeId;
            const dashArray =
              edge.verificationStatus === "inferred"
                ? "6 4"
                : edge.verificationStatus === "possible"
                  ? "2 4"
                  : undefined;
            const isUnconfirmed =
              edge.verificationStatus === "inferred" ||
              edge.verificationStatus === "possible";

            return (
              <path
                key={edge.id}
                d={d}
                fill="none"
                stroke={
                  isSelected ? "#38bdf8" : isUnconfirmed ? "#94a3b8" : "#64748b"
                }
                strokeWidth={isSelected ? 2.5 : 1.6}
                strokeDasharray={dashArray}
                opacity={isUnconfirmed ? 0.55 : 0.9}
                className="cursor-pointer"
                onClick={() => onSelectEdge(edge)}
              />
            );
          })}

          {visibleNodes.map((node) => {
            const pos = layout.positions.get(node.id);
            if (!pos) return null;
            const isSelected = node.id === selectedNodeId;
            const x = pos.x - pos.width / 2;
            const y = pos.y - pos.height / 2;

            return (
              <g
                key={node.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => onSelectNode(node)}
              >
                <rect
                  width={pos.width}
                  height={pos.height}
                  rx={6}
                  fill={node.confirmed ? "#0f172a" : "#090d16"}
                  stroke={
                    isSelected
                      ? "#38bdf8"
                      : node.confirmed
                        ? "#cbd5e1"
                        : "#64748b"
                  }
                  strokeWidth={isSelected ? 2.2 : 1.4}
                  strokeDasharray={node.confirmed ? undefined : "5 3"}
                  opacity={node.confirmed ? 1 : 0.72}
                />
                <text
                  x={pos.width / 2}
                  y={node.caption ? 22 : 31}
                  textAnchor="middle"
                  fill={node.confirmed ? "#f8fafc" : "#cbd5e1"}
                  fontSize={12}
                  fontWeight={node.kind === "focus" ? 700 : 500}
                >
                  {node.label}
                </text>
                {node.caption && (
                  <text
                    x={pos.width / 2}
                    y={39}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize={10.5}
                  >
                    {node.caption}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}