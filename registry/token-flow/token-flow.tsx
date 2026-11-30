// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import { CheckCircle, FlowArrow, Sparkle, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { CSS_EASE_OUT, EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type TokenFlowNode = {
  id: string;
  /** "Tool results", "Planning", "Cached"… */
  label: string;
  /** 0 for inputs, 1 for stages, 2 for outcomes. Any number of columns works. */
  column: number;
  /**
   * Price in $ per 1M tokens, set on the last column (output, cached, wasted).
   * Costs flow back from there, so every link has a dollar value.
   */
  rate?: number;
  /** `waste` tints the node, e.g. discarded context. */
  tone?: "neutral" | "waste";
};

export type TokenFlowLink = {
  source: string;
  target: string;
  tokens: number;
};

export type TokenFlowUnit = "tokens" | "cost";

export type TokenFlowSuggestion = {
  /** Node the hint is about; it's drawn in the accent and its path lit. */
  nodeId: string;
  /** One line, e.g. "Tool results are 61% — truncate search output". */
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** Estimated effect, e.g. "−264k tokens a run". */
  saving?: React.ReactNode;
  /** Shows the applied state in place of the actions. */
  applied?: boolean;
  /** Text for the applied state. */
  appliedText?: React.ReactNode;
};

export type TokenFlowLabels = {
  unitLabel: string;
  tokensTab: string;
  costTab: string;
  suggestionApplied: string;
  dismiss: string;
  applySuggestion: string;
  thisRun: string;
  cached: string;
  ofTokens: string;
  subtitle: (tokens: string, cost: string) => string;
  ofRun: (pct: string) => string;
};

const defaultLabels: TokenFlowLabels = {
  unitLabel: "Measure flows in",
  tokensTab: "Tokens",
  costTab: "$",
  suggestionApplied: "Suggestion applied",
  dismiss: "Dismiss",
  applySuggestion: "Apply suggestion",
  thisRun: "This run",
  cached: "Cached",
  ofTokens: "of tokens",
  subtitle: (tokens, cost) => `${tokens} tokens · ${cost}`,
  ofRun: (p) => `${p} of run`,
};

export type TokenFlowProps = {
  nodes: TokenFlowNode[];
  links: TokenFlowLink[];
  /** Column headings, left to right. */
  columns?: string[];
  unit?: TokenFlowUnit;
  defaultUnit?: TokenFlowUnit;
  onUnitChange?: (unit: TokenFlowUnit) => void;
  /** The agent's hint about the costliest node. */
  suggestion?: TokenFlowSuggestion | null;
  onApply?: (suggestion: TokenFlowSuggestion) => void;
  onDismiss?: (suggestion: TokenFlowSuggestion) => void;
  /** Spinner on Apply while the agent reruns. */
  applying?: boolean;
  /** Lights the suggestion's path until someone points at another flow. */
  pointed?: boolean;
  /** Agent text above the chart. */
  summary?: React.ReactNode;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Shows the footer stats. */
  stats?: boolean;
  formatTokens?: (tokens: number) => string;
  formatCost?: (dollars: number) => string;
  /** Flows sweep in left to right on mount. Skipped with reduced motion. */
  intro?: boolean;
  /** Override UI strings for localization. */
  labels?: Partial<TokenFlowLabels>;
  className?: string;
};

const NODE_W = 6;
const HEAD = 22;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const n2 = (v: number) => Math.round(v * 100) / 100;

const defaultTokens = (n: number) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 2)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}k`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(Math.round(n));
};
const defaultCost = (n: number) =>
  n > 0 && n < 0.01 ? "<$0.01" : `$${n.toFixed(n >= 100 ? 0 : 2)}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;

const flowSpring = { type: "spring", duration: 0.55, bounce: 0 } as const;

type Laid = {
  node: TokenFlowNode;
  x: number;
  y: number;
  h: number;
  value: number;
};
type LaidLink = {
  key: string;
  link: TokenFlowLink;
  value: number;
  sy: number;
  ty: number;
  w: number;
  x0: number;
  x1: number;
};

const linkKey = (l: TokenFlowLink) => `${l.source}→${l.target}`;

