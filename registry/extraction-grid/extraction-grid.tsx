// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  Check,
  DownloadSimple,
  FileText,
  PencilSimple,
  Scan,
  Sparkle,
  X,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/action-button";
import { Kbd } from "@/components/ui/key-hint";
import { Skeleton } from "@/components/ui/loading-skeleton";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit, instant } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type ExtractionField = {
  key: string;
  /** Column heading, e.g. "Due date". */
  label: string;
  align?: "left" | "right";
  /** Tabular figures, so amounts and dates line up. */
  numeric?: boolean;
  /** Narrowest the column gets before the grid scrolls sideways, in px. */
  minWidth?: number;
};

export type ExtractionSource = {
  /** The passage the value was read from. */
  text: string;
  /** The part of `text` to highlight. Defaults to the value itself. */
  highlight?: string;
  page?: number;
};

export type ExtractedCell = {
  value: string;
  /** Model confidence, 0–1. Under `reviewThreshold` the cell is flagged. */
  confidence: number;
  source?: ExtractionSource;
  /** A person checked it against the source. */
  confirmed?: boolean;
  /** A person typed a new value. */
  edited?: boolean;
};

export type ExtractionDocument = {
  id: string;
  /** File name, e.g. "northwind-inv-2291.pdf". */
  name: string;
  /** Short line under the name, e.g. "2 pages" or "Scanned". */
  meta?: string;
  /** Field key → extracted cell. A missing key is still being read. */
  cells: Partial<Record<string, ExtractedCell>>;
};

export type ExtractionCellRef = { docId: string; field: string };

export type ExtractionStats = {
  documents: number;
  /** Cells in the grid: documents × fields. */
  total: number;
  /** Cells with a value. */
  filled: number;
  /** Cells under the threshold that nobody has confirmed or edited. */
  review: number;
};

export type ExtractionGridLabels = {
  readUnit: string;
  valuesUnit: string;
  gridLabel: string;
  review: string;
  edited: string;
  checked: string;
  everyValueChecked: string;
  reviewNext: string;
  exportCsv: string;
  close: string;
  noSource: string;
  yourValue: string;
  extracted: string;
  edit: string;
  confirm: string;
  kbdConfirm: string;
  kbdEdit: string;
  kbdClose: string;
  subtitle: (documents: number, fields: number) => string;
  extractingFields: (fields: number) => string;
  needsReviewSuffix: (count: number) => string;
  confidencePct: (pct: number) => string;
  pageShort: (page: number) => string;
  summaryExtracting: (stats: ExtractionStats) => React.ReactNode;
  summaryChecked: (stats: ExtractionStats) => React.ReactNode;
  summaryReview: (stats: ExtractionStats, thresholdPct: number) => React.ReactNode;
};

