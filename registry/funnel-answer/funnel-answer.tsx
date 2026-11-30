// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowDown,
  CaretDown,
  FunnelSimple,
  Sparkle,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { useState } from "react";
import {
  PromptSuggestions,
  type PromptSuggestion,
} from "@/components/ui/prompt-suggestions";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { CSS_EASE_OUT, EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type FunnelReason = {
  id: string;
  /** "OAuth error on Google Drive" */
  label: string;
  /** Share of the users who left here, 0–1. */
  share: number;
};

export type FunnelSegment = {
  id: string;
  /** "Desktop", "Mobile", "Team plan"… */
  label: string;
  /** Conversion to the next step within this segment, 0–1. */
  conversion: number;
};

export type FunnelDropoff = {
  /** Up to three are shown, largest first. */
  reasons: FunnelReason[];
  segments?: FunnelSegment[];
  /** The agent's note under the breakdown. */
  note?: React.ReactNode;
};

export type FunnelStep = {
  id: string;
  label: string;
  /** Users who reached this step. */
  count: number;
  /** Users who reached it in the previous period, drawn as a ghost bar. */
  previous?: number;
  /** Why people left between this step and the next. */
  dropoff?: FunnelDropoff;
};

export type FunnelPeriod = { value: string; label: string };

export type FunnelAnswerLabels = {
  endToEnd: string;
  periodLabel: string;
  biggestDrop: string;
  noBreakdown: string;
  subtitle: (firstCount: string, stepCount: number) => string;
  pts: (deltaPct: number) => string;
  leftBefore: (nextStep: string) => string;
};

const defaultLabels: FunnelAnswerLabels = {
  endToEnd: "end to end",
  periodLabel: "Period",
  biggestDrop: "biggest drop",
  noBreakdown: "No breakdown for this step yet.",
  subtitle: (firstCount, stepCount) => `${firstCount} users · ${stepCount} steps`,
  pts: (v) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v)} pts`,
  leftBefore: (next) => `left before ${next}`,
};

export type FunnelAnswerProps = {
  steps: FunnelStep[];
  /**
   * Step whose drop to the next step the agent marks. Omitted, it's the step
   * whose conversion fell most against the previous period (or the lowest
   * conversion without one). `null` marks nothing.
   */
  highlightedId?: string | null;
  /** Controlled open step. `null` closes it. */
  expandedId?: string | null;
  defaultExpandedId?: string | null;
  onExpandedChange?: (id: string | null) => void;
  /** Period toggle above the funnel. */
  periods?: FunnelPeriod[];
  period?: string;
  onPeriodChange?: (period: string) => void;
  /** Agent text above the funnel. */
  summary?: React.ReactNode;
  /** Follow-up chips under the answer, e.g. "Draft an experiment". */
  followUps?: PromptSuggestion[];
  onFollowUp?: (suggestion: PromptSuggestion, prompt: string) => void;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Heading above the funnel, also its accessible name. */
  chartTitle?: string;
  /** Legend text for the ghost bars. */
  previousLabel?: string;
  formatCount?: (count: number) => string;
  /**
   * Bar width scale. `sqrt` keeps late steps readable when the top of the
   * funnel is much larger; `linear` is literal.
   */
  scale?: "sqrt" | "linear";
  /** Bars grow out from the center on mount. Skipped with reduced motion. */
  intro?: boolean;
  /** Override UI strings for localization. */
  labels?: Partial<FunnelAnswerLabels>;
  className?: string;
};

const defaultCount = (n: number) => Math.round(n).toLocaleString("en-US");
const pct = (v: number) => `${Math.round(v * 100)}%`;
const barSpring = { type: "spring", duration: 0.5, bounce: 0 } as const;

/** Inset that leaves a centered bar `share` wide. */
const inset = (share: number) => {
  const side = Math.max(0, Math.min(50, ((1 - share) / 2) * 100));
  return `inset(0% ${side.toFixed(2)}% 0% ${side.toFixed(2)}% round 6px)`;
};

/**
 * The agent's answer to "where do we lose users?": a stepped funnel with the
 * previous period as ghost bars, conversion between steps, the costliest drop
 * marked, and each step opening into why people left.
 */
export function FunnelAnswer({
  steps,
  highlightedId: highlightedProp,
  expandedId: expandedProp,
  defaultExpandedId = null,
  onExpandedChange,
  periods,
  period,
  onPeriodChange,
  summary,
  followUps,
  onFollowUp,
  icon = FunnelSimple,
  title = "Signup funnel",
  subtitle,
  chartTitle = "Users per step",
  previousLabel = "Previous period",
  formatCount = defaultCount,
  scale = "sqrt",
  intro = true,
  labels: labelOverrides,
  className,
}: FunnelAnswerProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId();
  const [innerExpanded, setInnerExpanded] = useState<string | null>(defaultExpandedId);
  const expandedId = expandedProp !== undefined ? expandedProp : innerExpanded;
  const setExpanded = (id: string | null) => {
    if (expandedProp === undefined) setInnerExpanded(id);
    onExpandedChange?.(id);
  };

  const max = Math.max(1, ...steps.flatMap((s) => [s.count, s.previous ?? 0]));
  const widthOf = (n: number) =>
    scale === "sqrt" ? Math.sqrt(Math.max(0, n) / max) : Math.max(0, n) / max;
  const conv = (i: number) =>
    i < steps.length - 1 && steps[i].count > 0
      ? steps[i + 1].count / steps[i].count
      : null;
  const prevConv = (i: number) => {
    const a = steps[i]?.previous;
    const b = steps[i + 1]?.previous;
    return a && b !== undefined ? b / a : null;
  };

  // The costliest drop: biggest fall against last period, else lowest conversion.
  const autoWorst = (() => {
    let best: { id: string; score: number } | null = null;
    steps.slice(0, -1).forEach((s, i) => {
      const c = conv(i);
      if (c === null) return;
      const p = prevConv(i);
      const score = p !== null ? c - p : c;
      if (!best || score < best.score) best = { id: s.id, score };
    });
    return (best as { id: string; score: number } | null)?.id ?? null;
  })();
  const worstId = highlightedProp !== undefined ? highlightedProp : autoWorst;

  const first = steps[0]?.count ?? 0;
  const last = steps[steps.length - 1]?.count ?? 0;
  const overall = first > 0 ? last / first : 0;
  const hasPrevious = steps.some((s) => s.previous !== undefined);
  const grow = intro && !reduce;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-2xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle ?? labels.subtitle(formatCount(first), steps.length)}
          aside={
            <StatusPill tone="neutral" size="sm" className="font-mono tabular-nums">
              <RollingNumber
                value={Math.round(overall * 1000) / 10}
                format={(v) => `${v.toFixed(1)}%`}
              />
              <span className="@max-[22rem]:hidden">{labels.endToEnd}</span>
            </StatusPill>
          }
        />

        <Panel className="p-4 @max-sm:p-3 @lg:p-5">
          {summary && (
            <div className="mb-4 flex items-start gap-2 text-[0.8125rem]">
              <Sparkle
                weight="fill"
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brand"
              />
              <div aria-live="polite" className="relative min-w-0 flex-1">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p
                    key={period ?? "summary"}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={{ opacity: 0, y: -6, transition: exit }}
                    className="text-pretty"
                  >
                    {summary}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex min-w-0 items-center gap-3">
              <h4 className="text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
                {chartTitle}
              </h4>
              {hasPrevious && (
                <span className="flex items-center gap-1.5 font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
                  <span
                    aria-hidden="true"
                    className="h-2 w-3 rounded-[3px] bg-foreground/[0.09]"
                  />
                  {previousLabel}
                </span>
              )}
            </div>
            {periods && periods.length > 1 && (
              <Segmented
                label={labels.periodLabel}
                options={periods}
                value={period}
                onValueChange={onPeriodChange}
                className="h-7 [&_button]:px-2.5 [&_button]:text-xs"
              />
            )}
          </div>

          <ol aria-label={chartTitle} className="flex flex-col">
            {steps.map((s, i) => {
              const open = expandedId === s.id;
              const c = conv(i);
              const p = prevConv(i);
              const worst = worstId === s.id && c !== null;
              const left = c !== null ? s.count - steps[i + 1].count : 0;
              const delta =
                s.previous !== undefined && s.previous > 0
                  ? s.count / s.previous - 1
                  : null;
              const canOpen = c !== null;
              const panelId = `${uid}-drop-${s.id}`;
              const dropoff = s.dropoff;
              return (
                <motion.li
                  key={s.id}
                  initial={grow ? { opacity: 0, y: 6 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.25,
                    ease: EASE_OUT,
                    delay: grow ? i * 0.08 : 0,
                  }}
                >
                  <button
                    type="button"
                    disabled={!canOpen}
                    aria-expanded={canOpen ? open : undefined}
                    aria-controls={canOpen ? panelId : undefined}
                    onClick={() => setExpanded(open ? null : s.id)}
                    className={cn(
                      "group grid w-full grid-cols-[7.75rem_minmax(0,1fr)_1rem] items-center gap-3 rounded-xl px-2 py-1.5 text-start transition-colors duration-150 outline-none @max-sm:grid-cols-[minmax(0,1fr)_1rem] @max-sm:gap-x-2 @max-sm:gap-y-1.5 @max-sm:px-1.5",
                      canOpen &&
                        "hover:bg-foreground/[0.04] focus-visible:bg-foreground/[0.06]",
                      open && "bg-foreground/[0.04]",
                      !canOpen && "cursor-default",
                    )}
                  >
                    <span className="min-w-0 @max-sm:flex @max-sm:items-baseline @max-sm:justify-between @max-sm:gap-2">
                      <span
                        className={cn(
                          "block truncate text-[0.8125rem] transition-colors duration-150",
                          open ? "text-brand" : "text-foreground",
                        )}
                      >
                        {s.label}
                      </span>
                      <span className="flex items-baseline gap-1.5 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                        <RollingNumber
                          value={s.count}
                          format={formatCount}
                          stagger={14}
                        />
                        {delta !== null && (
                          <span
                            dir="ltr"
                            className={cn(
                              "@max-sm:hidden",
                              delta < -0.005
                                ? "text-negative"
                                : delta > 0.005
                                  ? "text-positive"
                                  : "",
                            )}
                          >
                            {delta > 0 ? "+" : delta < 0 ? "−" : "±"}
                            {Math.abs(Math.round(delta * 100))}%
                          </span>
                        )}
                      </span>
                    </span>

                    <span className="relative block h-7 @max-sm:row-start-2">
                      {s.previous !== undefined && (
                        <motion.span
                          aria-hidden="true"
                          initial={grow ? { clipPath: inset(0) } : false}
                          animate={{ clipPath: inset(widthOf(s.previous)) }}
                          transition={{ ...barSpring, delay: grow ? 0.1 + i * 0.08 : 0 }}
                          className="absolute inset-0 bg-foreground/[0.1]"
                        />
                      )}
                      <motion.span
                        aria-hidden="true"
                        initial={grow ? { clipPath: inset(0) } : false}
                        animate={{ clipPath: inset(Math.max(widthOf(s.count), 0.025)) }}
                        transition={{ ...barSpring, delay: grow ? 0.18 + i * 0.08 : 0 }}
                        className={cn(
                          "absolute inset-x-0 inset-y-[3px] transition-colors duration-200",
                          open
                            ? "bg-brand"
                            : "bg-foreground/45 group-hover:bg-foreground/55",
                        )}
                        style={{ transitionTimingFunction: CSS_EASE_OUT }}
                      />
                    </span>

                    <CaretDown
                      weight="bold"
                      aria-hidden="true"
                      className={cn(
                        "size-3 text-muted-foreground transition-[rotate,opacity] duration-200 @max-sm:col-start-2 @max-sm:row-start-1",
                        open && "rotate-180",
                        !canOpen && "opacity-0",
                      )}
                      style={{ transitionTimingFunction: CSS_EASE_OUT }}
                    />
                  </button>

                  {c !== null && (
                    <div className="grid grid-cols-[7.75rem_minmax(0,1fr)_1rem] items-center gap-3 px-2 py-0.5 @max-sm:grid-cols-[minmax(0,1fr)_1rem] @max-sm:gap-2 @max-sm:px-1.5">
                      <span className="@max-sm:hidden" />
                      <span className="flex items-center justify-center gap-2">
                        <StatusPill
                          tone={worst ? "negative" : "neutral"}
                          size="sm"
                          icon={ArrowDown}
                          iconWeight="bold"
                          className="font-mono tabular-nums transition-colors duration-200"
                        >
                          <RollingNumber
                            value={Math.round(c * 100)}
                            format={(v) => `${v}%`}
                          />
                          {worst && (
                            <span className="font-sans @max-[22rem]:hidden">
                              · {labels.biggestDrop}
                            </span>
                          )}
                        </StatusPill>
                        {p !== null && (
                          <span
                            dir="ltr"
                            className={cn(
                              "font-mono text-[0.625rem] tabular-nums @max-sm:hidden",
                              worst ? "text-negative" : "text-muted-foreground",
                            )}
                          >
                            {labels.pts(Math.round((c - p) * 100))}
                          </span>
                        )}
                      </span>
                      <span />
                    </div>
                  )}
                  <AnimatePresence initial={false}>
                    {open && canOpen && (
                      <motion.div
                        key="drop"
                        id={panelId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0, transition: exit }}
                        transition={{ duration: 0.28, ease: EASE_OUT }}
                        className="overflow-hidden"
                      >
                        <Dropoff
                          left={left}
                          next={steps[i + 1].label}
                          dropoff={dropoff}
                          formatCount={formatCount}
                          labels={labels}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </ol>
        </Panel>

        {followUps && followUps.length > 0 && onFollowUp && (
          <PromptSuggestions
            variant="chips"
            data={followUps}
            onSelect={onFollowUp}
            className="px-1.5 pt-2.5 pb-1"
          />
        )}
      </Shell>
    </MotionConfig>
  );
}

function Dropoff({
  left,
  next,
  dropoff,
  formatCount,
  labels,
}: {
  left: number;
  next: string;
  dropoff?: FunnelDropoff;
  formatCount: (n: number) => string;
  labels: FunnelAnswerLabels;
}) {
  const reasons = [...(dropoff?.reasons ?? [])]
    .sort((a, b) => b.share - a.share)
    .slice(0, 3);
  const top = Math.max(0.01, ...reasons.map((r) => r.share));
  const segTop = Math.max(0.01, ...(dropoff?.segments ?? []).map((s) => s.conversion));
  return (
    <Inset className="mx-2 mt-1 mb-1.5 px-3.5 py-3 @max-sm:mx-0">
      <p className="text-xs text-muted-foreground">
        <span className="font-mono text-foreground tabular-nums">
          {formatCount(left)}
        </span>{" "}
        {labels.leftBefore(next)}
      </p>
      {reasons.length > 0 ? (
        <ul className="mt-2.5 flex flex-col gap-2">
          {reasons.map((r, i) => (
            <li
              key={r.id}
              className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-3 gap-y-1"
            >
              <span className="truncate text-[0.8125rem]">{r.label}</span>
              <span className="text-end font-mono text-xs text-muted-foreground tabular-nums">
                {pct(r.share)}
              </span>
              <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-foreground/[0.06]">
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: r.share / top }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.08 + i * 0.06 }}
                  className={cn(
                    "block h-full origin-left rounded-full rtl:origin-right",
                    i === 0 ? "bg-brand" : "bg-foreground/35",
                  )}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">{labels.noBreakdown}</p>
      )}

      {dropoff?.segments && dropoff.segments.length > 0 && (
        <div className="mt-3.5 flex flex-wrap gap-x-5 gap-y-2">
          {dropoff.segments.map((s) => (
            <div key={s.id} className="flex min-w-[8rem] flex-1 items-center gap-2">
              <span className="w-14 shrink-0 truncate text-xs text-muted-foreground">
                {s.label}
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/[0.06]">
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: s.conversion / segTop }}
                  transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.2 }}
                  className="block h-full origin-left rounded-full bg-foreground/55 rtl:origin-right"
                />
              </span>
              <span className="w-8 shrink-0 text-end font-mono text-xs tabular-nums">
                {pct(s.conversion)}
              </span>
            </div>
          ))}
        </div>
      )}

      {dropoff?.note && (
        <p className="mt-3 flex gap-1.5 text-xs leading-relaxed text-pretty text-muted-foreground">
          <Sparkle
            weight="fill"
            aria-hidden="true"
            className="mt-0.5 size-3 shrink-0 text-brand"
          />
          <span>{dropoff.note}</span>
        </p>
      )}
    </Inset>
  );
}