function ribbon(l: LaidLink) {
  const xm = (l.x0 + l.x1) / 2;
  // A hairline of air between stacked flows, so neighbours read apart.
  const g = l.w > 2.5 ? 0.6 : 0;
  const [x0, x1, a0, b0, a1, b1] = [
    l.x0,
    l.x1,
    l.sy + g,
    l.sy + l.w - g,
    l.ty + g,
    l.ty + l.w - g,
  ].map(n2);
  return `M ${x0} ${a0} C ${n2(xm)} ${a0} ${n2(xm)} ${a1} ${x1} ${a1} L ${x1} ${b1} C ${n2(xm)} ${b1} ${n2(xm)} ${b0} ${x0} ${b0} Z`;
}

/**
 * The agent's answer to "why did this run cost so much?": a sankey from inputs
 * through stages to outcomes, flow width in tokens or dollars, with the
 * costliest node picked out and a fix to apply.
 */
export function TokenFlow({
  nodes,
  links,
  columns = ["Inputs", "Stages", "Outcomes"],
  unit: unitProp,
  defaultUnit = "tokens",
  onUnitChange,
  suggestion,
  onApply,
  onDismiss,
  applying = false,
  pointed = true,
  summary,
  icon = FlowArrow,
  title = "Token flow",
  subtitle,
  stats = true,
  formatTokens = defaultTokens,
  formatCost = defaultCost,
  intro = true,
  labels: labelOverrides,
  className,
}: TokenFlowProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `tf-clip-${uid}`;
  const summaryId = `tf-summary-${uid}`;
  const boxRef = useRef<HTMLDivElement>(null);

  const [width, setWidth] = useState(560);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = width < 420;
  const height = Math.round(clamp(width * 0.46, 236, 284));

  const [innerUnit, setInnerUnit] = useState<TokenFlowUnit>(defaultUnit);
  const unit = unitProp ?? innerUnit;
  const setUnit = (u: TokenFlowUnit) => {
    if (!unitProp) setInnerUnit(u);
    onUnitChange?.(u);
  };
  const fmt = unit === "cost" ? formatCost : formatTokens;

  const [hover, setHover] = useState<{ kind: "node" | "link"; key: string } | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  // ---- Values: cost flows back from the rated last column.
  const colCount = Math.max(1, ...nodes.map((n) => n.column + 1));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const outOf = (id: string) => links.filter((l) => l.source === id);
  const into = (id: string) => links.filter((l) => l.target === id);
  const rateOf = new Map<string, number>();
  for (let c = colCount - 1; c >= 0; c--) {
    for (const n of nodes.filter((m) => m.column === c)) {
      const outs = outOf(n.id);
      const t = outs.reduce((a, l) => a + l.tokens, 0);
      rateOf.set(
        n.id,
        outs.length && t
          ? outs.reduce((a, l) => a + l.tokens * (rateOf.get(l.target) ?? 0), 0) / t
          : (n.rate ?? 0),
      );
    }
  }
  const valueIn = (u: TokenFlowUnit, l: TokenFlowLink) =>
    u === "cost" ? (l.tokens * (rateOf.get(l.target) ?? 0)) / 1_000_000 : l.tokens;
  const linkValue = (l: TokenFlowLink) => valueIn(unit, l);
  const nodeValue = (id: string) =>
    Math.max(
      into(id).reduce((a, l) => a + linkValue(l), 0),
      outOf(id).reduce((a, l) => a + linkValue(l), 0),
    );
  const firstIds = new Set(nodes.filter((n) => n.column === 0).map((n) => n.id));
  const totalIn = (u: TokenFlowUnit) =>
    links.filter((l) => firstIds.has(l.source)).reduce((a, l) => a + valueIn(u, l), 0);
  const total = totalIn(unit);

  // The scale holds the largest total seen per unit, so savings show as thinner flows.
  const [peak, setPeak] = useState<Record<TokenFlowUnit, number>>(() => ({
    tokens: totalIn("tokens"),
    cost: totalIn("cost"),
  }));
  if (total > peak[unit]) setPeak({ ...peak, [unit]: total });
  const scaleTotal = Math.max(total, peak[unit]);

  // ---- Layout.
  const plotTop = HEAD;
  const plotH = height - HEAD;
  const gap = narrow ? 9 : 12;
  const colX = (c: number) =>
    colCount === 1 ? 0 : n2((c / (colCount - 1)) * (width - NODE_W));
  const cols = Array.from({ length: colCount }, (_, c) =>
    nodes.filter((n) => n.column === c),
  );
  const maxCount = Math.max(1, ...cols.map((c) => c.length));
  const k = scaleTotal > 0 ? (plotH - (maxCount - 1) * gap) / scaleTotal : 0;
  const laid = new Map<string, Laid>();
  cols.forEach((col, c) => {
    const hs = col.map((n) => Math.max(nodeValue(n.id) * k, 2));
    const used = hs.reduce((a, h) => a + h, 0) + (col.length - 1) * gap;
    let y = plotTop + (plotH - used) / 2;
    col.forEach((n, i) => {
      laid.set(n.id, { node: n, x: colX(c), y, h: hs[i], value: nodeValue(n.id) });
      y += hs[i] + gap;
    });
  });
  const order = (id: string) => {
    const l = laid.get(id);
    return l ? l.y : 0;
  };
  const sOff = new Map<string, number>();
  const tOff = new Map<string, number>();
  const laidLinks: LaidLink[] = [...links]
    .filter((l) => laid.has(l.source) && laid.has(l.target))
    .sort(
      (a, b) => order(a.source) - order(b.source) || order(a.target) - order(b.target),
    )
    .map((l) => {
      const s = laid.get(l.source)!;
      const t = laid.get(l.target)!;
      const w = linkValue(l) * k;
      const so = sOff.get(l.source) ?? 0;
      sOff.set(l.source, so + w);
      return {
        key: linkKey(l),
        link: l,
        value: linkValue(l),
        sy: s.y + so,
        ty: 0,
        w,
        x0: s.x + NODE_W,
        x1: t.x,
      };
    });
  [...laidLinks]
    .sort(
      (a, b) =>
        order(a.link.target) - order(b.link.target) ||
        order(a.link.source) - order(b.link.source),
    )
    .forEach((l) => {
      const to = tOff.get(l.link.target) ?? 0;
      tOff.set(l.link.target, to + l.w);
      l.ty = laid.get(l.link.target)!.y + to;
    });

  // ---- Highlight: a link lights what feeds its source and where its target goes.
  const culprit = suggestion && laid.has(suggestion.nodeId) ? suggestion.nodeId : null;
  const lit = new Set<string>();
  const litNodes = new Set<string>();
  const nodePath = (id: string) => {
    for (const l of [...into(id), ...outOf(id)]) lit.add(linkKey(l));
  };
  const focus =
    hover ??
    (focusId ? { kind: "node" as const, key: focusId } : null) ??
    (culprit && pointed && !suggestion?.applied
      ? { kind: "node" as const, key: culprit }
      : null);
  if (focus?.kind === "node") nodePath(focus.key);
  if (focus?.kind === "link") {
    const l = links.find((m) => linkKey(m) === focus.key);
    if (l) {
      lit.add(focus.key);
      for (const m of [...into(l.source), ...outOf(l.target)]) lit.add(linkKey(m));
    }
  }
  for (const l of links) {
    if (lit.has(linkKey(l))) {
      litNodes.add(l.source);
      litNodes.add(l.target);
    }
  }
  const accent =
    !!culprit &&
    !!focus &&
    (focus.key === culprit ||
      (focus.kind === "link" && focus.key.split("→").includes(culprit)));
  const anyLit = lit.size > 0;

  const share = (v: number) => (total > 0 ? v / total : 0);
  const culpritShare = culprit ? share(nodeValue(culprit)) : 0;

  // Tooltip anchor.
  let tip: { x: number; y: number; title: string; value: number } | null = null;
  if (hover?.kind === "link") {
    const l = laidLinks.find((m) => m.key === hover.key);
    if (l) {
      tip = {
        x: (l.x0 + l.x1) / 2,
        y: (l.sy + l.ty) / 2 + l.w / 2,
        title: `${byId.get(l.link.source)?.label} → ${byId.get(l.link.target)?.label}`,
        value: l.value,
      };
    }
  } else if (focus?.kind === "node" && (hover || focusId)) {
    const n = laid.get(focus.key);
    if (n) {
      tip = {
        x: n.x + NODE_W / 2,
        y: n.y + n.h / 2,
        title: n.node.label,
        value: n.value,
      };
    }
  }

  const allIds = cols.flat().map((n) => n.id);
  const tabId = focusId ?? allIds[0];
  const svgRef = useRef<SVGSVGElement>(null);
  const onNodeKey = (e: React.KeyboardEvent, id: string) => {
    const n = laid.get(id);
    if (!n) return;
    if (e.key === "Escape") {
      (e.currentTarget as SVGElement).blur();
      return;
    }
    let to: string | undefined;
    const col = cols[n.node.column];
    const i = col.findIndex((m) => m.id === id);
    if (e.key === "ArrowDown") to = col[Math.min(i + 1, col.length - 1)]?.id;
    if (e.key === "ArrowUp") to = col[Math.max(i - 1, 0)]?.id;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const next = cols[n.node.column + (e.key === "ArrowRight" ? 1 : -1)];
      if (next?.length) {
        // The nearest node in the next column.
        to = [...next].sort(
          (a, b) => Math.abs(order(a.id) - n.y) - Math.abs(order(b.id) - n.y),
        )[0].id;
      }
    }
    if (!to) return;
    e.preventDefault();
    svgRef.current?.querySelector<SVGElement>(`[data-node="${CSS.escape(to)}"]`)?.focus();
  };

  const sweep = intro && !reduce;
  // Cache share is always by tokens: in dollars it would read as near zero.
  const lastIds = new Set(
    nodes.filter((n) => n.column === colCount - 1).map((n) => n.id),
  );
  const intoLast = (pick: (n: TokenFlowNode) => boolean, u: TokenFlowUnit) =>
    links
      .filter((l) => lastIds.has(l.target) && pick(byId.get(l.target)!))
      .reduce((a, l) => a + valueIn(u, l), 0);
  const tokenTotal = totalIn("tokens");
  const cachedShare = tokenTotal
    ? intoLast(
        (n) => n.tone !== "waste" && (/cach/i.test(n.id) || /cach/i.test(n.label)),
        "tokens",
      ) / tokenTotal
    : 0;
  const wasteNode = nodes.find((n) => lastIds.has(n.id) && n.tone === "waste");
  const totalWaste = intoLast((n) => n.tone === "waste", unit);

  const describeNode = (n: Laid) =>
    `${n.node.label}: ${fmt(n.value)}, ${pct(share(n.value))} of the run.`;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-2xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={
            subtitle ??
            labels.subtitle(formatTokens(totalIn("tokens")), formatCost(totalIn("cost")))
          }
          aside={
            <Segmented<TokenFlowUnit>
              label={labels.unitLabel}
              value={unit}
              onValueChange={setUnit}
              options={[
                { value: "tokens", label: labels.tokensTab },
                { value: "cost", label: labels.costTab },
              ]}
            />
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
              <p className="min-w-0 flex-1 text-pretty">{summary}</p>
            </div>
          )}

          {/* Sankey diagram stays LTR so flow coordinates and column progression don't invert. */}
          <div ref={boxRef} dir="ltr" className="relative w-full" style={{ height }}>
            <svg
              ref={svgRef}
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label={`Token flow, ${fmt(total)} in total. Arrow keys move between nodes.`}
              aria-describedby={summaryId}
              onPointerLeave={() => setHover(null)}
              className="absolute inset-0 block overflow-visible select-none"
            >
              <defs>
                <clipPath id={clipId}>
                  <motion.rect
                    x={0}
                    y={0}
                    height={height}
                    initial={{ width: sweep ? 0 : width }}
                    animate={{ width }}
                    transition={{ duration: sweep ? 1.1 : 0, ease: EASE_OUT }}
                  />
                </clipPath>
              </defs>

              {/* Column headings. */}
              <g aria-hidden="true">
                {columns.slice(0, colCount).map((c, i) => (
                  <text
                    key={c}
                    x={i === 0 ? 0 : i === colCount - 1 ? width : colX(i) + NODE_W / 2}
                    y={9}
                    textAnchor={i === 0 ? "start" : i === colCount - 1 ? "end" : "middle"}
                    className="fill-muted-foreground font-mono text-[9.5px] tracking-[0.08em] uppercase"
                  >
                    {c}
                  </text>
                ))}
              </g>

              {/* Flows. */}
              <g clipPath={`url(#${clipId})`}>
                {laidLinks.map((l) => {
                  const on = lit.has(l.key);
                  const waste = byId.get(l.link.target)?.tone === "waste";
                  return (
                    <motion.path
                      key={l.key}
                      initial={false}
                      animate={{ d: ribbon(l) }}
                      transition={flowSpring}
                      onPointerEnter={() => setHover({ kind: "link", key: l.key })}
                      className={cn(
                        "cursor-default transition-[fill,opacity] duration-200",
                        on
                          ? accent
                            ? "fill-brand/45"
                            : waste
                              ? "fill-warning/35"
                              : "fill-foreground/30"
                          : waste
                            ? "fill-warning/[0.16]"
                            : "fill-foreground/[0.13]",
                      )}
                      style={{
                        opacity: anyLit && !on ? 0.6 : 1,
                        transitionTimingFunction: CSS_EASE_OUT,
                      }}
                    />
                  );
                })}
              </g>

              {/* Nodes. */}
              {[...laid.values()].map((n, i) => {
                const id = n.node.id;
                const isCulprit = id === culprit && !suggestion?.applied;
                const on = litNodes.has(id) || focus?.key === id;
                return (
                  <motion.g
                    key={id}
                    data-node={id}
                    role="img"
                    tabIndex={id === tabId ? 0 : -1}
                    aria-label={describeNode(n)}
                    initial={sweep ? { opacity: 0 } : false}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: 0.25,
                      ease: EASE_OUT,
                      delay: sweep ? 0.15 + n.node.column * 0.3 + i * 0.02 : 0,
                    }}
                    onPointerEnter={() => setHover({ kind: "node", key: id })}
                    onFocus={() => setFocusId(id)}
                    onBlur={() => setFocusId((f) => (f === id ? null : f))}
                    onKeyDown={(e) => onNodeKey(e, id)}
                    className="outline-none"
                  >
                    {/* Hit area wider than the bar. */}
                    <motion.rect
                      initial={false}
                      animate={{ y: n.y - 3, height: n.h + 6 }}
                      transition={flowSpring}
                      x={n.x - 6}
                      width={NODE_W + 12}
                      fill="transparent"
                    />
                    <motion.rect
                      initial={false}
                      animate={{ y: n.y, height: n.h }}
                      transition={flowSpring}
                      x={n.x}
                      width={NODE_W}
                      rx={2}
                      className={cn(
                        "transition-[fill] duration-200",
                        isCulprit
                          ? "fill-brand"
                          : n.node.tone === "waste"
                            ? "fill-warning"
                            : on
                              ? "fill-foreground"
                              : "fill-foreground/60",
                      )}
                    />
                  </motion.g>
                );
              })}
            </svg>

            {/* Node labels as HTML, so values roll. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              {[...laid.values()].map((n) => {
                const id = n.node.id;
                const last = n.node.column === colCount - 1 && colCount > 1;
                const isCulprit = id === culprit && !suggestion?.applied;
                const dim = anyLit && !litNodes.has(id);
                const twoLines = n.h >= 26;
                return (
                  <motion.div
                    key={id}
                    initial={sweep ? { opacity: 0 } : false}
                    animate={{ opacity: dim ? 0.45 : 1 }}
                    transition={{
                      duration: 0.25,
                      ease: EASE_OUT,
                      delay: sweep && !anyLit ? 0.2 + n.node.column * 0.3 : 0,
                    }}
                    className={cn(
                      "absolute top-0 flex max-w-[45%] rounded-md bg-surface-inset/80 px-1 py-px leading-tight whitespace-nowrap",
                      twoLines ? "flex-col" : "items-baseline gap-1.5",
                      last ? "items-end text-right" : "items-start",
                    )}
                    style={{
                      left: last ? undefined : n.x + NODE_W + 4,
                      right: last ? width - n.x + 4 : undefined,
                      transform: `translateY(${n2(twoLines ? n.y - 1 : n.y + n.h / 2 - 8)}px)`,
                      transition: `transform 550ms ${CSS_EASE_OUT}`,
                    }}
                  >
                    <span
                      dir="auto"
                      className={cn(
                        "truncate text-[11px] font-medium",
                        isCulprit ? "text-brand" : "text-foreground",
                      )}
                    >
                      {n.node.label}
                    </span>
                    <span
                      className={cn(
                        "flex items-center gap-1 font-mono text-[10px]",
                        narrow && !twoLines && n.node.column > 0 && !last && "hidden",
                        isCulprit ? "text-brand" : "text-muted-foreground",
                      )}
                    >
                      <RollingNumber value={n.value} format={fmt} stagger={16} />
                      {isCulprit && !narrow && (
                        <span className="rounded-full bg-brand/15 px-1">
                          {pct(share(n.value))}
                        </span>
                      )}
                    </span>
                  </motion.div>
                );
              })}
            </div>

            <AnimatePresence>
              {tip && (
                <motion.div
                  key="tip"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    transition: { duration: 0.15, ease: EASE_OUT },
                  }}
                  exit={{ opacity: 0, transition: { duration: 0.1, ease: EASE_OUT } }}
                  className="pointer-events-none absolute z-10 w-max max-w-[14rem] rounded-lg bg-surface-raised px-2.5 py-1.5 font-mono text-[0.625rem] leading-[1.45] tracking-[0.04em] uppercase tabular-nums"
                  style={{
                    left: clamp(tip.x, 70, width - 70),
                    top: tip.y - 12,
                    translate: "-50% -100%",
                    transformOrigin: "50% 100%",
                  }}
                >
                  <p dir="auto" className="truncate text-foreground">
                    {tip.title}
                  </p>
                  <p className="text-muted-foreground">
                    {fmt(tip.value)} · {labels.ofRun(pct(share(tip.value)))}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p id={summaryId} className="sr-only">
            {`${fmt(total)} in this run. `}
            {[...laid.values()].map(describeNode).join(" ")}
          </p>

          <AnimatePresence initial={false}>
            {suggestion && culprit && (
              <motion.div
                key="hint"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: exit }}
                transition={{ duration: 0.28, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <Inset className="mt-4 flex flex-col gap-3 px-3.5 py-3 @md:flex-row @md:items-center">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={suggestion.applied ? "applied" : "open"}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0, transition: enter }}
                      exit={{ opacity: 0, y: -6, transition: exit }}
                      className="flex min-w-0 flex-1 items-start gap-2.5"
                    >
                      {suggestion.applied ? (
                        <CheckCircle
                          weight="fill"
                          aria-hidden="true"
                          className="mt-px size-4 shrink-0 text-positive"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="mt-px flex h-4 shrink-0 items-center rounded-full bg-brand/15 px-1.5 font-mono text-[10px] font-medium text-brand tabular-nums"
                        >
                          <RollingNumber value={Math.round(culpritShare * 100)} />%
                        </span>
                      )}
                      <div className="min-w-0 text-[0.8125rem]">
                        <p className="font-medium text-pretty">
                          {suggestion.applied
                            ? (suggestion.appliedText ?? labels.suggestionApplied)
                            : suggestion.title}
                        </p>
                        {(suggestion.detail || suggestion.saving) && (
                          <p className="mt-0.5 text-xs text-pretty text-muted-foreground">
                            {suggestion.applied ? null : suggestion.detail}
                            {suggestion.saving && (
                              <>
                                <span
                                  className={cn(
                                    "mt-1 block font-mono tabular-nums",
                                    suggestion.applied
                                      ? "text-positive"
                                      : "text-foreground",
                                  )}
                                >
                                  {suggestion.saving}
                                </span>
                              </>
                            )}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                  {!suggestion.applied && (onApply || onDismiss) && (
                    <div className="flex shrink-0 items-center justify-end gap-1.5">
                      {onDismiss && (
                        <Button variant="quiet" onClick={() => onDismiss(suggestion)}>
                          {labels.dismiss}
                        </Button>
                      )}
                      {onApply && (
                        <Button
                          variant="primary"
                          icon={Sparkle}
                          loading={applying}
                          onClick={() => onApply(suggestion)}
                          className="@max-md:flex-1"
                        >
                          {labels.applySuggestion}
                        </Button>
                      )}
                    </div>
                  )}
                </Inset>
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>

        {stats && (
          <dl className="grid grid-cols-3 gap-x-3 px-3.5 pt-3.5 pb-2 @sm:flex @sm:gap-x-10">
            <Stat label={labels.thisRun} value={total} format={fmt} />
            <Stat
              label={labels.cached}
              value={Math.round(cachedShare * 100)}
              format={(v) => `${v}%`}
              unit={labels.ofTokens}
              tone="brand"
            />
            {wasteNode && (
              <Stat
                label={wasteNode.label}
                value={totalWaste}
                format={fmt}
                tone="warning"
              />
            )}
          </dl>
        )}
      </Shell>
    </MotionConfig>
  );
}

function Stat({
  label,
  value,
  format,
  unit,
  tone,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  unit?: string;
  tone?: "warning" | "brand";
}) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 whitespace-nowrap">
        {tone && (
          <span
            aria-hidden="true"
            className={cn(
              "h-[3px] w-3 shrink-0 rounded-full @max-[20rem]:hidden",
              tone === "warning" ? "bg-warning" : "bg-brand",
            )}
          />
        )}
        <span
          dir="ltr"
          className="text-[0.9375rem] font-medium text-foreground tabular-nums @sm:text-lg"
        >
          <RollingNumber value={value} format={format} />
        </span>
        {unit && (
          <span className="truncate text-xs text-muted-foreground @max-sm:hidden">
            {unit}
          </span>
        )}
      </dd>
    </div>
  );
}
