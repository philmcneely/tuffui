// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import { Check, Copy, ShareFat } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { EASE_OUT, enter } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type ReceiptLine = {
  id: string;
  /** What was bought: a tool name or a model call, e.g. `"web_search"`. */
  label: string;
  /** Times it ran, printed as `×14`. Omitted or 1 prints nothing. */
  qty?: number;
  /** Small second line, e.g. `"61.3k in · 6.8k out"`. */
  detail?: string;
  /** Cost in dollars. */
  cost: number;
};

export type RunReceiptStatus = "running" | "complete";

export type RunReceiptLabels = {
  receiptAria: (runId: string) => string;
  headerEyebrow: string;
  item: string;
  amount: string;
  lineItemsAria: string;
  printing: string;
  subtotal: string;
  tokensIn: string;
  tokensOut: string;
  cacheTokens: (compactTokens: string) => string;
  cacheDiscount: string;
  duration: string;
  total: string;
  running: string;
  passed: string;
  warnings: (count: number) => string;
  stampAria: (stampText: string) => string;
  copied: string;
  copyRunId: string;
  share: string;
  formatDuration: (ms: number) => string;
};

export type RunReceiptProps = {
  /** Printed under the barcode and encoded in it. */
  runId: string;
  /** The agent that ran, printed large in the header. */
  agent: string;
  /** What it was asked to do, one line under the agent. */
  task?: string;
  /** When the run started. Pass a string to print it as is (and match on the server). */
  date?: string | Date;
  lines: ReceiptLine[];
  tokensIn?: number;
  tokensOut?: number;
  /** Dollars saved by prompt caching, printed as a negative line and taken off the total. */
  cachedDiscount?: number;
  /** Tokens read from cache, printed next to the discount. */
  cachedTokens?: number;
  durationMs?: number;
  /**
   * `running` prints lines as they arrive and keeps a running total; `complete`
   * prints the summary, the stamp and the barcode.
   */
  status?: RunReceiptStatus;
  /** Warnings raised during the run. 0 stamps PASSED, more stamps "2 WARNINGS". */
  warnings?: number;
  /** Replaces the stamp text. */
  stamp?: string;
  /** Centered line at the very bottom. */
  note?: React.ReactNode;
  /** Shows the Copy run id button. Called after the id is on the clipboard. */
  onCopyRunId?: (runId: string) => void;
  /** Shows the Share button. */
  onShare?: (runId: string) => void;
  formatCost?: (dollars: number) => string;
  /** Total line. Defaults to two decimals. */
  formatTotal?: (dollars: number) => string;
  formatDate?: (date: Date) => string;
  /** Override UI strings for localization. */
  labels?: Partial<RunReceiptLabels>;
  /** Prints lines top to bottom on mount and rolls the total up from zero. */
  intro?: boolean;
  className?: string;
};

