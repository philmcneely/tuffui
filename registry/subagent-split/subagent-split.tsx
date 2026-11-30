// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowClockwise,
  ArrowSquareOut,
  Check,
  CheckCircle,
  CircleNotch,
  GitFork,
  Sparkle,
  WarningCircle,
  XCircle,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { Tooltip } from "@/components/ui/tooltip-hint";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type SubagentStatus = "queued" | "running" | "needs-input" | "done" | "failed";

export type SubagentQuestion = {
  text: React.ReactNode;
  /** One button per option; the chosen one goes to `onAnswer`. */
  options: string[];
};

export type SubagentLane = {
  id: string;
  /** Role name, e.g. "Researcher". */
  role: string;
  /** The subtask the lead handed this subagent. */
  task: string;
  /** Phosphor icon in the lane tile. */
  icon?: Icon;
  /** Any CSS color. Defaults to the lane's place in the palette. */
  color?: string;
  status: SubagentStatus;
  /** What it is doing right now, or its last step. */
  step?: string;
  /** 0–1. */
  progress?: number;
  tokens?: number;
  elapsedMs?: number;
  /** Shown while `status` is `"needs-input"`. */
  question?: SubagentQuestion;
};

export type MergePoint = {
  id: string;
  text: React.ReactNode;
  /** Ids of the lanes this point came from. */
  sources: string[];
};

export type MergeStatus = "waiting" | "merging" | "ready" | "accepted";

export type SubagentSplitLabels = {
  accepted: string;
  merged: string;
  needsInputCount: (count: number) => string;
  doneSuffix: string;
  subtitle: (leadLabel: string, count: number) => string;
  splitInto: (leadLabel: string, count: number) => string;
  subagentsAria: string;
  mergedAnswer: string;
  pointsCount: (count: number) => string;
  reportsCount: (count: number) => string;
  mergingReports: (done: number) => string;
  waitingForSubagents: (remaining: number, total: number) => string;
  fromSourcesSr: (roles: string[]) => string;
  tokens: string;
  discard: string;
  acceptMerge: string;
  waitingToStart: string;
  rerunLane: (role: string) => string;
  openLane: (role: string) => string;
  laneProgressAria: (role: string) => string;
  statusQueued: string;
  statusRunning: string;
  statusNeedsInput: string;
  statusDone: string;
  statusFailed: string;
};

const defaultLabels: SubagentSplitLabels = {
  accepted: "Accepted",
  merged: "Merged",
  needsInputCount: (n) => `${n} needs input`,
  doneSuffix: "done",
  subtitle: (leadLabel, count) => `${leadLabel} · ${count} subagents`,
  splitInto: (leadLabel, count) => `${leadLabel} · split into ${count}`,
  subagentsAria: "Subagents",
  mergedAnswer: "Merged answer",
  pointsCount: (n) => `${n} ${n === 1 ? "point" : "points"}`,
  reportsCount: (n) => `${n} ${n === 1 ? "report" : "reports"}`,
  mergingReports: (done) => `Merging ${done} reports…`,
  waitingForSubagents: (remaining, total) =>
    `Waiting for ${remaining} of ${total} subagents to report back…`,
  fromSourcesSr: (roles) => ` From ${roles.join(" and ")}.`,
  tokens: "tokens",
  discard: "Discard",
  acceptMerge: "Accept merge",
  waitingToStart: "Waiting to start",
  rerunLane: (role) => `Re-run ${role}`,
  openLane: (role) => `Open ${role}`,
  laneProgressAria: (role) => `${role} progress`,
  statusQueued: "Queued",
  statusRunning: "Running",
  statusNeedsInput: "Needs input",
  statusDone: "Done",
  statusFailed: "Failed",
};

