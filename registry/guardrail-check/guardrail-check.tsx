// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowCounterClockwise,
  CheckCircle,
  Eye,
  EyeSlash,
  ShieldCheck,
  Warning,
  XCircle,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type GuardrailSeverity = "warning" | "critical";

export type GuardrailFinding = {
  id: string;
  /** Matches `GuardrailRuleCheck.id` so clicking a rule focuses its span. */
  ruleId: string;
  label: string;
  severity: GuardrailSeverity;
  /** Start character offset in `content`. */
  start: number;
  /** End character offset in `content` (exclusive). */
  end: number;
  /** Text substituted in Redacted view, e.g. `"[API_KEY_REDACTED]"`. */
  replacement: string;
  /** Short explanation shown when the span is selected. */
  reason?: string;
  /** 0..1 classifier confidence. */
  confidence?: number;
};

export type GuardrailCheckStatus = "checking" | "passed" | "flagged" | "blocked";

export type GuardrailRuleCheck = {
  id: string;
  name: string;
  status: GuardrailCheckStatus;
  latencyMs?: number;
  detail?: string;
};

export type GuardrailDecision = "allowed_redacted" | "allowed_original" | "blocked";

export type GuardrailCheckLabels = {
  scanning: string;
  passed: string;
  flagged: (count: number) => string;
  blocked: string;
  promptPayload: string;
  assistantOutput: string;
  redacted: string;
  original: string;
  policyChecks: string;
  msTotal: string;
  checking: string;
  confidence: (percent: number) => string;
  redactionsReady: (count: number) => string;
  block: string;
  allowOriginal: string;
  allowRedacted: string;
  undo: string;
  allowedRedactedPill: string;
  allowedOriginalPill: string;
  blockedPill: string;
  deliveredRedacted: (count: number) => string;
  deliveredOriginal: string;
  withheld: string;
};

const defaultLabels: GuardrailCheckLabels = {
  scanning: "Scanning",
  passed: "Passed",
  flagged: (n) => `${n} flagged`,
  blocked: "Blocked",
  promptPayload: "Prompt payload",
  assistantOutput: "Assistant output",
  redacted: "Redacted",
  original: "Original",
  policyChecks: "Policy checks",
  msTotal: "ms total",
  checking: "Checking…",
  confidence: (pct) => `${pct}% confidence`,
  redactionsReady: (n) => `${n} ${n === 1 ? "redaction" : "redactions"} ready`,
  block: "Block",
  allowOriginal: "Allow original",
  allowRedacted: "Allow redacted",
  undo: "Undo",
  allowedRedactedPill: "Allowed with redactions",
  allowedOriginalPill: "Allowed original payload",
  blockedPill: "Blocked before delivery",
  deliveredRedacted: (n) =>
    `Delivered with ${n} ${n === 1 ? "redaction" : "redactions"}.`,
  deliveredOriginal: "Override recorded — original payload delivered.",
  withheld: "Response withheld and logged for review.",
};

export type GuardrailCheckProps = {
  /** Text or tool payload being scanned. */
  content: string;
  /** Spans flagged inside `content`. */
  findings: GuardrailFinding[];
  /** Individual policy checks run on the payload. */
  checks: GuardrailRuleCheck[];
  /** Overall scan status. Derived from `checks` when omitted. */
  status?: "scanning" | "passed" | "flagged" | "blocked";
  /** Label for the preview header: `"input"` or `"output"`. */
  direction?: "input" | "output";
  /** Controlled view mode for the payload preview. */
  view?: "redacted" | "original";
  defaultView?: "redacted" | "original";
  onViewChange?: (view: "redacted" | "original") => void;
  /** Controlled resolution after the user acts on a flagged payload. */
  decision?: GuardrailDecision | null;
  defaultDecision?: GuardrailDecision | null;
  onDecision?: (decision: GuardrailDecision | null) => void;
  /** Override UI strings for localization. */
  labels?: Partial<GuardrailCheckLabels>;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  className?: string;
};

type TextSegment =
  | { kind: "text"; text: string; key: string }
  | { kind: "finding"; finding: GuardrailFinding; text: string; key: string };

function splitContent(content: string, findings: GuardrailFinding[]): TextSegment[] {
  const sorted = [...findings]
    .filter((f) => f.start >= 0 && f.end > f.start && f.end <= content.length)
    .sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const finding of sorted) {
    if (finding.start < cursor) continue;
    if (finding.start > cursor) {
      segments.push({
        kind: "text",
        text: content.slice(cursor, finding.start),
        key: `t-${cursor}`,
      });
    }
    segments.push({
      kind: "finding",
      finding,
      text: content.slice(finding.start, finding.end),
      key: finding.id,
    });
    cursor = finding.end;
  }

  if (cursor < content.length) {
    segments.push({
      kind: "text",
      text: content.slice(cursor),
      key: `t-${cursor}`,
    });
  }

  return segments;
}

