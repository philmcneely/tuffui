// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ChartScatter,
  CrownSimple,
  DotsSixVertical,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type ParetoPoint = {
  id: string;
  label: string;
  /** Optional secondary tag such as provider or variant name. */
  group?: string;
  /** Lower is better (e.g. cost per 1k runs or median latency in ms). */
  x: number;
  /** Higher is better (e.g. eval score 0–100). */
  y: number;
  /** Optional third metric shown in the detail bar (e.g. `"420ms"` or `"128k ctx"`). */
  meta?: string;
};

export type ParetoFrontierLabels = {
  noneUnderCap: string;
  frontier: string;
  dominated: string;
  dragHint: (xLabel: string) => string;
  eligibleOf: (eligible: number, total: number) => string;
};

const defaultLabels: ParetoFrontierLabels = {
  noneUnderCap: "None under cap",
  frontier: "Frontier",
  dominated: "Dominated",
  dragHint: (xLabel) => `Drag the ceiling pill to filter by ${xLabel.toLowerCase()}`,
  eligibleOf: (eligible, total) => `${eligible} of ${total} eligible`,
};

export type ParetoFrontierProps = {
  points: ParetoPoint[];
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: Icon;
  /** X-axis label (lower is better). */
  xLabel?: string;
  /** Y-axis label (higher is better). */
  yLabel?: string;
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
  /** Controlled X-axis ceiling (e.g. max cost or max latency). */
  cap?: number;
  defaultCap?: number;
  onCapChange?: (cap: number) => void;
  /** Called when a point is clicked. */
  onSelect?: (point: ParetoPoint) => void;
  /** Override UI strings for localization. */
  labels?: Partial<ParetoFrontierLabels>;
  className?: string;
};

