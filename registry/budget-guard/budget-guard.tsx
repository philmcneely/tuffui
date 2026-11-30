// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import { DotsSixVertical, ShieldCheck, Warning, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type SpendCategory = {
  id: string;
  label: string;
  /** Spend so far this month, in the same currency as `daily`. */
  value: number;
  /** Any CSS color. Defaults to the accent, a lighter accent, then grays. */
  color?: string;
};

export type BudgetRule = {
  value: string;
  /** Short, for the segmented control: "Pause agents". */
  label: string;
  /** One line under the control saying what happens at the cap. */
  description?: React.ReactNode;
};

export type BudgetGuardLabels = {
  subtitle: (monthName: string, year: number, nextMonth: string) => string;
  overCap: (amount: React.ReactNode) => React.ReactNode;
  toSpare: (amount: React.ReactNode) => React.ReactNode;
  spent: string;
  percentOfCap: (percent: number) => string;
  forecast: string;
  pacePerDay: (formattedPace: string) => React.ReactNode;
  cap: string;
  hitStat: (passed: boolean, monthName: string, day: number) => string;
  notReached: string;
  today: string;
  capHitChip: (
    passed: boolean,
    monthName: string,
    day: React.ReactNode,
  ) => React.ReactNode;
  capHitText: (passed: boolean, monthName: string, day: number) => string;
  sliderAria: string;
  notReachedMonth: string;
  summary: (args: {
    spent: string;
    cap: string;
    monthName: string;
    today: number;
    pace: string;
    forecast: string;
    hitText: string | null;
    headroom: string;
  }) => string;
  spendByTypeAria: (items: string) => string;
  whenCapHit: string;
  formatMonth: (date: Date) => string;
};

export type BudgetGuardProps = {
  /** Spend per day so far this month; index 0 is the 1st. Its length is today. */
  daily: number[];
  /** Any day in the month being tracked, `"2026-11-01"` or a `Date`. */
  month: string | Date;
  /** Spend a day from today on. Defaults to the average of the last 7 days. */
  pace?: number;
  cap?: number;
  defaultCap?: number;
  /** Called while the cap line is dragged or moved with the keyboard. */
  onCapChange?: (cap: number) => void;
  /** Top of the chart and the highest cap. Defaults to well above the forecast. */
  maxCap?: number;
  /** The cap snaps to this step. */
  capStep?: number;
  /** Spend by type, as a thin stacked bar under the chart. */
  breakdown?: SpendCategory[];
  rules?: BudgetRule[];
  rule?: string;
  defaultRule?: string;
  onRuleChange?: (rule: string) => void;
  /** The primary button. */
  onSave?: (cap: number, rule: string) => void;
  saving?: boolean;
  saveLabel?: string;
  /** Override UI strings for localization. */
  labels?: Partial<BudgetGuardLabels>;
  title?: string;
  subtitle?: string;
  icon?: Icon;
  /** Plays the spend line in on mount. Skipped with reduced motion. */
  intro?: boolean;
  formatMoney?: (value: number) => string;
  formatAxis?: (value: number) => string;
  className?: string;
};

const PAD = { top: 18, right: 12, bottom: 24, left: 40 };
const PALETTE = [
  "var(--brand)",
  "color-mix(in oklab, var(--brand) 50%, transparent)",
  "color-mix(in oklab, var(--foreground) 32%, transparent)",
  "color-mix(in oklab, var(--foreground) 16%, transparent)",
];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

const defaultMoney = (v: number) => money.format(v);
const defaultAxis = (v: number) => (v === 0 ? "$0" : compact.format(v));