function deriveStatus(
  checks: GuardrailRuleCheck[],
  findings: GuardrailFinding[],
): "scanning" | "passed" | "flagged" | "blocked" {
  if (checks.some((c) => c.status === "checking")) return "scanning";
  if (checks.some((c) => c.status === "blocked")) return "blocked";
  if (checks.some((c) => c.status === "flagged") || findings.length > 0) return "flagged";
  return "passed";
}

/**
 * Live safety and policy gate for an agent prompt or response. Streams policy
 * checks, highlights flagged spans inline, toggles between Redacted and Original
 * views, and lets the user allow redacted, allow original, or block with undo.
 */
export function GuardrailCheck({
  content,
  findings,
  checks,
  status: statusProp,
  direction = "output",
  view: viewProp,
  defaultView = "redacted",
  onViewChange,
  decision: decisionProp,
  defaultDecision = null,
  onDecision,
  labels: labelOverrides,
  icon = ShieldCheck,
  title = "Guardrail check",
  subtitle,
  className,
}: GuardrailCheckProps) {
  const labels = { ...defaultLabels, ...labelOverrides };

  const [innerView, setInnerView] = useState<"redacted" | "original">(defaultView);
  const view = viewProp ?? innerView;
  const setView = (next: "redacted" | "original") => {
    if (viewProp === undefined) setInnerView(next);
    onViewChange?.(next);
  };

  const [innerDecision, setInnerDecision] = useState<GuardrailDecision | null>(
    defaultDecision,
  );
  const decision = decisionProp !== undefined ? decisionProp : innerDecision;
  const setDecision = (next: GuardrailDecision | null) => {
    if (decisionProp === undefined) setInnerDecision(next);
    onDecision?.(next);
  };

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const status = statusProp ?? deriveStatus(checks, findings);
  const segments = useMemo(() => splitContent(content, findings), [content, findings]);
  const selectedFinding = useMemo(
    () => findings.find((f) => f.id === selectedId) ?? null,
    [findings, selectedId],
  );

  const totalLatency = useMemo(
    () => checks.reduce((sum, c) => sum + (c.latencyMs ?? 0), 0),
    [checks],
  );

  const pill: { tone: StatusTone; label: string; icon?: Icon } = decision
    ? decision === "allowed_redacted"
      ? { tone: "positive", label: labels.allowedRedactedPill, icon: CheckCircle }
      : decision === "allowed_original"
        ? { tone: "warning", label: labels.allowedOriginalPill, icon: Warning }
        : { tone: "negative", label: labels.blockedPill, icon: XCircle }
    : status === "scanning"
      ? { tone: "brand", label: labels.scanning }
      : status === "passed"
        ? { tone: "positive", label: labels.passed, icon: CheckCircle }
        : status === "blocked"
          ? { tone: "negative", label: labels.blocked, icon: XCircle }
          : { tone: "warning", label: labels.flagged(findings.length), icon: Warning };

  const needsAction =
    (status === "flagged" || status === "blocked") && findings.length > 0;
  const redacted = view === "redacted" && status !== "scanning";

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle}
          aside={
            <StatusPill tone={pill.tone} size="sm" icon={pill.icon}>
              {status === "scanning" && !decision && (
                <span
                  aria-hidden="true"
                  className="size-1.5 animate-pulse rounded-full bg-current motion-reduce:animate-none"
                />
              )}
              {pill.label}
            </StatusPill>
          }
        />

        <Panel className="p-4 @max-sm:p-3">
          {/* Preview header + Redacted / Original switch */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[0.625rem] tracking-[0.08em] text-muted-foreground uppercase">
              {direction === "input" ? labels.promptPayload : labels.assistantOutput}
            </span>
            {findings.length > 0 && (
              <Segmented
                label={labels.assistantOutput}
                size="sm"
                value={view}
                onValueChange={(next) => setView(next as "redacted" | "original")}
                options={[
                  {
                    value: "redacted",
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <EyeSlash weight="bold" className="size-3" aria-hidden="true" />
                        {labels.redacted}
                      </span>
                    ),
                  },
                  {
                    value: "original",
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <Eye weight="bold" className="size-3" aria-hidden="true" />
                        {labels.original}
                      </span>
                    ),
                  },
                ]}
              />
            )}
          </div>

          {/* Highlighted payload preview */}
          <Inset className="p-3.5 font-mono text-[0.8125rem] leading-relaxed break-words whitespace-pre-wrap">
            {segments.map((seg) => {
              if (seg.kind === "text") {
                return <span key={seg.key}>{seg.text}</span>;
              }
              const { finding } = seg;
              const active = selectedId === finding.id;
              const critical = finding.severity === "critical";

              return (
                <button
                  key={seg.key}
                  type="button"
                  dir="ltr"
                  onClick={() => setSelectedId(active ? null : finding.id)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-baseline rounded-md px-1.5 py-0.5 align-baseline font-mono text-[0.75rem] font-medium transition-[background-color,color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98]",
                    redacted
                      ? active
                        ? "bg-foreground text-background"
                        : "bg-foreground/[0.1] text-foreground hover:bg-foreground/[0.16]"
                      : critical
                        ? active
                          ? "bg-negative text-white"
                          : "bg-negative/15 text-negative hover:bg-negative/25"
                        : active
                          ? "bg-warning text-white"
                          : "bg-warning/15 text-warning hover:bg-warning/25",
                  )}
                >
                  {redacted ? finding.replacement : seg.text}
                </button>
              );
            })}
          </Inset>

          {/* Selected finding detail */}
          <AnimatePresence initial={false}>
            {selectedFinding && (
              <motion.div
                key={selectedFinding.id}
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
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-foreground/[0.04] px-3 py-2.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          selectedFinding.severity === "critical"
                            ? "bg-negative"
                            : "bg-warning",
                        )}
                      />
                      <span className="font-medium text-foreground">
                        {selectedFinding.label}
                      </span>
                      {selectedFinding.confidence !== undefined && (
                        <span className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                          {labels.confidence(
                            Math.round(selectedFinding.confidence * 100),
                          )}
                        </span>
                      )}
                    </div>
                    {selectedFinding.reason && (
                      <p className="mt-0.5 text-muted-foreground">
                        {selectedFinding.reason}
                      </p>
                    )}
                  </div>
                  <span
                    dir="ltr"
                    className="rounded-md bg-foreground/[0.06] px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground"
                  >
                    {selectedFinding.replacement}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Policy checks */}
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[0.625rem] tracking-[0.08em] text-muted-foreground uppercase">
                {labels.policyChecks}
              </span>
              {totalLatency > 0 && (
                <span className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
                  <RollingNumber value={totalLatency} />
                  {labels.msTotal}
                </span>
              )}
            </div>

            <ul aria-label={labels.policyChecks} className="space-y-1">
              {checks.map((check) => {
                const matchingFinding = findings.find((f) => f.ruleId === check.id);
                const interactive = !!matchingFinding;
                const active = matchingFinding && selectedId === matchingFinding.id;

                return (
                  <li key={check.id}>
                    <button
                      type="button"
                      disabled={!interactive}
                      onClick={() =>
                        matchingFinding &&
                        setSelectedId(active ? null : matchingFinding.id)
                      }
                      className={cn(
                        "flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-start text-[0.8125rem] transition-colors duration-150 disabled:cursor-default",
                        interactive && "hover:bg-foreground/[0.04]",
                        active && "bg-foreground/[0.06]",
                      )}
                    >
                      <CheckGlyph status={check.status} />
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-foreground">{check.name}</span>
                        {check.detail && (
                          <span className="ms-2 text-xs text-muted-foreground">
                            {check.detail}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                        {check.status === "checking" ? (
                          <span className="text-brand">{labels.checking}</span>
                        ) : (
                          check.latencyMs !== undefined && (
                            <span dir="ltr">{check.latencyMs}ms</span>
                          )
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </Panel>

        {/* Action / Resolution footer */}
        <AnimatePresence mode="wait" initial={false}>
          {decision ? (
            <motion.div
              key="resolved"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: enter }}
              exit={{ opacity: 0, y: -4, transition: exit }}
              className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-1.5 text-xs"
            >
              <span className="text-muted-foreground">
                {decision === "allowed_redacted"
                  ? labels.deliveredRedacted(findings.length)
                  : decision === "allowed_original"
                    ? labels.deliveredOriginal
                    : labels.withheld}
              </span>
              <Button
                variant="quiet"
                size="sm"
                icon={ArrowCounterClockwise}
                iconWeight="bold"
                onClick={() => setDecision(null)}
              >
                {labels.undo}
              </Button>
            </motion.div>
          ) : needsAction ? (
            <motion.div
              key="actions"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: enter }}
              exit={{ opacity: 0, y: -4, transition: exit }}
              className="flex flex-wrap items-center justify-between gap-2 px-2 pt-2.5 pb-1"
            >
              <span className="ps-1.5 text-xs text-muted-foreground tabular-nums">
                {labels.redactionsReady(findings.length)}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button variant="danger" size="sm" onClick={() => setDecision("blocked")}>
                  {labels.block}
                </Button>
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => setDecision("allowed_original")}
                >
                  {labels.allowOriginal}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setView("redacted");
                    setDecision("allowed_redacted");
                  }}
                >
                  {labels.allowRedacted}
                </Button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <p role="status" aria-live="polite" className="sr-only">
          {pill.label}
        </p>
      </Shell>
    </MotionConfig>
  );
}

function CheckGlyph({ status }: { status: GuardrailCheckStatus }) {
  if (status === "checking") {
    return (
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center"
      >
        <span className="size-2 animate-pulse rounded-full bg-brand motion-reduce:animate-none" />
      </span>
    );
  }
  if (status === "passed") {
    return (
      <CheckCircle
        weight="fill"
        aria-hidden="true"
        className="size-4 shrink-0 text-positive"
      />
    );
  }
  if (status === "blocked") {
    return (
      <XCircle
        weight="fill"
        aria-hidden="true"
        className="size-4 shrink-0 text-negative"
      />
    );
  }
  return (
    <Warning weight="fill" aria-hidden="true" className="size-4 shrink-0 text-warning" />
  );
}
