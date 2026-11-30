// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  CaretDown,
  Check,
  DotsSixVertical,
  Minus,
  Plus,
  Stack,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type RetrievalMode = "hybrid" | "vector" | "keyword";

export type RetrievalChunk = {
  id: string;
  /** Document name, e.g. `"billing-policy.md"`. */
  source: string;
  /** Section heading or page number, e.g. `"§3.2 Partial refunds"`. */
  section?: string;
  excerpt: string;
  /** Semantic similarity score, 0..1. */
  vectorScore: number;
  /** Lexical / BM25 score normalized to 0..1. */
  keywordScore: number;
  tokens: number;
  /** Words or phrases to highlight inside `excerpt`. */
  highlights?: string[];
};

export type RetrievalInspectorLabels = {
  keptOf: (kept: number, total: number) => React.ReactNode;
  tok: string;
  cutoff: string;
  hybrid: string;
  vector: string;
  keyword: string;
  similarityCutoff: string;
  dragToFilter: string;
  pinned: string;
  excluded: string;
  includeChunk: (source: string) => string;
  excludeChunk: (source: string) => string;
  resetOverrides: (count: number) => string;
  exceedsBudget: (budget: string) => string;
  appliesNextTurn: string;
  contextUpdated: string;
  useChunks: (count: number) => string;
};

const defaultLabels: RetrievalInspectorLabels = {
  keptOf: (kept, total) => (
    <>
      <RollingNumber value={kept} /> of {total} kept
    </>
  ),
  tok: "tok",
  cutoff: "cutoff",
  hybrid: "Hybrid",
  vector: "Vector",
  keyword: "Keyword",
  similarityCutoff: "Similarity cutoff",
  dragToFilter: "Drag to filter chunks",
  pinned: "Pinned",
  excluded: "Excluded",
  includeChunk: (source) => `Include ${source}`,
  excludeChunk: (source) => `Exclude ${source}`,
  resetOverrides: (n) => `Reset ${n} ${n === 1 ? "override" : "overrides"}`,
  exceedsBudget: (b) => `Exceeds ${b} token budget`,
  appliesNextTurn: "Threshold applies on next turn",
  contextUpdated: "Context updated",
  useChunks: (n) => `Use ${n} ${n === 1 ? "chunk" : "chunks"}`,
};