export type SubagentSplitProps = {
  /** What the lead agent was asked to do. */
  goal: React.ReactNode;
  /** Label above the goal. */
  leadLabel?: string;
  lanes: SubagentLane[];
  /** The merged answer, one point at a time. */
  points?: MergePoint[];
  mergeStatus?: MergeStatus;
  /** Shown in the merge block while lanes are still working. */
  waitingText?: React.ReactNode;
  /** Lane highlighted from outside, e.g. by a script. Hover takes over. */
  highlightedLaneId?: string | null;
  /** Point highlighted from outside. Its lanes light up. */
  highlightedPointId?: string | null;
  onRerunLane?: (laneId: string) => void;
  onOpenLane?: (laneId: string) => void;
  onAnswer?: (laneId: string, option: string) => void;
  onAccept?: () => void;
  onDiscard?: () => void;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  formatTokens?: (tokens: number) => string;
  formatElapsed?: (ms: number) => string;
  /** Override UI strings for localization. */
  labels?: Partial<SubagentSplitLabels>;
  className?: string;
};

const palette = ["var(--brand)", "#1a9e8c", "#bf5af2", "#b8862b", "#5e5ce6", "#30b0c7"];

const defaultTokens = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n));
const defaultElapsed = (ms: number) => {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
};

const statusMeta: Record<
  SubagentStatus,
  { key: keyof SubagentSplitLabels; tone: StatusTone; icon?: Icon }
> = {
  queued: { key: "statusQueued", tone: "neutral" },
  running: { key: "statusRunning", tone: "brand" },
  "needs-input": { key: "statusNeedsInput", tone: "warning", icon: WarningCircle },
  done: { key: "statusDone", tone: "positive", icon: CheckCircle },
  failed: { key: "statusFailed", tone: "negative", icon: XCircle },
};

const RAIL = 12; // Spine distance from the edge.
const GUTTER = 26; // Where lanes start.

type Geometry = {
  width: number;
  goalBottom: number;
  mergeTop: number;
  lanes: { id: string; cy: number }[];
};

const tint = (color: string, pct: number) =>
  `color-mix(in oklab, ${color} ${pct}%, transparent)`;

/**
 * A lead agent's split: the goal forks into subagent lanes on the left rail,
 * each lane reports back along the right rail, and the reports join into one
 * merged answer. Every point of the answer is marked with the lanes it came
 * from; hovering a point lights those lanes up, and the other way round.
 */
