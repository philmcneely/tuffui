// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import { Ranking, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Segmented } from "@/components/ui/segmented-control";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type BumpSeries = {
  id: string;
  label: string;
  /** Numeric scores, one per entry in `columns`. Higher ranks better (#1). */
  values: number[];
  /** Optional CSS color. Defaults to brand, positive, warning and neutral grays. */
  color?: string;
};

export type BumpMode = "rank" | "score";

export type BumpRankingsLabels = {
  rank: string;
  score: string;
  strongestIn: string;
  avg: string;
  upRanks: (count: number) => string;
  downRanks: (count: number) => string;
  heldRank: string;
};

const defaultLabels: BumpRankingsLabels = {
  rank: "Rank",
  score: "Score",
  strongestIn: "strongest in",
  avg: "avg",
  upRanks: (n) => `↑ ${n} ${n === 1 ? "rank" : "ranks"}`,
  downRanks: (n) => `↓ ${n} ${n === 1 ? "rank" : "ranks"}`,
  heldRank: "Held rank",
};

export type BumpRankingsProps = {
  columns: string[];
  series: BumpSeries[];
  mode?: BumpMode;
  defaultMode?: BumpMode;
  onModeChange?: (mode: BumpMode) => void;
  formatValue?: (value: number) => string;
  /** Override UI strings for localization. */
  labels?: Partial<BumpRankingsLabels>;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: Icon;
  className?: string;
};

const PALETTE = [
  "var(--brand)",
  "var(--positive)",
  "var(--warning)",
  "color-mix(in oklab, var(--foreground) 55%, transparent)",
  "color-mix(in oklab, var(--foreground) 32%, transparent)",
  "color-mix(in oklab, var(--foreground) 20%, transparent)",
];

const W = 540;
const H = 248;
const PAD = { top: 44, right: 112, bottom: 20, left: 26 };
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;

const round = (n: number) => Math.round(n * 100) / 100;