const defaultLabels: BudgetGuardLabels = {
  subtitle: (monthName, year, nextMonth) =>
    `${monthName} ${year} · resets ${nextMonth} 1`,
  overCap: (amount) => <>{amount} over cap</>,
  toSpare: (amount) => <>{amount} to spare</>,
  spent: "Spent",
  percentOfCap: (p) => `${p}% of cap`,
  forecast: "Forecast",
  pacePerDay: (p) => (
    <>
      <span className="@max-sm:hidden">at </span>
      <span dir="ltr">{p}</span>/day
    </>
  ),
  cap: "Cap",
  hitStat: (passed, monthName, day) => `${passed ? "hit" : "hits"} ${monthName} ${day}`,
  notReached: "not reached",
  today: "Today",
  capHitChip: (passed, monthName, day) => (
    <>
      {passed ? "Cap hit" : "Cap hit on"} {monthName} {day}
    </>
  ),
  capHitText: (passed, monthName, day) =>
    `${passed ? "Cap hit" : "Cap hit on"} ${monthName} ${day}`,
  sliderAria: "Monthly spend cap",
  notReachedMonth: "not reached this month",
  summary: ({ spent, cap, monthName, today, pace, forecast, hitText, headroom }) =>
    `${spent} spent of a ${cap} cap by ${monthName} ${today}. At ${pace} a day the month ends near ${forecast}${
      hitText ? `; ${hitText}.` : `, ${headroom} under the cap.`
    }`,
  spendByTypeAria: (items) => `Spend by type: ${items}`,
  whenCapHit: "When the cap is hit",
  formatMonth: (d) => monthShort.format(d),
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const n2 = (v: number) => Math.round(v * 100) / 100;

function monthStart(d: string | Date) {
  if (typeof d === "string") {
    const m = /^(\d{4})-(\d{2})/.exec(d);
    if (m) return { y: +m[1], m: +m[2] - 1 };
    d = new Date(d);
  }
  return { y: d.getFullYear(), m: d.getMonth() };
}

/** A round number above `v`: 1, 2, 2.5 or 5 times a power of ten. */
function niceCeil(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const k of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * p >= v) return k * p;
  return 10 * p;
}

/** Round steps from 0 to `top`: three to five of them. */
function ticks(top: number) {
  const p = 10 ** Math.floor(Math.log10(top / 4));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => top / s <= 5) ?? top / 4;
  const out: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) out.push(v);
  return out;
}

/**
 * A monthly spend cap you set by dragging it on the chart. Spend so far is a
 * line, the forecast at the current pace continues it dashed, and where the
 * forecast crosses the cap the date is marked. A rule decides what happens then.
 */