export type ExtractionGridProps = {
  documents: ExtractionDocument[];
  fields: ExtractionField[];
  /** `"extracting"` shows unread cells as placeholders and holds the export. */
  status?: "extracting" | "done";
  /** Confidence under which a cell asks for review. */
  reviewThreshold?: number;
  /** Controlled cell whose source popover is open. */
  openCell?: ExtractionCellRef | null;
  onOpenCellChange?: (cell: ExtractionCellRef | null) => void;
  /** Makes cells editable: double-click, F2 or start typing. */
  onCellEdit?: (cell: ExtractionCellRef, value: string) => void;
  /** Shows Confirm in the source popover; Enter on an open cell confirms too. */
  onCellConfirm?: (cell: ExtractionCellRef) => void;
  /** Shows the primary "Export CSV" button. Gets the grid as CSV text. */
  onExport?: (csv: string) => void;
  /** Agent text above the grid. A function gets the live counts. */
  summary?: React.ReactNode | ((stats: ExtractionStats) => React.ReactNode);
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Heading of the document column. */
  documentLabel?: string;
  /** Rows slide in and values blur in as they arrive. Skipped with reduced motion. */
  intro?: boolean;
  /** Override UI strings for localization. */
  labels?: Partial<ExtractionGridLabels>;
  className?: string;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const POP_W = 296;

const defaultLabels: ExtractionGridLabels = {
  readUnit: "read",
  valuesUnit: "values",
  gridLabel: "Extracted values",
  review: "Review",
  edited: "Edited",
  checked: "Checked",
  everyValueChecked: "Every value checked",
  reviewNext: "Review next",
  exportCsv: "Export CSV",
  close: "Close",
  noSource: "No source passage.",
  yourValue: "Your value",
  extracted: "Extracted",
  edit: "Edit",
  confirm: "Confirm",
  kbdConfirm: "confirm",
  kbdEdit: "edit",
  kbdClose: "close",
  subtitle: (docs, flds) => `${plural(docs, "document")} · ${plural(flds, "field")}`,
  extractingFields: (flds) => `Extracting ${plural(flds, "field")}…`,
  needsReviewSuffix: (count) => (count === 1 ? "cell needs review" : "cells need review"),
  confidencePct: (pct) => `${pct}% sure`,
  pageShort: (page) => `p. ${page}`,
  summaryExtracting: (s) =>
    `Reading ${plural(s.documents, "document")}… ${s.filled} of ${s.total} values so far.`,
  summaryChecked: (s) =>
    `All ${s.total} values are checked. The sheet is ready to export.`,
  summaryReview: (s, thresholdPct) =>
    `Pulled ${s.filled} values from ${plural(s.documents, "document")}. ${s.review} under ${thresholdPct}% confidence ${s.review === 1 ? "still needs" : "still need"} a look — open one to check it against the source.`,
};

/** True when a cell is under the threshold and nobody has checked it yet. */
export function needsReview(cell: ExtractedCell | undefined, threshold = 0.7) {
  return !!cell && !cell.confirmed && !cell.edited && cell.confidence < threshold;
}

const csvEscape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** The grid as CSV: a header row, then one row per document. */
export function extractionToCsv(
  documents: ExtractionDocument[],
  fields: ExtractionField[],
  documentLabel = "Document",
) {
  const head = [documentLabel, ...fields.map((f) => f.label)];
  const rows = documents.map((d) => [
    d.name,
    ...fields.map((f) => d.cells[f.key]?.value ?? ""),
  ]);
  return [head, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
}

function defaultSummary(
  s: ExtractionStats,
  threshold: number,
  status: string,
  labels: ExtractionGridLabels,
) {
  if (status === "extracting") return labels.summaryExtracting(s);
  if (!s.review) return labels.summaryChecked(s);
  return labels.summaryReview(s, Math.round(threshold * 100));
}

/**
 * An agent reading a stack of documents into a sheet: one row per file, one
 * column per field. Values stream in with a confidence bar, weak ones are
 * flagged for review, and every cell opens the passage it came from.
 */
export function ExtractionGrid({
  documents,
  fields,
  status = "done",
  reviewThreshold = 0.7,
  openCell: openProp,
  onOpenCellChange,
  onCellEdit,
  onCellConfirm,
  onExport,
  summary,
  icon = Scan,
  title = "Extraction",
  subtitle,
  documentLabel = "Document",
  intro = true,
  labels: labelOverrides,
  className,
}: ExtractionGridProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const animateIn = intro && !reduce;
  const extracting = status === "extracting";

  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const [innerOpen, setInnerOpen] = useState<ExtractionCellRef | null>(null);
  const open = openProp !== undefined ? openProp : innerOpen;
  const [viaKeyboard, setViaKeyboard] = useState(false);
  const setOpen = (next: ExtractionCellRef | null, keyboard = false) => {
    setViaKeyboard(keyboard);
    if (openProp === undefined) setInnerOpen(next);
    onOpenCellChange?.(next);
  };

  const [active, setActive] = useState({ r: 0, c: 0 });
  const [gridFocused, setGridFocused] = useState(false);
  const [editing, setEditing] = useState<{ r: number; c: number; draft: string } | null>(
    null,
  );

  const rIndex = (docId: string) => documents.findIndex((d) => d.id === docId);
  const cIndex = (key: string) => fields.findIndex((f) => f.key === key);
  const openR = open ? rIndex(open.docId) : -1;
  const openC = open ? cIndex(open.field) : -1;
  const openDoc = openR >= 0 ? documents[openR] : null;
  const openField = openC >= 0 ? fields[openC] : null;
  const openCellData = openDoc && openField ? openDoc.cells[openField.key] : undefined;

  const cellAt = (r: number, c: number) => documents[r]?.cells[fields[c]?.key];
  const refAt = (r: number, c: number): ExtractionCellRef => ({
    docId: documents[r].id,
    field: fields[c].key,
  });
  const cellEl = (r: number, c: number) =>
    tableRef.current?.querySelector<HTMLElement>(`[data-cell="${r}-${c}"]`);

  // Counts.
  let filled = 0;
  let review = 0;
  for (const d of documents)
    for (const f of fields) {
      const cell = d.cells[f.key];
      if (cell) filled++;
      if (needsReview(cell, reviewThreshold)) review++;
    }
  const stats: ExtractionStats = {
    documents: documents.length,
    total: documents.length * fields.length,
    filled,
    review,
  };
  const summaryNode =
    typeof summary === "function"
      ? summary(stats)
      : (summary ?? defaultSummary(stats, reviewThreshold, status, labels));

  // Popover placement, measured against the wrapper so the scrolling grid can't clip it.
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    width: number;
    above: boolean;
    origin: number;
  } | null>(null);
  const openKey = open ? `${open.docId}/${open.field}` : "";
  useLayoutEffect(() => {
    if (openR < 0 || openC < 0) return;
    const place = () => {
      const wrap = wrapRef.current;
      const el = cellEl(openR, openC);
      if (!wrap || !el) return;
      const a = wrap.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const width = Math.min(POP_W, a.width - 16);
      const left = clamp(b.left - a.left, 8, a.width - width - 8);
      const mid = b.top - a.top + b.height / 2;
      const above = mid > a.height * 0.56;
      setPos({
        left,
        width,
        above,
        top: above ? b.top - a.top - 6 : b.bottom - a.top + 6,
        origin: clamp(b.left - a.left + b.width / 2 - left, 16, width - 16),
      });
    };
    // Bring the cell out from under the sticky column or past the right edge first.
    const scroller = scrollRef.current;
    const el = cellEl(openR, openC);
    const sticky = tableRef.current?.querySelector<HTMLElement>("thead th");
    if (scroller && el) {
      const s = scroller.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const isRtl = getComputedStyle(scroller).direction === "rtl";
      const stickyW = sticky?.offsetWidth ?? 0;
      const minLeft = s.left + (isRtl ? 8 : stickyW + 8);
      const maxRight = s.right - (isRtl ? stickyW + 8 : 8);
      const delta =
        b.left < minLeft ? b.left - minLeft : b.right > maxRight ? b.right - maxRight : 0;
      if (delta) scroller.scrollBy({ left: delta, behavior: reduce ? "auto" : "smooth" });
    }
    place();
    scroller?.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      scroller?.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [openKey, openR, openC, documents.length, reduce]);

  // Outside press closes the popover; presses on cells toggle it themselves.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t)) return;
      if ((t as Element).closest?.(`[data-grid="${uid}"] [data-cell]`)) return;
      setViaKeyboard(false);
      if (openProp === undefined) setInnerOpen(null);
      onOpenCellChange?.(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, openProp, onOpenCellChange, uid]);

  const focusCell = (r: number, c: number) => {
    setActive({ r, c });
    cellEl(r, c)?.focus({ preventScroll: false });
  };

  const toggleAt = (r: number, c: number, keyboard: boolean) => {
    if (!cellAt(r, c)) return;
    const same = openR === r && openC === c;
    setOpen(same ? null : refAt(r, c), keyboard);
  };

  const confirm = (r: number, c: number) => {
    const cell = cellAt(r, c);
    if (!cell || !onCellConfirm) return;
    if (!cell.confirmed && !cell.edited) onCellConfirm(refAt(r, c));
  };

  const startEdit = (r: number, c: number, draft?: string) => {
    const cell = cellAt(r, c);
    if (!cell || !onCellEdit) return;
    setOpen(null);
    setActive({ r, c });
    setEditing({ r, c, draft: draft ?? cell.value });
  };

  const commit = (move?: { dr: number; dc: number }) => {
    if (!editing) return;
    const { r, c, draft } = editing;
    const cell = cellAt(r, c);
    const value = draft.trim();
    if (cell && value && value !== cell.value) onCellEdit?.(refAt(r, c), value);
    setEditing(null);
    const nr = clamp(r + (move?.dr ?? 0), 0, documents.length - 1);
    const nc = clamp(c + (move?.dc ?? 0), 0, fields.length - 1);
    requestAnimationFrame(() => focusCell(nr, nc));
  };

  const cancelEdit = () => {
    if (!editing) return;
    const { r, c } = editing;
    setEditing(null);
    requestAnimationFrame(() => focusCell(r, c));
  };

  const reviewNext = () => {
    const n = fields.length;
    const start = active.r * n + active.c;
    for (let k = 1; k <= documents.length * n; k++) {
      const i = (start + k) % (documents.length * n);
      const r = Math.floor(i / n);
      const c = i % n;
      if (needsReview(cellAt(r, c), reviewThreshold)) {
        focusCell(r, c);
        setOpen(refAt(r, c), true);
        return;
      }
    }
  };

  const onGridKeyDown = (e: React.KeyboardEvent) => {
    if (editing) return;
    const { r, c } = active;
    const isOpen = openR === r && openC === c;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (isOpen && e.key === "Enter" && needsReview(cellAt(r, c), reviewThreshold)) {
        confirm(r, c);
        return;
      }
      toggleAt(r, c, true);
      return;
    }
    if (e.key === "Escape") {
      if (open) setOpen(null);
      return;
    }
    if (e.key === "F2") {
      e.preventDefault();
      startEdit(r, c);
      return;
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && onCellEdit) {
      if (cellAt(r, c)) {
        e.preventDefault();
        startEdit(r, c, e.key);
      }
      return;
    }
    const isRtl = tableRef.current
      ? getComputedStyle(tableRef.current).direction === "rtl"
      : false;
    const step = isRtl ? -1 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowRight: [r, c + step],
      ArrowLeft: [r, c - step],
      ArrowDown: [r + 1, c],
      ArrowUp: [r - 1, c],
      Home: [e.ctrlKey || e.metaKey ? 0 : r, 0],
      End: [e.ctrlKey || e.metaKey ? documents.length - 1 : r, fields.length - 1],
    };
    const to = moves[e.key];
    if (!to) return;
    e.preventDefault();
    const nr = clamp(to[0], 0, documents.length - 1);
    const nc = clamp(to[1], 0, fields.length - 1);
    focusCell(nr, nc);
    // An open popover follows the selection, like a spreadsheet's inspector.
    if (open && cellAt(nr, nc)) setOpen(refAt(nr, nc), true);
    else if (open) setOpen(null);
  };

  const docColMin = 168;
  const tableMin = docColMin + fields.reduce((a, f) => a + (f.minWidth ?? 116), 0);
  const still = viaKeyboard || !!reduce;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-3xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle ?? labels.subtitle(documents.length, fields.length)}
          aside={
            <StatusPill
              tone={extracting ? "brand" : "neutral"}
              size="sm"
              className="font-mono tabular-nums"
            >
              <span dir="ltr" className="inline-flex">
                <RollingNumber value={filled} />/{stats.total}
              </span>
              <span className="@max-[22rem]:hidden">
                {extracting ? labels.readUnit : labels.valuesUnit}
              </span>
            </StatusPill>
          }
        />

        <div ref={wrapRef} className="relative">
          <Panel className="overflow-hidden">
            <div className="flex min-h-5 items-start gap-2 px-4 pt-4 pb-2 text-[0.8125rem] @max-sm:px-3 @max-sm:pt-3">
              <Sparkle
                weight="fill"
                aria-hidden="true"
                className={cn(
                  "mt-0.5 size-4 shrink-0 transition-colors duration-200",
                  extracting ? "text-muted-foreground" : "text-brand",
                )}
              />
              <div aria-live="polite" className="relative min-w-0 flex-1">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p
                    key={extracting ? "reading" : review ? "review" : "clear"}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={{ opacity: 0, y: -6, transition: exit }}
                    className={cn("text-pretty", extracting && "text-muted-foreground")}
                  >
                    {summaryNode}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            <div
              ref={scrollRef}
              className="[scrollbar-width:thin] overflow-x-auto px-1.5 pb-1.5"
            >
              <table
                ref={tableRef}
                role="grid"
                data-grid={uid}
                aria-label={typeof title === "string" ? title : labels.gridLabel}
                aria-rowcount={documents.length + 1}
                aria-colcount={fields.length + 1}
                aria-busy={extracting || undefined}
                onKeyDown={onGridKeyDown}
                onFocus={() => setGridFocused(true)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node))
                    setGridFocused(false);
                }}
                className="w-full table-fixed border-separate border-spacing-[3px] text-[0.8125rem]"
                style={{ minWidth: tableMin }}
              >
                <colgroup>
                  <col className="w-[11.5rem] @max-sm:w-[9.5rem]" />
                  {fields.map((f) => (
                    <col key={f.key} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className="sticky start-0 z-[2] bg-surface-inset px-1.5 pt-1 pb-1.5 text-start font-mono text-[0.625rem] font-medium tracking-[0.08em] text-muted-foreground uppercase before:absolute before:-inset-y-[2px] before:-start-3 before:-end-[3px] before:-z-10 before:bg-surface-inset"
                    >
                      {documentLabel}
                    </th>
                    {fields.map((f) => (
                      <th
                        key={f.key}
                        scope="col"
                        className={cn(
                          "truncate px-2.5 pt-1 pb-1.5 font-mono text-[0.625rem] font-medium tracking-[0.08em] text-muted-foreground uppercase",
                          f.align === "right" ? "text-end" : "text-start",
                        )}
                      >
                        {f.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc, r) => (
                    <motion.tr
                      key={doc.id}
                      initial={animateIn ? { opacity: 0, y: 6 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.26,
                        ease: EASE_OUT,
                        delay: animateIn ? Math.min(r * 0.045, 0.4) : 0,
                      }}
                    >
                      <th
                        scope="row"
                        className="sticky start-0 z-[1] h-12 bg-surface-inset px-1.5 text-start font-normal before:absolute before:-inset-y-[2px] before:-start-3 before:-end-[3px] before:-z-10 before:bg-surface-inset"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-foreground/[0.06] text-muted-foreground"
                          >
                            <FileText weight="fill" className="size-3.5" />
                          </span>
                          <span className="min-w-0">
                            <span dir="ltr" className="block truncate rtl:text-right">
                              {doc.name}
                            </span>
                            {doc.meta && (
                              <span className="block truncate font-mono text-[0.625rem] tracking-[0.04em] text-muted-foreground uppercase">
                                {doc.meta}
                              </span>
                            )}
                          </span>
                        </div>
                      </th>
                      {fields.map((f, c) => {
                        const cell = doc.cells[f.key];
                        const flagged = needsReview(cell, reviewThreshold);
                        const isActive = active.r === r && active.c === c;
                        const isOpen = openR === r && openC === c;
                        const isEditing = editing?.r === r && editing.c === c;
                        const selected = isOpen || isEditing || (gridFocused && isActive);
                        const right = f.align === "right";
                        return (
                          <td
                            key={f.key}
                            role="gridcell"
                            data-cell={`${r}-${c}`}
                            tabIndex={isActive ? 0 : -1}
                            aria-selected={selected}
                            aria-label={
                              cell
                                ? `${f.label}: ${cell.value}, ${Math.round(cell.confidence * 100)}% confidence${
                                    flagged
                                      ? ", needs review"
                                      : cell.edited
                                        ? ", edited"
                                        : cell.confirmed
                                          ? ", confirmed"
                                          : ""
                                  }`
                                : `${f.label}: ${extracting ? "reading" : "not found"}`
                            }
                            onFocus={() => setActive({ r, c })}
                            onClick={(e) => {
                              setActive({ r, c });
                              if (!isEditing) toggleAt(r, c, e.detail === 0);
                            }}
                            onDoubleClick={() => startEdit(r, c)}
                            className={cn(
                              "relative h-12 cursor-default rounded-lg px-2.5 align-middle transition-colors duration-150 outline-none",
                              selected
                                ? "bg-brand/15"
                                : flagged
                                  ? "bg-warning/[0.1] hover:bg-warning/[0.15]"
                                  : "bg-foreground/[0.035] hover:bg-foreground/[0.06]",
                              isEditing && "bg-foreground/[0.08] px-0",
                            )}
                          >
                            {isEditing ? (
                              <input
                                autoFocus
                                aria-label={`Edit ${f.label}`}
                                value={editing.draft}
                                onChange={(e) =>
                                  setEditing({ ...editing, draft: e.target.value })
                                }
                                onBlur={() => commit()}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commit({ dr: 1, dc: 0 });
                                  } else if (e.key === "Tab") {
                                    e.preventDefault();
                                    commit({ dr: 0, dc: e.shiftKey ? -1 : 1 });
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    cancelEdit();
                                  }
                                }}
                                className={cn(
                                  "h-12 w-full rounded-lg bg-transparent px-2.5 text-foreground outline-none",
                                  f.numeric && "tabular-nums",
                                  right && "text-end",
                                )}
                              />
                            ) : cell ? (
                              <div
                                className={cn(
                                  "flex min-w-0 flex-col gap-1.5",
                                  right ? "items-end" : "items-start",
                                )}
                              >
                                <motion.span
                                  key={cell.value}
                                  dir={f.numeric ? "ltr" : undefined}
                                  initial={
                                    animateIn
                                      ? { opacity: 0, y: 4, filter: "blur(3px)" }
                                      : false
                                  }
                                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                                  transition={{ duration: 0.26, ease: EASE_OUT }}
                                  className={cn(
                                    "block max-w-full truncate leading-4",
                                    f.numeric && "tabular-nums",
                                  )}
                                >
                                  {cell.value}
                                </motion.span>
                                <Confidence
                                  cell={cell}
                                  flagged={flagged}
                                  right={right}
                                  animateIn={animateIn}
                                  labels={labels}
                                />
                              </div>
                            ) : extracting ? (
                              <div
                                className={cn(
                                  "flex flex-col gap-2",
                                  right ? "items-end" : "items-start",
                                )}
                              >
                                <Skeleton
                                  className="h-2.5 w-3/4 rounded-full"
                                  style={{ animationDelay: `${(r + c) * 90}ms` }}
                                />
                                <Skeleton className="h-[3px] w-7 rounded-full" />
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        );
                      })}
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <AnimatePresence>
            {open && openDoc && openField && openCellData && pos && (
              <motion.div
                key="pop"
                ref={popRef}
                role="dialog"
                aria-label={`${openField.label} in ${openDoc.name}`}
                initial={{
                  opacity: 0,
                  scale: reduce ? 1 : 0.97,
                  x: pos.left,
                  y: pos.top,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: pos.left,
                  y: pos.top,
                  transition: still ? instant : { duration: 0.18, ease: EASE_OUT },
                }}
                exit={{
                  opacity: 0,
                  scale: reduce ? 1 : 0.98,
                  transition: still ? instant : { duration: 0.12, ease: EASE_OUT },
                }}
                className="absolute top-0 left-0 z-20 rounded-[1.25rem] bg-surface-raised p-3 text-sm"
                style={{
                  width: pos.width,
                  translate: pos.above ? "0 -100%" : undefined,
                  transformOrigin: `${pos.origin}px ${pos.above ? "100%" : "0%"}`,
                }}
              >
                <SourceCard
                  doc={openDoc}
                  field={openField}
                  cell={openCellData}
                  flagged={needsReview(openCellData, reviewThreshold)}
                  labels={labels}
                  onClose={() => {
                    setOpen(null);
                    focusCell(openR, openC);
                  }}
                  onEdit={onCellEdit ? () => startEdit(openR, openC) : undefined}
                  onConfirm={
                    onCellConfirm
                      ? () => {
                          confirm(openR, openC);
                          setOpen(null);
                        }
                      : undefined
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 ps-3 pe-1 pt-2 pb-0.5">
          <p
            aria-live="polite"
            className="flex min-w-0 flex-1 items-center gap-2 text-[0.8125rem] @max-sm:basis-full"
          >
            {extracting ? (
              <span className="text-muted-foreground">
                {labels.extractingFields(fields.length)}
              </span>
            ) : review ? (
              <>
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rounded-full bg-warning"
                />
                <span className="flex items-center gap-1 whitespace-nowrap">
                  <RollingNumber value={review} />
                  <span>{labels.needsReviewSuffix(review)}</span>
                </span>
              </>
            ) : (
              <>
                <Check weight="bold" aria-hidden="true" className="size-3.5 text-brand" />
                <span>{labels.everyValueChecked}</span>
              </>
            )}
          </p>
          {!extracting && review > 0 && (
            <Button variant="quiet" onClick={reviewNext} className="@max-sm:flex-1">
              {labels.reviewNext}
            </Button>
          )}
          {onExport && (
            <Button
              variant="primary"
              icon={DownloadSimple}
              disabled={extracting}
              onClick={() => onExport(extractionToCsv(documents, fields, documentLabel))}
              className="@max-sm:flex-1"
            >
              {labels.exportCsv}
            </Button>
          )}
        </div>
      </Shell>
    </MotionConfig>
  );
}

function Confidence({
  cell,
  flagged,
  right,
  animateIn,
  labels,
}: {
  cell: ExtractedCell;
  flagged: boolean;
  right: boolean;
  animateIn: boolean;
  labels: ExtractionGridLabels;
}) {
  const human = cell.edited || cell.confirmed;
  const label = flagged
    ? labels.review
    : cell.edited
      ? labels.edited
      : cell.confirmed
        ? labels.checked
        : null;
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-2.5 items-center gap-1.5", right && "flex-row-reverse")}
    >
      <span className="relative h-[3px] w-7 shrink-0 overflow-hidden rounded-full bg-foreground/[0.1]">
        <motion.span
          initial={animateIn ? { scaleX: 0 } : false}
          animate={{ scaleX: cell.edited ? 1 : clamp(cell.confidence, 0.04, 1) }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className={cn(
            "absolute inset-0 origin-left rounded-full transition-colors duration-200 rtl:origin-right",
            flagged ? "bg-warning" : human ? "bg-brand" : "bg-foreground/45",
          )}
        />
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        {label && (
          <motion.span
            key={label}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0, transition: enter }}
            exit={{ opacity: 0, y: -3, transition: exit }}
            className={cn(
              "font-mono text-[0.5625rem] leading-none font-medium tracking-[0.08em] uppercase",
              flagged ? "text-warning" : "text-brand",
            )}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/** The source passage with the value picked out, plus Edit and Confirm. */
function SourceCard({
  doc,
  field,
  cell,
  flagged,
  labels,
  onClose,
  onEdit,
  onConfirm,
}: {
  doc: ExtractionDocument;
  field: ExtractionField;
  cell: ExtractedCell;
  flagged: boolean;
  labels: ExtractionGridLabels;
  onClose: () => void;
  onEdit?: () => void;
  onConfirm?: () => void;
}) {
  const pct = Math.round(cell.confidence * 100);
  const src = cell.source;
  const needle = src ? (src.highlight ?? cell.value) : "";
  const at = src && needle ? src.text.indexOf(needle) : -1;
  const done = cell.confirmed || cell.edited;

  return (
    <>
      <div className="mb-2 flex items-center gap-2 ps-1">
        <p className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium">
          {field.label}
        </p>
        <StatusPill
          tone={flagged ? "warning" : done ? "brand" : "neutral"}
          size="sm"
          className="font-mono tabular-nums"
        >
          {cell.edited ? labels.edited : labels.confidencePct(pct)}
        </StatusPill>
        <IconButton
          icon={X}
          iconWeight="bold"
          label={labels.close}
          onClick={onClose}
          className="-my-1 -me-1"
        />
      </div>

      <Inset className="px-3 py-2.5">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
          <span dir="ltr" className="truncate">
            {doc.name}
          </span>
          {src?.page !== undefined && (
            <span className="shrink-0">{labels.pageShort(src.page)}</span>
          )}
        </div>
        {src ? (
          <p className="text-[0.8125rem] leading-relaxed text-pretty text-muted-foreground">
            {at >= 0 ? (
              <>
                {src.text.slice(0, at)}
                <mark className="rounded-[5px] bg-brand/20 [box-decoration-break:clone] px-0.5 text-foreground">
                  {needle}
                </mark>
                {src.text.slice(at + needle.length)}
              </>
            ) : (
              src.text
            )}
          </p>
        ) : (
          <p className="text-[0.8125rem] text-muted-foreground">{labels.noSource}</p>
        )}
      </Inset>

      <div className="mt-3 flex items-end gap-2 ps-1">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
            {cell.edited ? labels.yourValue : labels.extracted}
          </p>
          <p
            dir={field.numeric ? "ltr" : undefined}
            className={cn(
              "truncate font-medium rtl:text-right",
              field.numeric && "tabular-nums",
            )}
          >
            {cell.value}
          </p>
        </div>
        {onEdit && (
          <Button variant="quiet" icon={PencilSimple} onClick={onEdit} className="px-3">
            {labels.edit}
          </Button>
        )}
        {onConfirm && (
          <Button
            variant="primary"
            icon={Check}
            iconWeight="bold"
            disabled={done}
            onClick={onConfirm}
          >
            {done ? labels.checked : labels.confirm}
          </Button>
        )}
      </div>
      {onConfirm && flagged && (
        <p className="mt-2.5 flex items-center gap-1.5 ps-1 text-[0.6875rem] text-muted-foreground @max-sm:hidden">
          <Kbd>↵</Kbd> {labels.kbdConfirm} · <Kbd>F2</Kbd> {labels.kbdEdit} ·{" "}
          <Kbd>Esc</Kbd> {labels.kbdClose}
        </p>
      )}
    </>
  );
}