const W = 540;
const H = 256;
const PAD = { top: 26, right: 20, bottom: 32, left: 46 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const round = (n: number) => Math.round(n * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Computes the Pareto-optimal subset where lower `x` and higher `y` dominate.
 * Returns points sorted by ascending `x`.
 */
function computeFrontier(points: ParetoPoint[]): ParetoPoint[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || b.y - a.y);
  const frontier: ParetoPoint[] = [];
  let bestY = -Infinity;
  for (const p of sorted) {
    if (p.y > bestY) {
      frontier.push(p);
      bestY = p.y;
    }
  }
  return frontier;
}

/**
 * Interactive Cost × Quality (or Latency × Accuracy) Pareto frontier chart.
 * Draws the non-dominated envelope, a draggable X-axis ceiling that picks the
 * best eligible option in real time, and interactive crosshairs on hover/click.
 */
export function ParetoFrontier({
  points,
  title = "Pareto frontier",
  subtitle,
  icon = ChartScatter,
  xLabel = "Cost / 1k runs",
  yLabel = "Eval score",
  formatX = (v) => `$${v.toFixed(2)}`,
  formatY = (v) => `${v.toFixed(1)}%`,
  cap: capProp,
  defaultCap,
  onCapChange,
  onSelect,
  labels: labelOverrides,
  className,
}: ParetoFrontierProps) {
  const labels = { ...defaultLabels, ...labelOverrides };

  const { xMin, xMax, yMin, yMax } = useMemo(() => {
    if (points.length === 0) return { xMin: 0, xMax: 10, yMin: 0, yMax: 100 };
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const rawXMax = Math.max(...xs);
    const rawYMin = Math.min(...ys);
    const rawYMax = Math.max(...ys);
    const ySpan = Math.max(rawYMax - rawYMin, 5);
    return {
      xMin: 0,
      xMax: rawXMax * 1.12,
      yMin: Math.max(0, Math.floor((rawYMin - ySpan * 0.18) / 5) * 5),
      yMax: Math.min(100, Math.ceil((rawYMax + ySpan * 0.12) / 5) * 5),
    };
  }, [points]);

  const [innerCap, setInnerCap] = useState<number>(defaultCap ?? xMax * 0.72);
  const cap = clamp(capProp ?? innerCap, xMin + (xMax - xMin) * 0.08, xMax);
  const setCap = (next: number) => {
    const clamped = round(clamp(next, xMin + (xMax - xMin) * 0.08, xMax));
    if (capProp === undefined) setInnerCap(clamped);
    onCapChange?.(clamped);
  };

  const frontier = useMemo(() => computeFrontier(points), [points]);
  const frontierIds = useMemo(() => new Set(frontier.map((p) => p.id)), [frontier]);

  const eligible = useMemo(() => points.filter((p) => p.x <= cap), [points, cap]);
  const bestPick = useMemo(() => {
    if (eligible.length === 0) return null;
    return eligible.reduce((best, p) =>
      p.y > best.y || (p.y === best.y && p.x < best.x) ? p : best,
    );
  }, [eligible]);

  const [activeId, setActiveId] = useState<string | null>(null);
  const focusedPoint =
    points.find((p) => p.id === activeId) ??
    bestPick ??
    frontier[frontier.length - 1] ??
    null;

  const toX = (x: number) => round(PAD.left + ((x - xMin) / (xMax - xMin)) * PLOT_W);
  const toY = (y: number) => round(PAD.top + (1 - (y - yMin) / (yMax - yMin)) * PLOT_H);

  // Smooth polyline + shaded area below the frontier.
  const { frontierLine, frontierArea } = useMemo(() => {
    if (frontier.length === 0) return { frontierLine: "", frontierArea: "" };
    const fx = (x: number) => round(PAD.left + ((x - xMin) / (xMax - xMin)) * PLOT_W);
    const fy = (y: number) => round(PAD.top + (1 - (y - yMin) / (yMax - yMin)) * PLOT_H);
    const line = frontier
      .map((p, i) => `${i === 0 ? "M" : "L"} ${fx(p.x)} ${fy(p.y)}`)
      .join(" ");
    if (frontier.length < 2) return { frontierLine: line, frontierArea: "" };
    const first = frontier[0];
    const last = frontier[frontier.length - 1];
    const bottom = round(PAD.top + PLOT_H);
    return {
      frontierLine: line,
      frontierArea: `${line} L ${fx(last.x)} ${bottom} L ${fx(first.x)} ${bottom} Z`,
    };
  }, [frontier, xMin, xMax, yMin, yMax]);

  const yTicks = useMemo(() => {
    const count = 4;
    return Array.from({ length: count + 1 }, (_, i) =>
      round(yMin + ((yMax - yMin) * i) / count),
    );
  }, [yMin, yMax]);

  const xTicks = useMemo(() => {
    const count = 4;
    return Array.from({ length: count + 1 }, (_, i) =>
      round(xMin + ((xMax - xMin) * i) / count),
    );
  }, [xMin, xMax]);

  // Dragging the cap line directly on the SVG.
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const capFromClientX = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * W;
    const ratio = (svgX - PAD.left) / PLOT_W;
    setCap(xMin + ratio * (xMax - xMin));
  };

  const onCapPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    capFromClientX(e.clientX);
  };

  const onCapPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragging.current) return;
    capFromClientX(e.clientX);
  };

  const onCapPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const onCapKeyDown = (e: React.KeyboardEvent) => {
    const step = (xMax - xMin) * (e.shiftKey ? 0.08 : 0.02);
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setCap(cap + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setCap(cap - step);
    }
  };

  const capX = toX(cap);

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle}
          aside={
            bestPick ? (
              <StatusPill tone="brand" size="sm" icon={CrownSimple}>
                {bestPick.label}
              </StatusPill>
            ) : (
              <StatusPill tone="warning" size="sm">
                {labels.noneUnderCap}
              </StatusPill>
            )
          }
        />

        <Panel className="p-4 @max-sm:p-3">
          {/* Top summary strip */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span aria-hidden="true" className="size-2 rounded-full bg-brand" />
                {labels.frontier} ({frontier.length})
              </span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-foreground/30"
                />
                {labels.dominated} ({points.length - frontier.length})
              </span>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {xLabel} ≤{" "}
              <span className="font-medium text-foreground">
                <RollingNumber value={formatX(cap)} />
              </span>
            </span>
          </div>

          {/* Interactive SVG scatter + frontier (Cartesian axes stay LTR) */}
          <div className="relative" dir="ltr">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`${typeof title === "string" ? title : "Pareto frontier"}: ${points.length} options plotted by ${xLabel} and ${yLabel}`}
              className="block w-full overflow-visible select-none"
            >
              {/* Horizontal gridlines + Y ticks */}
              {yTicks.map((tick) => {
                const y = toY(tick);
                return (
                  <g key={`y-${tick}`}>
                    <line
                      x1={PAD.left}
                      y1={y}
                      x2={W - PAD.right}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={0.07}
                      strokeDasharray={tick === yMin ? undefined : "2 3"}
                    />
                    <text
                      x={PAD.left - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-muted-foreground font-mono text-[10px] tabular-nums"
                    >
                      {formatY(tick)}
                    </text>
                  </g>
                );
              })}

              {/* X ticks */}
              {xTicks.map((tick) => {
                const x = toX(tick);
                return (
                  <text
                    key={`x-${tick}`}
                    x={x}
                    y={H - 8}
                    textAnchor="middle"
                    className="fill-muted-foreground font-mono text-[10px] tabular-nums"
                  >
                    {formatX(tick)}
                  </text>
                );
              })}

              {/* Over-cap dimmed mask */}
              <rect
                x={capX}
                y={PAD.top}
                width={Math.max(0, W - PAD.right - capX)}
                height={PLOT_H}
                rx={6}
                fill="currentColor"
                fillOpacity={0.035}
                className="pointer-events-none"
              />

              {/* Frontier shaded envelope */}
              {frontierArea && (
                <path
                  d={frontierArea}
                  fill="var(--brand)"
                  fillOpacity={0.07}
                  className="pointer-events-none"
                />
              )}

              {/* Pareto frontier curve */}
              {frontierLine && (
                <motion.path
                  d={frontierLine}
                  fill="none"
                  stroke="var(--brand)"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{
                    pathLength: 1,
                    opacity: 1,
                    transition: { duration: 0.65, ease: EASE_OUT },
                  }}
                  className="pointer-events-none"
                />
              )}

              {/* Focused point crosshairs */}
              {focusedPoint && (
                <g className="pointer-events-none">
                  <line
                    x1={PAD.left}
                    y1={toY(focusedPoint.y)}
                    x2={toX(focusedPoint.x)}
                    y2={toY(focusedPoint.y)}
                    stroke="var(--brand)"
                    strokeOpacity={0.35}
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={toX(focusedPoint.x)}
                    y1={toY(focusedPoint.y)}
                    x2={toX(focusedPoint.x)}
                    y2={PAD.top + PLOT_H}
                    stroke="var(--brand)"
                    strokeOpacity={0.35}
                    strokeDasharray="3 3"
                  />
                </g>
              )}

              {/* Draggable budget cap line */}
              <g
                role="slider"
                tabIndex={0}
                aria-label={xLabel}
                aria-valuemin={round(xMin)}
                aria-valuemax={round(xMax)}
                aria-valuenow={round(cap)}
                aria-valuetext={formatX(cap)}
                onPointerDown={onCapPointerDown}
                onPointerMove={onCapPointerMove}
                onPointerUp={onCapPointerUp}
                onKeyDown={onCapKeyDown}
                className="cursor-ew-resize touch-none outline-none"
              >
                <rect
                  x={capX - 14}
                  y={PAD.top - 18}
                  width={28}
                  height={PLOT_H + 18}
                  fill="transparent"
                />
                <line
                  x1={capX}
                  y1={PAD.top}
                  x2={capX}
                  y2={PAD.top + PLOT_H}
                  stroke="currentColor"
                  strokeOpacity={0.32}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
                <rect
                  x={capX - 24}
                  y={4}
                  width={48}
                  height={18}
                  rx={9}
                  className="fill-foreground"
                />
                <text
                  x={capX}
                  y={16}
                  textAnchor="middle"
                  className="fill-background font-mono text-[9.5px] font-medium tabular-nums"
                >
                  {formatX(cap)}
                </text>
              </g>

              {/* Data points */}
              {points.map((point) => {
                const cx = toX(point.x);
                const cy = toY(point.y);
                const onFrontier = frontierIds.has(point.id);
                const isBest = bestPick?.id === point.id;
                const isFocused = focusedPoint?.id === point.id;
                const inCap = point.x <= cap;

                return (
                  <g
                    key={point.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`${point.label}: ${formatY(point.y)}, ${formatX(point.x)}`}
                    onMouseEnter={() => setActiveId(point.id)}
                    onMouseLeave={() => setActiveId(null)}
                    onFocus={() => setActiveId(point.id)}
                    onBlur={() => setActiveId(null)}
                    onClick={() => {
                      setActiveId(point.id);
                      onSelect?.(point);
                    }}
                    className="cursor-pointer outline-none"
                    style={{
                      opacity: inCap ? 1 : 0.28,
                      transition: "opacity 180ms cubic-bezier(0.23,1,0.32,1)",
                    }}
                  >
                    <circle cx={cx} cy={cy} r={14} fill="transparent" />
                    {isBest && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10.5}
                        fill="var(--brand)"
                        fillOpacity={0.16}
                      />
                    )}
                    {isFocused && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={8.5}
                        fill="none"
                        stroke={onFrontier ? "var(--brand)" : "currentColor"}
                        strokeOpacity={0.45}
                        strokeWidth={1.5}
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isFocused ? 5.5 : onFrontier ? 4.8 : 4}
                      fill={onFrontier ? "var(--brand)" : "currentColor"}
                      fillOpacity={onFrontier ? 1 : 0.35}
                    />
                    {(onFrontier || isFocused) && (
                      <text
                        x={cx > W - 110 ? cx - 9 : cx + 9}
                        y={cy + 3.5}
                        textAnchor={cx > W - 110 ? "end" : "start"}
                        className={cn(
                          "pointer-events-none font-sans text-[10.5px] font-medium",
                          isFocused ? "fill-foreground" : "fill-muted-foreground",
                        )}
                      >
                        {point.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Focused model inspector bar */}
          <AnimatePresence mode="wait" initial={false}>
            {focusedPoint && (
              <motion.div
                key={focusedPoint.id}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={{ opacity: 0, y: -3, transition: exit }}
                className="mt-2.5"
              >
                <Inset className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        frontierIds.has(focusedPoint.id)
                          ? "bg-brand"
                          : "bg-foreground/35",
                      )}
                    />
                    <span className="truncate font-medium text-foreground">
                      {focusedPoint.label}
                    </span>
                    {focusedPoint.group && (
                      <span className="rounded-md bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground">
                        {focusedPoint.group}
                      </span>
                    )}
                    <StatusPill
                      tone={frontierIds.has(focusedPoint.id) ? "brand" : "neutral"}
                      size="sm"
                    >
                      {frontierIds.has(focusedPoint.id)
                        ? labels.frontier
                        : labels.dominated}
                    </StatusPill>
                  </div>

                  <div
                    dir="ltr"
                    className="flex items-center gap-3 font-mono tabular-nums"
                  >
                    <span className="text-foreground">{formatY(focusedPoint.y)}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-foreground">{formatX(focusedPoint.x)}</span>
                    {focusedPoint.meta && (
                      <>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-muted-foreground">{focusedPoint.meta}</span>
                      </>
                    )}
                  </div>
                </Inset>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtle hint */}
          <p className="mt-2.5 flex items-center justify-between text-[0.6875rem] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <DotsSixVertical weight="bold" className="size-3" aria-hidden="true" />
              {labels.dragHint(xLabel)}
            </span>
            <span className="font-mono tabular-nums">
              {labels.eligibleOf(eligible.length, points.length)}
            </span>
          </p>
        </Panel>
      </Shell>
    </MotionConfig>
  );
}