export function BudgetGuard({
  daily,
  month,
  pace: paceProp,
  cap: capProp,
  defaultCap,
  onCapChange,
  maxCap,
  capStep = 50,
  breakdown = [],
  rules = [],
  rule: ruleProp,
  defaultRule,
  onRuleChange,
  onSave,
  saving = false,
  saveLabel = "Save cap",
  labels: labelOverrides,
  title = "Budget guard",
  subtitle,
  icon = ShieldCheck,
  intro = true,
  formatMoney = defaultMoney,
  formatAxis = defaultAxis,
  className,
}: BudgetGuardProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const boxRef = useRef<HTMLDivElement>(null);

  // Drawn in CSS pixels, so text and strokes keep their size at any width.
  const [width, setWidth] = useState(520);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setWidth(Math.round(entry.contentRect.width)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const height = Math.round(clamp(width * 0.44, 188, 244));

  // Calendar.
  const { y: year, m: mon } = monthStart(month);
  const days = new Date(Date.UTC(year, mon + 1, 0)).getUTCDate();
  const monthName = labels.formatMonth(new Date(Date.UTC(year, mon, 1)));
  const nextMonth = labels.formatMonth(new Date(Date.UTC(year, mon + 1, 1)));
  const today = clamp(daily.length, 0, days);

  // Spend.
  const cum: number[] = [0];
  for (let d = 0; d < today; d++) cum.push(cum[d] + Math.max(0, daily[d] ?? 0));
  const spent = cum[today];
  const recent = daily.slice(Math.max(0, today - 7), today);
  const pace =
    paceProp ?? (recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0);
  const forecast = spent + pace * (days - today);

  const top = maxCap ?? niceCeil(Math.max(forecast, defaultCap ?? 0) * 1.3);
  const snap = (v: number) => clamp(Math.round(v / capStep) * capStep, capStep, top);
  const [innerCap, setInnerCap] = useState(() => snap(defaultCap ?? forecast));
  const cap = capProp ?? innerCap;
  const setCap = (v: number) => {
    const next = snap(v);
    if (next === cap) return;
    if (capProp === undefined) setInnerCap(next);
    onCapChange?.(next);
  };

  const [innerRule, setInnerRule] = useState(defaultRule ?? rules[0]?.value ?? "");
  const rule = ruleProp ?? innerRule;
  const setRule = (v: string) => {
    if (ruleProp === undefined) setInnerRule(v);
    onRuleChange?.(v);
  };
  const activeRule = rules.find((r) => r.value === rule);

  // Where spend meets the cap: already in the past, ahead on the forecast, or never.
  let hitAt: number | null = null;
  if (spent >= cap) {
    for (let d = 1; d <= today; d++)
      if (cum[d] >= cap) {
        hitAt = d - 1 + (cap - cum[d - 1]) / Math.max(cum[d] - cum[d - 1], 1e-9);
        break;
      }
  } else if (forecast > cap && pace > 0) {
    hitAt = today + (cap - spent) / pace;
  }
  const hitDay = hitAt === null ? null : clamp(Math.ceil(hitAt), 1, days);
  const passed = hitAt !== null && hitAt <= today;
  const over = hitAt !== null;
  const headroom = cap - forecast;

  // Scales.
  const plotL = PAD.left;
  const plotR = width - PAD.right;
  const plotT = PAD.top;
  const plotB = height - PAD.bottom;
  const sx = (d: number) => plotL + (d / days) * (plotR - plotL);
  const sy = (v: number) => plotB - (clamp(v, 0, top) / top) * (plotB - plotT);
  const invY = (py: number) => ((plotB - py) / (plotB - plotT)) * top;

  const linePts = cum.map((v, d) => `${n2(sx(d))},${n2(sy(v))}`);
  const line = `M ${linePts.join(" L ")}`;
  const area = `${line} L ${n2(sx(today))},${plotB} L ${plotL},${plotB} Z`;
  const fx0 = sx(today);
  const fy0 = sy(spent);
  const fx1 = sx(days);
  const fy1 = sy(forecast);
  const capY = n2(sy(cap));
  const hx = hitAt === null ? 0 : n2(sx(hitAt));

  const yTicks = ticks(top);
  const xTicks = plotR - plotL < 380 ? [1, 15, days] : [1, 8, 15, 22, days];

  // Dragging the cap line.
  const [dragging, setDragging] = useState(false);
  const fromPointer = (e: React.PointerEvent) => {
    const r = boxRef.current!.getBoundingClientRect();
    return invY(e.clientY - r.top);
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    boxRef.current?.setPointerCapture(e.pointerId);
    setDragging(true);
    setCap(fromPointer(e));
    boxRef.current?.querySelector<HTMLElement>("[role=slider]")?.focus({
      preventScroll: true,
    });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragging) setCap(fromPointer(e));
  };
  const endDrag = (e: React.PointerEvent) => {
    if (!dragging) return;
    boxRef.current?.releasePointerCapture(e.pointerId);
    setDragging(false);
  };
  const onHandleKey = (e: React.KeyboardEvent) => {
    const big = capStep * 5;
    const moves: Record<string, number> = {
      ArrowUp: cap + (e.shiftKey ? big : capStep),
      ArrowRight: cap + (e.shiftKey ? big : capStep),
      ArrowDown: cap - (e.shiftKey ? big : capStep),
      ArrowLeft: cap - (e.shiftKey ? big : capStep),
      PageUp: cap + big,
      PageDown: cap - big,
      Home: capStep,
      End: top,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setCap(moves[e.key]);
  };

  const hitLabel = labels.capHitChip(
    passed,
    monthName,
    <RollingNumber value={hitDay ?? 1} stagger={30} />,
  );
  const hitText = hitDay ? labels.capHitText(passed, monthName, hitDay) : "";

  // Keep the crossing chip inside the plot: right of the point, flipped left near the edge.
  const chipLeft = hx < plotL + (plotR - plotL) * 0.62;
  const drawIn = intro && !reduce;

  const total = breakdown.reduce((a, c) => a + c.value, 0);
  const summary = labels.summary({
    spent: formatMoney(spent),
    cap: formatMoney(cap),
    monthName,
    today,
    pace: formatMoney(pace),
    forecast: formatMoney(forecast),
    hitText: hitDay ? hitText : null,
    headroom: formatMoney(headroom),
  });

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-2xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle ?? labels.subtitle(monthName, year, nextMonth)}
          aside={
            <StatusPill
              tone={over ? "warning" : "positive"}
              size="sm"
              icon={over ? Warning : undefined}
              className="font-mono tabular-nums"
            >
              {over
                ? labels.overCap(
                    <span dir="ltr">
                      <RollingNumber
                        value={Math.max(0, -headroom)}
                        format={formatMoney}
                      />
                    </span>,
                  )
                : labels.toSpare(
                    <span dir="ltr">
                      <RollingNumber value={headroom} format={formatMoney} />
                    </span>,
                  )}
            </StatusPill>
          }
        />

        <Panel className="p-4 @max-sm:p-3 @lg:p-5">
          <dl className="mb-4 grid grid-cols-3 gap-3">
            <Stat label={labels.spent} value={spent} format={formatMoney}>
              {labels.percentOfCap(Math.round((spent / Math.max(cap, 1)) * 100))}
            </Stat>
            <Stat
              label={labels.forecast}
              value={Math.round(forecast)}
              format={formatMoney}
              tone={over && !passed ? "warning" : undefined}
            >
              {labels.pacePerDay(formatMoney(Math.round(pace)))}
            </Stat>
            <Stat label={labels.cap} value={cap} format={formatMoney}>
              {hitDay ? (
                <span className="text-warning">
                  {labels.hitStat(passed, monthName, hitDay)}
                </span>
              ) : (
                labels.notReached
              )}
            </Stat>
          </dl>

          <div
            ref={boxRef}
            dir="ltr"
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={cn("relative w-full select-none", dragging && "cursor-ns-resize")}
            style={{ height }}
          >
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              aria-hidden="true"
              className="absolute inset-0 block overflow-visible"
            >
              <defs>
                <linearGradient id={`${uid}-area`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
                </linearGradient>
                <pattern
                  id={`${uid}-hatch`}
                  width={6}
                  height={6}
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line
                    x1={0}
                    y1={0}
                    x2={0}
                    y2={6}
                    strokeWidth={1.25}
                    className="stroke-warning/25"
                  />
                </pattern>
                <clipPath id={`${uid}-above`}>
                  <rect x={0} y={0} width={width} height={Math.max(0, capY)} />
                </clipPath>
                <clipPath id={`${uid}-below`}>
                  <rect
                    x={0}
                    y={capY}
                    width={width}
                    height={Math.max(0, height - capY)}
                  />
                </clipPath>
              </defs>

              {/* Gridlines and axes. */}
              {yTicks.map((t) => (
                <g key={t}>
                  <line
                    x1={plotL}
                    x2={plotR}
                    y1={n2(sy(t))}
                    y2={n2(sy(t))}
                    strokeWidth={1}
                    className={
                      t === 0 ? "stroke-foreground/[0.14]" : "stroke-foreground/[0.06]"
                    }
                  />
                  <text
                    x={plotL - 8}
                    y={n2(sy(t))}
                    textAnchor="end"
                    dominantBaseline="central"
                    className="fill-muted-foreground font-mono text-[10px] tabular-nums"
                  >
                    {formatAxis(t)}
                  </text>
                </g>
              ))}
              {xTicks.map((d, i) => (
                <text
                  key={d}
                  x={n2(sx(d - (i === 0 ? 1 : 0.5)))}
                  y={plotB + 16}
                  textAnchor={
                    i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"
                  }
                  className="fill-muted-foreground font-mono text-[10px] uppercase tabular-nums"
                >
                  {monthName} {d}
                </text>
              ))}

              {/* Over the cap: a hatched band from the cap line up. */}
              <rect
                x={plotL}
                y={plotT - 6}
                width={plotR - plotL}
                height={Math.max(0, capY - plotT + 6)}
                fill={`url(#${uid}-hatch)`}
                opacity={over ? 1 : 0.45}
                className="transition-opacity duration-200"
              />

              {/* Today. */}
              <line
                x1={n2(fx0)}
                x2={n2(fx0)}
                y1={plotT - 6}
                y2={plotB}
                strokeWidth={1}
                strokeDasharray="2 3"
                className="stroke-foreground/25"
              />
              <text
                x={n2(fx0) - 5}
                y={plotT - 2}
                textAnchor="end"
                className="fill-muted-foreground text-[10px]"
              >
                {labels.today}
              </text>

              {/* Spend so far. */}
              <motion.path
                d={area}
                fill={`url(#${uid}-area)`}
                initial={drawIn ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: drawIn ? 0.45 : 0, ease: EASE_OUT }}
              />
              <motion.path
                d={line}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="stroke-brand"
                initial={drawIn ? { pathLength: 0 } : false}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, ease: EASE_OUT }}
              />

              {/* Forecast at the current pace: muted under the cap, warning above it. */}
              <motion.g
                initial={drawIn ? { opacity: 0 } : false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: drawIn ? 0.65 : 0, ease: EASE_OUT }}
              >
                {[
                  { clip: "below", cls: "stroke-foreground/50" },
                  { clip: "above", cls: "stroke-warning" },
                ].map(({ clip, cls }) => (
                  <line
                    key={clip}
                    x1={n2(fx0)}
                    y1={n2(fy0)}
                    x2={n2(fx1)}
                    y2={n2(fy1)}
                    clipPath={`url(#${uid}-${clip})`}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    className={cls}
                  />
                ))}
                <circle
                  cx={n2(fx1)}
                  cy={n2(fy1)}
                  r={3}
                  className={over ? "fill-warning" : "fill-foreground/60"}
                />
              </motion.g>

              {/* Cap line. */}
              <line
                x1={plotL}
                x2={plotR}
                y1={capY}
                y2={capY}
                strokeWidth={dragging ? 2 : 1.5}
                className={cn(
                  "transition-[stroke] duration-150",
                  over ? "stroke-warning" : "stroke-foreground/70",
                )}
              />

              {/* Where the forecast meets the cap. */}
              {hitAt !== null && (
                <g>
                  <line
                    x1={hx}
                    x2={hx}
                    y1={capY}
                    y2={plotB}
                    strokeWidth={1.25}
                    strokeDasharray="0 3.5"
                    strokeLinecap="round"
                    className="stroke-warning"
                  />
                  <circle cx={hx} cy={capY} r={4.5} className="fill-warning" />
                  <circle cx={hx} cy={capY} r={1.75} className="fill-surface-inset" />
                </g>
              )}

              <circle cx={n2(fx0)} cy={n2(fy0)} r={3.5} className="fill-brand" />

              {/* Hit area for grabbing the cap line anywhere along it. */}
              <rect
                x={plotL}
                y={capY - 9}
                width={plotR - plotL}
                height={18}
                fill="transparent"
                onPointerDown={onPointerDown}
                className="cursor-ns-resize"
                style={{ pointerEvents: "all" }}
              />
            </svg>

            {/* Crossing date. */}
            <AnimatePresence>
              {hitAt !== null && (
                <motion.div
                  key="hit"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1, transition: enter }}
                  exit={{ opacity: 0, scale: 0.98, transition: exit }}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 flex h-6 items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--warning)_16%,var(--surface-inset))] px-2.5 text-[0.6875rem] font-medium whitespace-nowrap text-warning"
                  style={{
                    left: hx,
                    top: capY + 10,
                    translate: chipLeft ? "8px 0" : "calc(-100% - 8px) 0",
                    transformOrigin: chipLeft ? "0 0" : "100% 0",
                  }}
                >
                  {hitLabel}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Cap handle: drag it, or focus it and use the arrow keys. */}
            <div
              role="slider"
              tabIndex={0}
              aria-label={labels.sliderAria}
              aria-orientation="vertical"
              aria-valuemin={capStep}
              aria-valuemax={top}
              aria-valuenow={cap}
              aria-valuetext={`${formatMoney(cap)}${hitDay ? `, ${hitText}` : `, ${labels.notReachedMonth}`}`}
              aria-describedby={`${uid}-summary`}
              onPointerDown={onPointerDown}
              onKeyDown={onHandleKey}
              className={cn(
                "absolute z-20 flex h-6 -translate-y-1/2 cursor-ns-resize touch-none items-center gap-0.5 rounded-full ps-1 pe-2.5 text-[0.6875rem] font-medium whitespace-nowrap transition-[background-color,color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:scale-105",
                over ? "bg-warning text-black" : "bg-foreground text-background",
                dragging && "scale-105",
              )}
              style={{ top: capY, left: plotL + 8 }}
            >
              <DotsSixVertical
                weight="bold"
                aria-hidden="true"
                className="size-3.5 opacity-60"
              />
              {labels.cap}
              <RollingNumber value={cap} format={formatAxis} className="ms-1 font-mono" />
            </div>
          </div>

          <p id={`${uid}-summary`} className="sr-only">
            {summary}
          </p>

          {breakdown.length > 0 && total > 0 && (
            <div className="mt-5">
              <div
                role="img"
                aria-label={labels.spendByTypeAria(
                  breakdown.map((c) => `${c.label} ${formatMoney(c.value)}`).join(", "),
                )}
                className="flex h-1.5 gap-0.5 overflow-hidden rounded-full"
              >
                {breakdown.map((c, i) => (
                  <motion.span
                    key={c.id}
                    className="h-full rounded-full"
                    initial={false}
                    animate={{ flexGrow: c.value }}
                    transition={{ duration: 0.4, ease: EASE_OUT }}
                    style={{
                      flexBasis: 0,
                      background: c.color ?? PALETTE[i % PALETTE.length],
                    }}
                  />
                ))}
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                {breakdown.map((c, i) => (
                  <li key={c.id} className="flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ background: c.color ?? PALETTE[i % PALETTE.length] }}
                    />
                    <span className="text-muted-foreground">{c.label}</span>
                    <span dir="ltr" className="font-mono text-foreground tabular-nums">
                      {formatMoney(c.value)}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-muted-foreground tabular-nums"
                    >
                      {Math.round((c.value / total) * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>

        <div className="px-2 pt-3 pb-1">
          {rules.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 ps-1">
              <p className="text-[0.8125rem] font-medium">{labels.whenCapHit}</p>
              <Segmented
                label={labels.whenCapHit}
                options={rules.map((r) => ({ value: r.value, label: r.label }))}
                value={rule}
                onValueChange={setRule}
                className="@max-sm:w-full @max-sm:[&>button]:flex-1 @max-sm:[&>button]:px-1.5 @max-sm:[&>button]:text-xs @max-sm:[&>button]:whitespace-nowrap"
              />
            </div>
          )}
          <div className="mt-2.5 flex items-center gap-3 ps-1 @max-sm:flex-col @max-sm:items-stretch">
            <div
              aria-live="polite"
              className="relative flex min-h-10 min-w-0 flex-1 items-center"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {activeRule?.description && (
                  <motion.p
                    key={activeRule.value}
                    initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={{ opacity: 0, y: reduce ? 0 : -6, transition: exit }}
                    className="text-xs leading-5 text-pretty text-muted-foreground"
                  >
                    {activeRule.description}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            {onSave && (
              <Button
                variant="primary"
                loading={saving}
                onClick={() => onSave(cap, rule)}
                className="shrink-0 @max-sm:self-end"
              >
                {saveLabel}
              </Button>
            )}
          </div>
        </div>
      </Shell>
    </MotionConfig>
  );
}

function Stat({
  label,
  value,
  format,
  tone,
  children,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  tone?: "brand" | "warning";
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 truncate font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1">
        <span
          className={cn(
            "block text-lg leading-6 font-medium tracking-tight tabular-nums @max-sm:text-base",
            tone === "warning" && "text-warning",
          )}
        >
          <span dir="ltr">
            <RollingNumber value={value} format={format} />
          </span>
        </span>
        <span className="block truncate text-xs text-muted-foreground tabular-nums">
          {children}
        </span>
      </dd>
    </div>
  );
}