export function SubagentSplit({
  goal,
  leadLabel = "Lead agent",
  lanes,
  points = [],
  mergeStatus = "waiting",
  waitingText,
  highlightedLaneId = null,
  highlightedPointId = null,
  onRerunLane,
  onOpenLane,
  onAnswer,
  onAccept,
  onDiscard,
  icon = GitFork,
  title = "Subagent split",
  subtitle,
  formatTokens = defaultTokens,
  formatElapsed = defaultElapsed,
  labels: labelOverrides,
  className,
}: SubagentSplitProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const goalRef = useRef<HTMLDivElement>(null);
  const mergeRef = useRef<HTMLDivElement>(null);
  const laneRefs = useRef(new Map<string, HTMLLIElement>());
  const [geo, setGeo] = useState<Geometry | null>(null);

  const colorOf = (id: string) => {
    const i = lanes.findIndex((l) => l.id === id);
    return lanes[i]?.color ?? palette[Math.max(0, i) % palette.length];
  };
  const laneById = new Map(lanes.map((l) => [l.id, l]));

  // Rails are drawn from measured positions, so lanes can grow (a question
  // opens) and the curves follow.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const goalEl = goalRef.current;
      const mergeEl = mergeRef.current;
      if (!goalEl || !mergeEl) return;
      const top = box.getBoundingClientRect().top;
      const rect = (el: HTMLElement) => el.getBoundingClientRect();
      const next: Geometry = {
        width: box.offsetWidth,
        goalBottom: Math.round(rect(goalEl).bottom - top),
        mergeTop: Math.round(rect(mergeEl).top - top),
        // Rails meet a lane level with its icon tile.
        lanes: [...laneRefs.current.entries()]
          .map(([id, el]) => ({ id, cy: Math.round(rect(el).top - top + 28) }))
          .sort((a, b) => a.cy - b.cy),
      };
      setGeo((g) => (g && JSON.stringify(g) === JSON.stringify(next) ? g : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    for (const child of box.querySelectorAll("[data-measure]")) ro.observe(child);
    return () => ro.disconnect();
  }, [lanes.length]);

  const [hoverLane, setHoverLane] = useState<string | null>(null);
  const [hoverPoint, setHoverPoint] = useState<string | null>(null);
  const pointById = new Map(points.map((p) => [p.id, p]));
  const pointId = hoverPoint ?? (hoverLane ? null : highlightedPointId);
  const laneId = hoverLane ?? (hoverPoint ? null : highlightedLaneId);
  const lit = new Set<string>(
    pointId ? (pointById.get(pointId)?.sources ?? []) : laneId ? [laneId] : [],
  );
  const focus = lit.size > 0;

  const done = lanes.filter((l) => l.status === "done").length;
  const waiting = lanes.filter((l) => l.status === "needs-input").length;
  const tokens = lanes.reduce((a, l) => a + (l.tokens ?? 0), 0);
  const elapsed = Math.max(0, ...lanes.map((l) => l.elapsedMs ?? 0));
  const ready = mergeStatus === "ready" || mergeStatus === "accepted";

  const pill =
    mergeStatus === "accepted" ? (
      <StatusPill tone="positive" size="sm" icon={CheckCircle}>
        {labels.accepted}
      </StatusPill>
    ) : mergeStatus === "ready" ? (
      <StatusPill tone="brand" size="sm">
        {labels.merged}
      </StatusPill>
    ) : waiting ? (
      <StatusPill tone="warning" size="sm" icon={WarningCircle}>
        {labels.needsInputCount(waiting)}
      </StatusPill>
    ) : (
      <StatusPill tone="neutral" size="sm" className="font-mono tabular-nums">
        <span dir="ltr">
          <RollingNumber value={`${done}/${lanes.length}`} />
        </span>{" "}
        {labels.doneSuffix}
      </StatusPill>
    );

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-2xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle ?? labels.subtitle(leadLabel, lanes.length)}
          aside={pill}
        />

        <Panel className="p-3 @md:p-4">
          <div ref={boxRef} className="relative">
            {/* Rails. */}
            {geo && geo.lanes.length > 0 && (
              <Rails
                geo={geo}
                lanes={lanes}
                colorOf={colorOf}
                lit={lit}
                focus={focus}
                animate={!reduce}
              />
            )}

            {/* Goal. */}
            <div
              ref={goalRef}
              data-measure
              className="relative rounded-xl bg-foreground/[0.04] px-3.5 py-3"
            >
              <p className="mb-1 flex items-center gap-1.5 font-mono text-[0.625rem] tracking-[0.08em] text-muted-foreground uppercase">
                <Sparkle weight="fill" aria-hidden="true" className="size-3 text-brand" />
                {labels.splitInto(leadLabel, lanes.length)}
              </p>
              <p className="text-[0.875rem] text-pretty">{goal}</p>
            </div>

            {/* Lanes. */}
            <ul
              aria-label={labels.subagentsAria}
              className="relative flex flex-col gap-1.5 py-4"
              style={{ paddingLeft: GUTTER, paddingRight: GUTTER }}
            >
              {lanes.map((lane, i) => (
                <Lane
                  key={lane.id}
                  ref={(el) => {
                    if (el) laneRefs.current.set(lane.id, el);
                    else laneRefs.current.delete(lane.id);
                  }}
                  lane={lane}
                  index={i}
                  color={colorOf(lane.id)}
                  dim={focus && !lit.has(lane.id)}
                  hot={focus && lit.has(lane.id)}
                  onHover={(on) =>
                    setHoverLane((h) => (on ? lane.id : h === lane.id ? null : h))
                  }
                  onRerun={onRerunLane}
                  onOpen={onOpenLane}
                  onAnswer={onAnswer}
                  formatTokens={formatTokens}
                  formatElapsed={formatElapsed}
                  labels={labels}
                />
              ))}
            </ul>

            {/* Merge. */}
            <div
              ref={mergeRef}
              data-measure
              className="relative rounded-xl bg-foreground/[0.04] px-3.5 py-3"
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 font-mono text-[0.625rem] tracking-[0.08em] whitespace-nowrap text-muted-foreground uppercase">
                  <Sparkle
                    weight="fill"
                    aria-hidden="true"
                    className={cn(
                      "size-3 transition-colors duration-200",
                      ready || mergeStatus === "merging"
                        ? "text-brand"
                        : "text-muted-foreground",
                    )}
                  />
                  {labels.mergedAnswer}
                </p>
                {points.length > 0 && (
                  <p className="font-mono text-[0.625rem] tracking-[0.06em] whitespace-nowrap text-muted-foreground uppercase tabular-nums">
                    {labels.pointsCount(points.length)}
                    <span className="@max-sm:hidden"> · {labels.reportsCount(done)}</span>
                  </p>
                )}
              </div>

              <div aria-live="polite">
                {points.length === 0 ? (
                  <p className="py-1 text-[0.8125rem] text-muted-foreground">
                    {mergeStatus === "merging"
                      ? labels.mergingReports(done)
                      : (waitingText ??
                        labels.waitingForSubagents(lanes.length - done, lanes.length))}
                  </p>
                ) : (
                  <ul className="-mx-1.5 mt-1 flex flex-col">
                    <AnimatePresence initial={false}>
                      {points.map((p) => {
                        const on = focus
                          ? pointId === p.id || p.sources.some((s) => lit.has(s))
                          : true;
                        return (
                          <motion.li
                            key={p.id}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0, transition: enter }}
                            exit={{ opacity: 0, transition: exit }}
                          >
                            <div
                              tabIndex={0}
                              onPointerEnter={(e) =>
                                e.pointerType === "mouse" && setHoverPoint(p.id)
                              }
                              onPointerLeave={() =>
                                setHoverPoint((h) => (h === p.id ? null : h))
                              }
                              onFocus={() => setHoverPoint(p.id)}
                              onBlur={() => setHoverPoint((h) => (h === p.id ? null : h))}
                              className={cn(
                                "flex gap-2.5 rounded-lg px-1.5 py-1.5 text-[0.8125rem] leading-[1.45] transition-[background-color,opacity] duration-200 outline-none focus-visible:bg-foreground/[0.06]",
                                pointId === p.id && "bg-foreground/[0.05]",
                                !on && "opacity-40",
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className="mt-[5px] flex h-2.5 w-3 shrink-0 gap-[3px]"
                              >
                                {p.sources.map((s) => (
                                  <span
                                    key={s}
                                    className="block w-1 rounded-full"
                                    style={{ backgroundColor: colorOf(s) }}
                                  />
                                ))}
                              </span>
                              <span className="min-w-0 flex-1 text-pretty">
                                {p.text}
                                <span className="sr-only">
                                  {labels.fromSourcesSr(
                                    p.sources.map((s) => laneById.get(s)?.role ?? s),
                                  )}
                                </span>
                              </span>
                              <span
                                aria-hidden="true"
                                className="hidden shrink-0 pt-px font-mono text-[0.625rem] tracking-[0.04em] text-muted-foreground uppercase @md:block"
                              >
                                {p.sources.map((s, j) => (
                                  <span key={s}>
                                    {j > 0 && " + "}
                                    <span style={{ color: colorOf(s) }}>
                                      {laneById.get(s)?.role ?? s}
                                    </span>
                                  </span>
                                ))}
                              </span>
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </Panel>

        {/* Footer. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ps-3 pe-1 pt-2 pb-0.5">
          <p className="flex items-center gap-1 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
            <span dir="ltr">
              <RollingNumber value={formatTokens(tokens)} />
            </span>
            <span>{labels.tokens} ·</span>
            <span dir="ltr">
              <RollingNumber value={formatElapsed(elapsed)} />
            </span>
          </p>
          {(onAccept || onDiscard) && (
            <div className="flex items-center gap-2 @max-sm:w-full @max-sm:justify-end">
              {onDiscard && mergeStatus !== "accepted" && (
                <Button variant="quiet" onClick={onDiscard}>
                  {labels.discard}
                </Button>
              )}
              {onAccept && (
                <Button
                  variant="primary"
                  icon={Check}
                  iconWeight="bold"
                  disabled={mergeStatus !== "ready"}
                  onClick={onAccept}
                  className="@max-sm:flex-1"
                >
                  {mergeStatus === "accepted" ? labels.accepted : labels.acceptMerge}
                </Button>
              )}
            </div>
          )}
        </div>
      </Shell>
    </MotionConfig>
  );
}

function Rails({
  geo,
  lanes,
  colorOf,
  lit,
  focus,
  animate,
}: {
  geo: Geometry;
  lanes: SubagentLane[];
  colorOf: (id: string) => string;
  lit: Set<string>;
  focus: boolean;
  animate: boolean;
}) {
  const { width, goalBottom, mergeTop } = geo;
  const first = geo.lanes[0].cy;
  const last = geo.lanes[geo.lanes.length - 1].cy;
  const L = RAIL;
  const R = width - RAIL;
  const r = 9;
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={mergeTop + 4}
      className="pointer-events-none absolute start-0 top-0 overflow-visible rtl:-scale-x-100"
      fill="none"
      strokeLinecap="round"
    >
      {/* Spines: the fork runs down from the goal, the join down into the merge. */}
      <path
        d={`M${L} ${goalBottom - 2} V${last - r}`}
        strokeWidth={1.5}
        className="stroke-foreground/15"
      />
      <path
        d={`M${R} ${first + r} V${mergeTop + 2}`}
        strokeWidth={1.5}
        className="stroke-foreground/15"
      />
      {geo.lanes.map(({ id, cy }) => {
        const lane = lanes.find((l) => l.id === id);
        if (!lane) return null;
        const color = colorOf(id);
        const on = !focus || lit.has(id);
        const reported = lane.status === "done";
        const live = lane.status === "running";
        return (
          <g
            key={id}
            className="transition-opacity duration-200"
            style={{ opacity: on ? 1 : 0.25 }}
          >
            {/* Fork: from the spine into the lane. */}
            <motion.path
              d={`M${L} ${Math.max(goalBottom, cy - r - 14)} V${cy - r} Q${L} ${cy} ${L + r} ${cy} H${GUTTER - 4}`}
              stroke={color}
              strokeWidth={1.5}
              initial={animate ? { pathLength: 0, opacity: 0 } : false}
              animate={{ pathLength: 1, opacity: lane.status === "queued" ? 0.35 : 0.9 }}
              transition={{ duration: 0.4, ease: EASE_OUT }}
            />
            {live && animate && (
              <motion.circle
                r={2.5}
                fill={color}
                cy={cy}
                initial={{ cx: L + r, opacity: 0 }}
                animate={{ cx: [L + r, GUTTER - 4], opacity: [0, 1, 0] }}
                transition={{ duration: 1.1, ease: "linear", repeat: Infinity }}
              />
            )}
            {/* Join: the report travels back once the lane is done. */}
            {reported && (
              <motion.path
                d={`M${width - GUTTER + 4} ${cy} H${R - r} Q${R} ${cy} ${R} ${cy + r} V${Math.min(mergeTop, cy + r + 14)}`}
                stroke={color}
                strokeWidth={1.5}
                initial={animate ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
                style={{ opacity: 0.9 }}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Lane({
  ref,
  lane,
  index,
  color,
  dim,
  hot,
  onHover,
  onRerun,
  onOpen,
  onAnswer,
  formatTokens,
  formatElapsed,
  labels,
}: {
  ref: React.Ref<HTMLLIElement>;
  lane: SubagentLane;
  index: number;
  color: string;
  dim: boolean;
  hot: boolean;
  onHover: (on: boolean) => void;
  onRerun?: (id: string) => void;
  onOpen?: (id: string) => void;
  onAnswer?: (id: string, option: string) => void;
  formatTokens: (n: number) => string;
  formatElapsed: (ms: number) => string;
  labels: SubagentSplitLabels;
}) {
  const reduce = useReducedMotion();
  const meta = statusMeta[lane.status];
  const metaLabel = labels[meta.key] as string;
  const LaneIcon = lane.icon ?? Sparkle;
  const asking = lane.status === "needs-input" && lane.question;
  const queued = lane.status === "queued";
  const hasActions = !!(onRerun || onOpen);

  return (
    <motion.li
      ref={ref}
      data-measure
      initial={reduce ? false : { opacity: 0, x: -6 }}
      animate={{ opacity: dim ? 0.45 : 1, x: 0 }}
      transition={{ duration: 0.24, ease: EASE_OUT, delay: reduce ? 0 : index * 0.05 }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
      onPointerLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onHover(false)}
      className={cn(
        "group/lane relative rounded-xl px-3 py-2.5 transition-colors duration-200 @max-sm:px-2.5",
        hot ? "bg-foreground/[0.07]" : "bg-foreground/[0.04]",
      )}
    >
      <div className="flex items-start gap-3 @max-sm:gap-2.5">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[10px] transition-opacity duration-200",
            queued && "opacity-50",
          )}
          style={{ backgroundColor: tint(color, 16), color }}
        >
          <LaneIcon weight="fill" className="size-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-[0.8125rem]">
              <span className="font-medium">{lane.role}</span>
              <span className="text-muted-foreground @max-sm:hidden"> · {lane.task}</span>
            </p>
            <StatusPill tone={meta.tone} size="sm" icon={meta.icon}>
              {metaLabel}
            </StatusPill>
          </div>
          <p className="truncate text-xs text-muted-foreground @sm:hidden">{lane.task}</p>

          <div className="relative mt-1 flex h-5 items-center gap-2">
            <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground">
              {lane.status === "running" && (
                <CircleNotch
                  weight="bold"
                  aria-hidden="true"
                  className="size-3 shrink-0 animate-spin motion-reduce:animate-none"
                  style={{ color }}
                />
              )}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={lane.step ?? "idle"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0, transition: enter }}
                  exit={{ opacity: 0, y: -4, transition: exit }}
                  className="truncate"
                >
                  {lane.step ?? (queued ? labels.waitingToStart : "")}
                </motion.span>
              </AnimatePresence>
            </p>
            <p
              dir="ltr"
              className={cn(
                "flex shrink-0 items-center gap-1 font-mono text-[0.6875rem] text-muted-foreground tabular-nums transition-opacity duration-150",
                hasActions &&
                  "[@media(hover:hover)]:group-focus-within/lane:opacity-0 [@media(hover:hover)]:group-hover/lane:opacity-0",
              )}
            >
              {/* Narrow lanes keep the time; the footer still sums tokens. */}
              {lane.tokens != null && (
                <RollingNumber
                  value={formatTokens(lane.tokens)}
                  className="@max-sm:hidden"
                />
              )}
              {lane.tokens != null && lane.elapsedMs != null && (
                <span className="@max-sm:hidden">·</span>
              )}
              {lane.elapsedMs != null && (
                <RollingNumber value={formatElapsed(lane.elapsedMs)} />
              )}
            </p>
            {hasActions && (
              <div className="flex shrink-0 items-center gap-0.5 transition-opacity duration-150 [@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:absolute [@media(hover:hover)]:end-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/lane:pointer-events-auto [@media(hover:hover)]:group-focus-within/lane:opacity-100 [@media(hover:hover)]:group-hover/lane:pointer-events-auto [@media(hover:hover)]:group-hover/lane:opacity-100">
                {onRerun && (
                  <LaneAction
                    icon={ArrowClockwise}
                    label={labels.rerunLane(lane.role)}
                    disabled={lane.status === "running" || queued}
                    onClick={() => onRerun(lane.id)}
                  />
                )}
                {onOpen && (
                  <LaneAction
                    icon={ArrowSquareOut}
                    label={labels.openLane(lane.role)}
                    onClick={() => onOpen(lane.id)}
                  />
                )}
              </div>
            )}
          </div>

          <ProgressBar
            value={(lane.progress ?? (lane.status === "done" ? 1 : 0)) * 100}
            color={lane.status === "needs-input" ? "var(--warning)" : color}
            label={labels.laneProgressAria(lane.role)}
            className="mt-2 h-1"
          />

          <AnimatePresence initial={false}>
            {asking && (
              <motion.div
                key="ask"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: exit }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <div className="pt-2.5">
                  <p className="text-[0.8125rem] text-pretty">{lane.question!.text}</p>
                  {onAnswer && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {lane.question!.options.map((o) => (
                        <Button
                          key={o}
                          size="sm"
                          variant="secondary"
                          onClick={() => onAnswer(lane.id, o)}
                          className="h-7 px-3 text-xs"
                        >
                          {o}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.li>
  );
}

function LaneAction({
  icon: IconComponent,
  label,
  disabled,
  onClick,
}: {
  icon: Icon;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className="flex size-6 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,scale] duration-150 ease-ui-out outline-none hover:bg-foreground/[0.08] hover:text-foreground focus-visible:bg-foreground/[0.1] focus-visible:text-foreground active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35"
      >
        <IconComponent weight="bold" className="size-3.5" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