const usd = (digits: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const usd3 = usd(3);
const usd2 = usd(2);
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

const defaultCost = (n: number) => usd3.format(n);
const defaultTotal = (n: number) => usd2.format(n);
const defaultDate = (d: Date) => `${dateFormat.format(d)} UTC`;

function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, "0")}s`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

const defaultLabels: RunReceiptLabels = {
  receiptAria: (runId) => `Receipt for run ${runId}`,
  headerEyebrow: "Agent run receipt",
  item: "Item",
  amount: "Amount",
  lineItemsAria: "Line items",
  printing: "Printing…",
  subtotal: "Subtotal",
  tokensIn: "Tokens in",
  tokensOut: "Tokens out",
  cacheTokens: (compactTokens) => `Cache · ${compactTokens} tok`,
  cacheDiscount: "Cache discount",
  duration: "Duration",
  total: "Total",
  running: "Running",
  passed: "Passed",
  warnings: (n) => `${n} warning${n === 1 ? "" : "s"}`,
  stampAria: (stampText) => `Run ${stampText}`,
  copied: "Copied",
  copyRunId: "Copy run id",
  share: "Share",
  formatDuration,
};

/** FNV-1a, so the same run id always draws the same barcode. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Bars for a run id: guards at both ends, and three bars and three gaps per
 * character with widths of 1–3 modules taken from the character and the id's
 * hash. Not a scannable symbology, just a faithful fingerprint of the id.
 */
function barcode(id: string) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  const put = (w: number, gap: number) => {
    bars.push({ x, w });
    x += w + gap;
  };
  put(1, 1);
  put(1, 1);
  let seed = hash(id);
  for (let i = 0; i < id.length; i++) {
    seed = Math.imul(seed ^ (id.charCodeAt(i) * 2654435761), 0x45d9f3b) >>> 0;
    for (let k = 0; k < 3; k++) {
      const bits = (seed >>> (k * 4)) & 0xf;
      put(1 + (bits % 3), 1 + ((bits >> 2) % 3));
    }
  }
  put(1, 1);
  put(2, 0);
  return { bars, width: x };
}

/** One printed line: feeds out of the printer, then the ink settles. */
const printed = (delay: number, on: boolean) => ({
  initial: on ? { height: 0, opacity: 0 } : false,
  animate: { height: "auto", opacity: 1 },
  transition: {
    height: { duration: 0.22, delay, ease: EASE_OUT },
    opacity: { duration: 0.18, delay: delay + 0.05, ease: EASE_OUT },
  },
});

/**
 * A printed receipt for an agent run: what each step and tool cost, tokens,
 * the cache discount, the total and the duration, stamped PASSED or with its
 * warning count, and a barcode drawn from the run id. Lines print top to
 * bottom as they arrive; the total rolls with them.
 */
export function RunReceipt({
  runId,
  agent,
  task,
  date,
  lines,
  tokensIn,
  tokensOut,
  cachedDiscount = 0,
  cachedTokens,
  durationMs,
  status = "complete",
  warnings = 0,
  stamp,
  note,
  onCopyRunId,
  onShare,
  formatCost = defaultCost,
  formatTotal = defaultTotal,
  formatDate = defaultDate,
  labels: labelOverrides,
  intro = true,
  className,
}: RunReceiptProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const animateIn = intro && !reduce;
  const complete = status === "complete";

  // Lines present on mount print in a stagger; later ones print on arrival.
  const [mountCount] = useState(lines.length);
  const subtotal = lines.reduce((a, l) => a + l.cost, 0);
  const total = Math.max(0, subtotal - (complete ? cachedDiscount : 0));

  // The total starts at zero and rolls up once the first frame has painted.
  const [rolled, setRolled] = useState(!animateIn);
  useEffect(() => {
    if (rolled) return;
    const t = setTimeout(() => setRolled(true), 120);
    return () => clearTimeout(t);
  }, [rolled]);

  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(runId);
    } catch {
      // Clipboard can be blocked; the callback still runs.
    }
    onCopyRunId?.(runId);
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 1600);
  };

  const stampText = stamp ?? (warnings > 0 ? labels.warnings(warnings) : labels.passed);
  const printedDate =
    date === undefined ? null : typeof date === "string" ? date : formatDate(date);
  const { bars, width } = barcode(runId);
  // The summary waits for the intro lines when everything prints at once.
  const summaryDelay = animateIn ? Math.min(mountCount, 10) * 0.06 + 0.1 : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn("@container flex w-full max-w-[23rem] flex-col gap-3", className)}
      >
        <article
          aria-label={labels.receiptAria(runId)}
          className="relative rounded-t-2xl bg-surface px-5 pt-6 pb-9 font-mono text-[0.75rem] leading-[1.15rem] text-foreground @max-[20rem]:px-4"
          style={{
            // Torn bottom edge: 12px teeth, 6px deep. A mask, so no shadow is needed.
            maskImage:
              "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg)",
            maskSize: "12px 100%",
            maskPosition: "50% 0",
            WebkitMaskImage:
              "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg)",
            WebkitMaskSize: "12px 100%",
            WebkitMaskPosition: "50% 0",
          }}
        >
          <header className="text-center">
            <p className="text-[0.625rem] tracking-[0.3em] text-muted-foreground uppercase rtl:tracking-normal">
              {labels.headerEyebrow}
            </p>
            <h3 className="mt-2 text-[0.9375rem] leading-tight font-semibold tracking-tight">
              <span dir="ltr">{agent}</span>
            </h3>
            {task && (
              <p className="mx-auto mt-1 max-w-[17rem] text-pretty text-muted-foreground">
                {task}
              </p>
            )}
            {printedDate && (
              <p className="mt-1.5 text-[0.6875rem] text-muted-foreground tabular-nums">
                {printedDate}
              </p>
            )}
          </header>

          <Rule className="mt-4" />

          <div className="flex justify-between pt-2.5 pb-1 text-[0.625rem] tracking-[0.2em] text-muted-foreground uppercase rtl:tracking-normal">
            <span>{labels.item}</span>
            <span>{labels.amount}</span>
          </div>

          <ul aria-label={labels.lineItemsAria}>
            <AnimatePresence initial={animateIn}>
              {lines.map((line, i) => (
                <motion.li
                  key={line.id}
                  {...printed(i < mountCount ? Math.min(i, 10) * 0.06 : 0, true)}
                  className="overflow-hidden"
                >
                  <div className="flex items-baseline gap-2 py-[3px]">
                    <span className="min-w-0 flex-1 truncate">{line.label}</span>
                    {line.qty !== undefined && line.qty > 1 && (
                      <span
                        dir="ltr"
                        className="shrink-0 text-muted-foreground tabular-nums"
                      >
                        ×{line.qty}
                      </span>
                    )}
                    <span dir="ltr" className="w-[4.5rem] shrink-0 text-end tabular-nums">
                      {formatCost(line.cost)}
                    </span>
                  </div>
                  {line.detail && (
                    <p className="-mt-0.5 truncate ps-3 pb-[3px] text-[0.6875rem] text-muted-foreground">
                      {line.detail}
                    </p>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <AnimatePresence initial={false}>
            {!complete && (
              <motion.p
                key="printing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: enter }}
                exit={{ opacity: 0, height: 0, transition: { duration: 0.14 } }}
                className="flex items-center gap-2 overflow-hidden py-1 text-muted-foreground"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 animate-pulse rounded-full bg-brand motion-reduce:animate-none"
                />
                {labels.printing}
              </motion.p>
            )}
          </AnimatePresence>

          <Rule className="mt-2.5" />

          <AnimatePresence initial={animateIn}>
            {complete && (
              <motion.dl
                key="summary"
                {...printed(summaryDelay, true)}
                className="overflow-hidden"
              >
                <div className="flex flex-col gap-[3px] pt-2.5">
                  <Row label={labels.subtotal}>{formatCost(subtotal)}</Row>
                  {tokensIn !== undefined && (
                    <Row label={labels.tokensIn}>{tokensIn.toLocaleString("en-US")}</Row>
                  )}
                  {tokensOut !== undefined && (
                    <Row label={labels.tokensOut}>
                      {tokensOut.toLocaleString("en-US")}
                    </Row>
                  )}
                  {cachedDiscount > 0 && (
                    <Row
                      label={
                        cachedTokens
                          ? labels.cacheTokens(compact(cachedTokens))
                          : labels.cacheDiscount
                      }
                      className="text-brand"
                    >
                      −{formatCost(cachedDiscount)}
                    </Row>
                  )}
                  {durationMs !== undefined && (
                    <Row label={labels.duration}>{labels.formatDuration(durationMs)}</Row>
                  )}
                </div>
              </motion.dl>
            )}
          </AnimatePresence>

          <div className="relative mt-3">
            <div className="flex items-baseline justify-between gap-3 rounded-lg bg-foreground/[0.05] px-3 py-2.5">
              <span className="text-[0.6875rem] tracking-[0.2em] uppercase rtl:tracking-normal">
                {complete ? labels.total : labels.running}
              </span>
              <span
                dir="ltr"
                className="text-[1.375rem] leading-none font-semibold tracking-tight"
              >
                <RollingNumber value={rolled ? total : 0} format={formatTotal} />
              </span>
            </div>

            <AnimatePresence>
              {complete && (
                <motion.div
                  key="stamp"
                  aria-label={labels.stampAria(stampText)}
                  role="img"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.35 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.14 } }}
                  transition={{
                    duration: 0.18,
                    delay: summaryDelay + 0.32,
                    ease: [0.32, 0, 0.67, 0],
                  }}
                  className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 -rotate-[8deg]"
                >
                  <span
                    className={cn(
                      "block rounded-md px-3 py-1 text-[0.9375rem] font-bold tracking-[0.22em] whitespace-nowrap uppercase rtl:tracking-normal",
                      warnings > 0
                        ? "bg-warning/15 text-warning"
                        : "bg-positive/15 text-positive",
                    )}
                    style={{ maskImage: INK, WebkitMaskImage: INK, maskSize: "120px" }}
                  >
                    {stampText}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence initial={animateIn}>
            {complete && (
              <motion.div
                key="barcode"
                dir="ltr"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, delay: summaryDelay + 0.2 }}
                className="mt-5 flex flex-col items-center gap-1.5"
              >
                <motion.svg
                  viewBox={`0 0 ${width} 40`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  initial={animateIn ? { clipPath: "inset(0 100% 0 0)" } : false}
                  animate={{ clipPath: "inset(0 0% 0 0)" }}
                  transition={{
                    duration: 0.5,
                    delay: summaryDelay + 0.2,
                    ease: EASE_OUT,
                  }}
                  className="h-10 w-full max-w-[16rem] fill-foreground/85"
                >
                  {bars.map((b) => (
                    <rect key={b.x} x={b.x} width={b.w} height={40} />
                  ))}
                </motion.svg>
                <p className="text-[0.6875rem] tracking-[0.18em] text-muted-foreground">
                  {runId}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {note && complete && (
            <p className="mt-4 text-center text-[0.6875rem] tracking-[0.12em] text-muted-foreground uppercase rtl:tracking-normal">
              {note}
            </p>
          )}
        </article>

        {(onCopyRunId || onShare) && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {onCopyRunId && (
              <Button icon={copied ? Check : Copy} iconWeight="bold" onClick={copy}>
                <span aria-live="polite">
                  {copied ? labels.copied : labels.copyRunId}
                </span>
              </Button>
            )}
            {onShare && (
              <Button icon={ShareFat} onClick={() => onShare(runId)}>
                {labels.share}
              </Button>
            )}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

/** Ink texture for the stamp: speckled turbulence, thresholded so gaps read as worn ink. */
const INK = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.05'/></filter><rect width='120' height='120' filter='url(#n)'/></svg>",
)}")`;

function compact(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k` : String(n);
}

/** Dashed rule, like the perforation between receipt sections. */
function Rule({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "h-px bg-[linear-gradient(to_right,var(--color-foreground)_50%,transparent_0)] bg-[length:6px_1px] opacity-25",
        className,
      )}
    />
  );
}

function Row({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <dt className={cn(!className && "text-muted-foreground")}>{label}</dt>
      <dd dir="ltr" className="text-end tabular-nums">
        {children}
      </dd>
    </div>
  );
}