export type RetrievalInspectorProps = {
  /** Query that produced these candidate chunks. */
  query: string;
  chunks: RetrievalChunk[];
  mode?: RetrievalMode;
  defaultMode?: RetrievalMode;
  onModeChange?: (mode: RetrievalMode) => void;
  /** Minimum score (0..1) required to keep a chunk in context. */
  threshold?: number;
  defaultThreshold?: number;
  onThresholdChange?: (threshold: number) => void;
  /** Optional token budget for the retrieved context window. */
  tokenBudget?: number;
  /** Called when the user confirms the active selection. */
  onApply?: (includedIds: string[], threshold: number, mode: RetrievalMode) => void;
  /** Override UI strings for localization. */
  labels?: Partial<RetrievalInspectorLabels>;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  className?: string;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

function scoreFor(chunk: RetrievalChunk, mode: RetrievalMode) {
  if (mode === "vector") return clamp(chunk.vectorScore, 0, 1);
  if (mode === "keyword") return clamp(chunk.keywordScore, 0, 1);
  return clamp(round2(chunk.vectorScore * 0.65 + chunk.keywordScore * 0.35), 0, 1);
}

function highlightExcerpt(text: string, terms?: string[]): React.ReactNode {
  if (!terms || terms.length === 0) return text;
  const escaped = terms
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return text;
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(re);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-sm bg-brand/15 px-0.5 text-foreground">
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/**
 * Interactive RAG chunk inspector: shows how candidate passages scored under
 * hybrid, vector or keyword retrieval, with a draggable similarity cutoff strip,
 * expandable passages and per-chunk include / exclude overrides.
 */
export function RetrievalInspector({
  query,
  chunks,
  mode: modeProp,
  defaultMode = "hybrid",
  onModeChange,
  threshold: thresholdProp,
  defaultThreshold = 0.72,
  onThresholdChange,
  tokenBudget,
  onApply,
  labels: labelOverrides,
  icon = Stack,
  title = "Retrieval inspector",
  subtitle,
  className,
}: RetrievalInspectorProps) {
  const labels = { ...defaultLabels, ...labelOverrides };

  const [innerMode, setInnerMode] = useState<RetrievalMode>(defaultMode);
  const mode = modeProp ?? innerMode;
  const setMode = (next: RetrievalMode) => {
    if (modeProp === undefined) setInnerMode(next);
    onModeChange?.(next);
  };

  const [innerThreshold, setInnerThreshold] = useState(defaultThreshold);
  const threshold = clamp(thresholdProp ?? innerThreshold, 0.2, 0.98);
  const setThreshold = (next: number) => {
    const clamped = round2(clamp(next, 0.2, 0.98));
    if (thresholdProp === undefined) setInnerThreshold(clamped);
    onThresholdChange?.(clamped);
  };

  const [overrides, setOverrides] = useState<Record<string, "pin" | "drop">>({});
  const [openId, setOpenId] = useState<string | null>(chunks[0]?.id ?? null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const scored = useMemo(() => {
    return chunks
      .map((chunk) => {
        const score = scoreFor(chunk, mode);
        const override = overrides[chunk.id];
        const included =
          override === "pin" ? true : override === "drop" ? false : score >= threshold;
        return { chunk, score, override, included };
      })
      .sort((a, b) => b.score - a.score);
  }, [chunks, mode, overrides, threshold]);

  const included = scored.filter((item) => item.included);
  const totalTokens = included.reduce((sum, item) => sum + item.chunk.tokens, 0);
  const overBudget = tokenBudget !== undefined && totalTokens > tokenBudget;
  const overrideCount = Object.keys(overrides).length;

  const toggleChunk = (
    id: string,
    currentlyIncluded: boolean,
    naturallyIncluded: boolean,
  ) => {
    setApplied(false);
    setOverrides((prev) => {
      const next = { ...prev };
      const targetIncluded = !currentlyIncluded;
      if (targetIncluded === naturallyIncluded) {
        delete next[id];
      } else {
        next[id] = targetIncluded ? "pin" : "drop";
      }
      return next;
    });
  };

  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = (clientX - rect.left) / rect.width;
    setApplied(false);
    setThreshold(ratio);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const onSliderKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setApplied(false);
      setThreshold(threshold + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setApplied(false);
      setThreshold(threshold - step);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle ?? `“${query}”`}
          aside={
            <StatusPill tone={overBudget ? "warning" : "brand"} size="sm">
              {labels.keptOf(included.length, chunks.length)}
            </StatusPill>
          }
        />

        <Panel className="p-4 @max-sm:p-3">
          {/* Summary row + Mode switch */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
              <span className={cn(overBudget ? "text-warning" : "text-foreground")}>
                <RollingNumber value={totalTokens} />
                {tokenBudget ? (
                  <span className="text-muted-foreground">
                    {" "}
                    / {tokenBudget.toLocaleString("en-US")} {labels.tok}
                  </span>
                ) : (
                  <span className="text-muted-foreground"> {labels.tok}</span>
                )}
              </span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {labels.cutoff}{" "}
                <span className="font-medium text-foreground">
                  {threshold.toFixed(2)}
                </span>
              </span>
            </div>

            <Segmented
              label={labels.similarityCutoff}
              size="sm"
              value={mode}
              onValueChange={(next) => {
                setApplied(false);
                setMode(next as RetrievalMode);
              }}
              options={[
                { value: "hybrid", label: labels.hybrid },
                { value: "vector", label: labels.vector },
                { value: "keyword", label: labels.keyword },
              ]}
            />
          </div>

          {/* Interactive threshold strip (numeric 0.00 -> 1.00 axis stays LTR) */}
          <Inset className="mb-3.5 px-3.5 pt-2.5 pb-3">
            <div className="mb-2 flex items-center justify-between text-[0.6875rem] text-muted-foreground">
              <span className="font-mono text-[0.625rem] tracking-[0.08em] uppercase">
                {labels.similarityCutoff}
              </span>
              <span>{labels.dragToFilter}</span>
            </div>

            <div
              ref={trackRef}
              dir="ltr"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              className="relative h-12 cursor-ew-resize touch-none select-none"
            >
              {/* Filtered-out zone shading */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-1.5 left-0 rounded-l-lg bg-foreground/[0.04]"
                style={{ width: `${threshold * 100}%` }}
              />
              {/* Included zone shading */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-1.5 right-0 rounded-r-lg bg-brand/[0.08]"
                style={{ left: `${threshold * 100}%` }}
              />

              {/* Baseline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-foreground/[0.1]"
              />

              {/* Chunk score markers */}
              {scored.map(({ chunk, score, included: isKept }) => {
                const isHovered = hoveredId === chunk.id || openId === chunk.id;
                return (
                  <span
                    key={chunk.id}
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[left,background-color,height,width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      isHovered ? "z-10 h-6 w-2" : "h-4 w-1.5",
                      isKept ? "bg-brand" : "bg-foreground/25",
                    )}
                    style={{ left: `${score * 100}%` }}
                  />
                );
              })}

              {/* Cutoff handle */}
              <div
                role="slider"
                tabIndex={0}
                aria-label={labels.similarityCutoff}
                aria-valuemin={0.2}
                aria-valuemax={0.98}
                aria-valuenow={threshold}
                aria-valuetext={threshold.toFixed(2)}
                onKeyDown={onSliderKeyDown}
                className="group absolute top-0 bottom-0 z-20 flex -translate-x-1/2 flex-col items-center justify-center outline-none"
                style={{ left: `${threshold * 100}%` }}
              >
                <span className="flex h-7 w-5 items-center justify-center rounded-md bg-foreground text-background shadow-sm transition-transform duration-150 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-ring">
                  <DotsSixVertical weight="bold" className="size-3" aria-hidden="true" />
                </span>
              </div>
            </div>

            <div
              dir="ltr"
              className="mt-1 flex justify-between font-mono text-[0.625rem] text-muted-foreground tabular-nums"
            >
              <span>0.00</span>
              <span>0.50</span>
              <span>1.00</span>
            </div>
          </Inset>

          {/* Candidate chunk list */}
          <ol className="space-y-1">
            {scored.map(({ chunk, score, override, included: isKept }) => {
              const open = openId === chunk.id;
              const naturallyIncluded = score >= threshold;
              const panelId = `ri-${chunk.id}`;

              return (
                <li
                  key={chunk.id}
                  onMouseEnter={() => setHoveredId(chunk.id)}
                  onMouseLeave={() =>
                    setHoveredId((prev) => (prev === chunk.id ? null : prev))
                  }
                  className={cn(
                    "rounded-xl transition-colors duration-150",
                    open ? "bg-foreground/[0.04]" : "hover:bg-foreground/[0.03]",
                    !isKept && !open && "opacity-60",
                  )}
                >
                  <div className="flex min-h-10 items-center gap-2.5 px-2.5 py-1.5">
                    <span
                      dir="ltr"
                      className={cn(
                        "w-11 shrink-0 rounded-md py-0.5 text-center font-mono text-xs font-medium tabular-nums transition-colors duration-150",
                        isKept
                          ? "bg-brand/15 text-brand"
                          : "bg-foreground/[0.06] text-muted-foreground",
                      )}
                    >
                      {score.toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : chunk.id)}
                      aria-expanded={open}
                      aria-controls={panelId}
                      className="flex min-w-0 flex-1 items-center gap-2 text-start outline-none"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.8125rem] font-medium text-foreground">
                          <span dir="ltr">{chunk.source}</span>
                          {chunk.section && (
                            <span className="ms-1.5 font-normal text-muted-foreground">
                              {chunk.section}
                            </span>
                          )}
                        </span>
                      </span>
                      {override && (
                        <span className="shrink-0 rounded-md bg-foreground/[0.07] px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground uppercase">
                          {override === "pin" ? labels.pinned : labels.excluded}
                        </span>
                      )}
                      <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums @max-sm:hidden">
                        {chunk.tokens} {labels.tok}
                      </span>
                      <CaretDown
                        weight="bold"
                        aria-hidden="true"
                        className={cn(
                          "size-3 shrink-0 text-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                          open && "rotate-180",
                        )}
                      />
                    </button>

                    <IconButton
                      icon={isKept ? Minus : Plus}
                      iconWeight="bold"
                      size="sm"
                      variant="quiet"
                      label={
                        isKept
                          ? labels.excludeChunk(chunk.source)
                          : labels.includeChunk(chunk.source)
                      }
                      onClick={() => toggleChunk(chunk.id, isKept, naturallyIncluded)}
                      className="size-7"
                    />
                  </div>

                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        key="body"
                        id={panelId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{
                          height: "auto",
                          opacity: 1,
                          transition: { duration: 0.22, ease: EASE_OUT },
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                          transition: { duration: 0.16, ease: EASE_OUT },
                        }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pt-0.5 pb-3">
                          <p className="text-[0.8125rem] leading-relaxed text-foreground/90">
                            {highlightExcerpt(chunk.excerpt, chunk.highlights)}
                          </p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-4 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                            <ScoreBar label={labels.vector} value={chunk.vectorScore} />
                            <ScoreBar label={labels.keyword} value={chunk.keywordScore} />
                            <span className="sm:hidden">
                              {chunk.tokens} {labels.tok}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ol>
        </Panel>

        {/* Footer */}
        {(onApply || overrideCount > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pt-2.5 pb-1">
            <span className="text-xs text-muted-foreground">
              {overrideCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setOverrides({});
                    setApplied(false);
                  }}
                  className="underline decoration-foreground/25 underline-offset-2 hover:text-foreground"
                >
                  {labels.resetOverrides(overrideCount)}
                </button>
              ) : overBudget ? (
                <span className="text-warning">
                  {labels.exceedsBudget(tokenBudget?.toLocaleString("en-US") ?? "")}
                </span>
              ) : (
                labels.appliesNextTurn
              )}
            </span>

            {onApply && (
              <AnimatePresence mode="wait" initial={false}>
                {applied ? (
                  <motion.span
                    key="saved"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={{ opacity: 0, y: -3, transition: exit }}
                    className="inline-flex h-8 items-center gap-1.5 px-2 text-xs font-medium text-positive"
                  >
                    <Check weight="bold" className="size-3.5" aria-hidden="true" />
                    {labels.contextUpdated}
                  </motion.span>
                ) : (
                  <motion.div
                    key="apply"
                    initial={{ opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={{ opacity: 0, y: -3, transition: exit }}
                  >
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        onApply(
                          included.map((i) => i.chunk.id),
                          threshold,
                          mode,
                        );
                        setApplied(true);
                      }}
                    >
                      {labels.useChunks(included.length)}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        )}
      </Shell>
    </MotionConfig>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span>{label}</span>
      <span
        aria-hidden="true"
        className="h-1.5 w-12 overflow-hidden rounded-full bg-foreground/[0.08]"
      >
        <span
          className="block h-full rounded-full bg-brand"
          style={{ width: `${clamp(value, 0, 1) * 100}%` }}
        />
      </span>
      <span dir="ltr" className="text-foreground">
        {value.toFixed(2)}
      </span>
    </span>
  );
}