/** Smooth horizontal cubic Bezier connecting each column point in order. */
function ribbonPath(coords: ReadonlyArray<readonly [number, number]>): string {
  if (coords.length === 0) return "";
  let d = `M ${coords[0][0]} ${coords[0][1]}`;
  for (let i = 1; i < coords.length; i++) {
    const [x0, y0] = coords[i - 1];
    const [x1, y1] = coords[i];
    const mx = round((x0 + x1) / 2);
    d += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

/**
 * Interactive bump chart showing how models, tools or prompt versions trade
 * ranks across benchmarks or time. Smooth Bezier ribbons morph between Rank
 * lanes and true Score positions, with click/hover spotlighting and node pills.
 */
export function BumpRankings({
  columns,
  series,
  mode: modeProp,
  defaultMode = "rank",
  onModeChange,
  formatValue = (v) => v.toFixed(1),
  labels: labelOverrides,
  title = "Bump rankings",
  subtitle,
  icon = Ranking,
  className,
}: BumpRankingsProps) {
  const labels = { ...defaultLabels, ...labelOverrides };

  const [innerMode, setInnerMode] = useState<BumpMode>(defaultMode);
  const mode = modeProp ?? innerMode;
  const setMode = (next: BumpMode) => {
    if (modeProp === undefined) setInnerMode(next);
    onModeChange?.(next);
  };

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(series[0]?.id ?? null);
  const spotlightId = hoveredId ?? pinnedId;

  const { ranksById, minVal, maxVal } = useMemo(() => {
    const ranks: Record<string, number[]> = Object.fromEntries(
      series.map((s) => [s.id, []]),
    );
    let min = Infinity;
    let max = -Infinity;

    for (let col = 0; col < columns.length; col++) {
      const ordered = [...series]
        .map((s) => ({ id: s.id, v: s.values[col] ?? 0 }))
        .sort((a, b) => b.v - a.v);
      ordered.forEach((entry, rankIdx) => {
        ranks[entry.id][col] = rankIdx;
        if (entry.v < min) min = entry.v;
        if (entry.v > max) max = entry.v;
      });
    }

    if (!Number.isFinite(min)) {
      min = 0;
      max = 100;
    }
    const span = Math.max(max - min, 1);
    return {
      ranksById: ranks,
      minVal: min - span * 0.08,
      maxVal: max + span * 0.08,
    };
  }, [columns.length, series]);

  const colX = (col: number) =>
    columns.length <= 1
      ? round(PAD.left + PLOT_W / 2)
      : round(PAD.left + (col / (columns.length - 1)) * PLOT_W);

  const prepared = useMemo(() => {
    const getX = (col: number) =>
      columns.length <= 1
        ? round(PAD.left + PLOT_W / 2)
        : round(PAD.left + (col / (columns.length - 1)) * PLOT_W);

    const getY = (seriesId: string, col: number, value: number) => {
      if (mode === "score") {
        const t = (value - minVal) / (maxVal - minVal);
        return round(PAD.top + (1 - t) * PLOT_H);
      }
      const rank = ranksById[seriesId]?.[col] ?? 0;
      const n = Math.max(series.length - 1, 1);
      return round(PAD.top + (rank / n) * PLOT_H);
    };

    return series.map((item, index) => {
      const color = item.color ?? PALETTE[index % PALETTE.length];
      const ranks = ranksById[item.id] ?? [];
      const coords = columns.map(
        (_, col) => [getX(col), getY(item.id, col, item.values[col] ?? 0)] as const,
      );
      const firstRank = ranks[0] ?? 0;
      const lastRank = ranks[ranks.length - 1] ?? 0;
      const delta = firstRank - lastRank;
      const avg =
        item.values.length > 0
          ? item.values.reduce((a, b) => a + b, 0) / item.values.length
          : 0;
      let bestCol = 0;
      item.values.forEach((v, i) => {
        if (v > (item.values[bestCol] ?? -Infinity)) bestCol = i;
      });
      return {
        item,
        color,
        ranks,
        coords,
        path: ribbonPath(coords),
        lastRank,
        delta,
        avg,
        bestCol,
      };
    });
  }, [columns, mode, ranksById, series, minVal, maxVal]);

  const orderedForPaint = useMemo(() => {
    return [...prepared].sort((a, b) =>
      a.item.id === spotlightId ? 1 : b.item.id === spotlightId ? -1 : 0,
    );
  }, [prepared, spotlightId]);

  const active = prepared.find((p) => p.item.id === spotlightId) ?? prepared[0] ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle}
          aside={
            <Segmented
              label={`${labels.rank} / ${labels.score}`}
              size="sm"
              value={mode}
              onValueChange={(next) => setMode(next as BumpMode)}
              options={[
                { value: "rank", label: labels.rank },
                { value: "score", label: labels.score },
              ]}
            />
          }
        />

        <Panel className="p-4 @max-sm:p-3">
          {/* Interactive SVG Bump Chart (timeline/axes stay LTR) */}
          <div dir="ltr">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`${typeof title === "string" ? title : "Bump rankings"}: ${columns.join(", ")}`}
              className="block w-full overflow-visible select-none"
            >
              {mode === "rank" &&
                series.map((_, rankIdx) => {
                  const n = Math.max(series.length - 1, 1);
                  const y = round(PAD.top + (rankIdx / n) * PLOT_H);
                  return (
                    <text
                      key={`rank-${rankIdx}`}
                      x={PAD.left - 12}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-muted-foreground font-mono text-[10px] tabular-nums"
                    >
                      #{rankIdx + 1}
                    </text>
                  );
                })}

              {columns.map((col, i) => {
                const x = colX(i);
                return (
                  <g key={col}>
                    <line
                      x1={x}
                      y1={PAD.top - 6}
                      x2={x}
                      y2={PAD.top + PLOT_H + 6}
                      stroke="currentColor"
                      strokeOpacity={0.07}
                      strokeDasharray="2 3"
                    />
                    <text
                      x={x}
                      y={14}
                      textAnchor="middle"
                      className="fill-muted-foreground font-mono text-[10px] tracking-[0.04em] uppercase"
                    >
                      {col}
                    </text>
                  </g>
                );
              })}

              {orderedForPaint.map(({ item, color, coords, path, lastRank, delta }) => {
                const isSpot = item.id === spotlightId;
                const dimmed = spotlightId !== null && !isSpot;
                const lastCoord = coords[coords.length - 1];

                return (
                  <g
                    key={item.id}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() =>
                      setPinnedId((prev) => (prev === item.id ? null : item.id))
                    }
                    className="cursor-pointer"
                    style={{
                      opacity: dimmed ? 0.18 : 1,
                      transition: "opacity 180ms cubic-bezier(0.23,1,0.32,1)",
                    }}
                  >
                    <path d={path} fill="none" stroke="transparent" strokeWidth={14} />

                    <motion.path
                      d={path}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSpot ? 2.75 : 1.75}
                      strokeLinecap="round"
                      animate={{ d: path }}
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                    />

                    {coords.map(([cx, cy], colIdx) => {
                      const val = item.values[colIdx] ?? 0;
                      return (
                        <g key={`${item.id}-${colIdx}`}>
                          <motion.circle
                            cx={cx}
                            cy={cy}
                            r={isSpot ? 4.5 : 3.2}
                            fill={color}
                            stroke="var(--surface-inset)"
                            strokeWidth={1.75}
                            animate={{ cx, cy }}
                            transition={{ duration: 0.35, ease: EASE_OUT }}
                          />
                          {isSpot && (
                            <motion.g
                              initial={{ opacity: 0, y: 2 }}
                              animate={{ opacity: 1, y: 0, transition: enter }}
                            >
                              <rect
                                x={cx - 17}
                                y={cy - 22}
                                width={34}
                                height={15}
                                rx={5}
                                className="fill-foreground"
                              />
                              <text
                                x={cx}
                                y={cy - 11.5}
                                textAnchor="middle"
                                className="fill-background font-mono text-[9px] font-medium tabular-nums"
                              >
                                {formatValue(val)}
                              </text>
                            </motion.g>
                          )}
                        </g>
                      );
                    })}

                    {lastCoord && (
                      <motion.g
                        animate={{ y: lastCoord[1] }}
                        transition={{ duration: 0.35, ease: EASE_OUT }}
                      >
                        <text
                          x={lastCoord[0] + 10}
                          y={3.5}
                          className={cn(
                            "font-sans text-[10.5px] font-medium",
                            isSpot ? "fill-foreground" : "fill-muted-foreground",
                          )}
                        >
                          {item.label}
                        </text>
                        <text
                          x={W - 4}
                          y={3.5}
                          textAnchor="end"
                          className={cn(
                            "font-mono text-[9.5px] font-medium tabular-nums",
                            delta > 0
                              ? "fill-positive"
                              : delta < 0
                                ? "fill-negative"
                                : "fill-muted-foreground",
                          )}
                        >
                          {delta > 0
                            ? `+${delta}`
                            : delta < 0
                              ? `${delta}`
                              : `#${lastRank + 1}`}
                        </text>
                      </motion.g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive series selector pills */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {prepared.map(({ item, color, lastRank }) => {
              const isSpot = item.id === spotlightId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() =>
                    setPinnedId((prev) => (prev === item.id ? null : item.id))
                  }
                  aria-pressed={pinnedId === item.id}
                  className={cn(
                    "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-[background-color,color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]",
                    isSpot
                      ? "bg-foreground/[0.09] text-foreground"
                      : "bg-foreground/[0.03] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span>{item.label}</span>
                  <span
                    dir="ltr"
                    className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums"
                  >
                    #{lastRank + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Spotlighted series summary */}
          <AnimatePresence mode="wait" initial={false}>
            {active && (
              <motion.div
                key={active.item.id}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={{ opacity: 0, y: -3, transition: exit }}
                className="mt-2.5"
              >
                <Inset className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ backgroundColor: active.color }}
                    />
                    <span className="font-medium text-foreground">
                      {active.item.label}
                    </span>
                    <span className="text-muted-foreground">
                      {labels.strongestIn}{" "}
                      <span className="text-foreground">{columns[active.bestCol]}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums">
                    <span className="text-muted-foreground">
                      {labels.avg}{" "}
                      <span dir="ltr" className="text-foreground">
                        {formatValue(active.avg)}
                      </span>
                    </span>
                    <span className="text-muted-foreground">·</span>
                    <span
                      className={cn(
                        active.delta > 0
                          ? "text-positive"
                          : active.delta < 0
                            ? "text-negative"
                            : "text-muted-foreground",
                      )}
                    >
                      {active.delta > 0
                        ? labels.upRanks(active.delta)
                        : active.delta < 0
                          ? labels.downRanks(Math.abs(active.delta))
                          : labels.heldRank}
                    </span>
                  </div>
                </Inset>
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>
      </Shell>
    </MotionConfig>
  );
}
