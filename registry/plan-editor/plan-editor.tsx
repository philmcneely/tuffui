// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  Check,
  CheckCircle,
  CircleNotch,
  DotsSixVertical,
  HandPalm,
  Lightning,
  ListChecks,
  MinusCircle,
  Play,
  Plus,
  Sparkle,
  Stop,
  XCircle,
  type Icon,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  MotionConfig,
  Reorder,
  motion,
  useDragControls,
  useReducedMotion,
} from "motion/react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Checkbox } from "@/components/ui/choice-controls";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type PlanStepMode = "auto" | "ask";

export type PlanStepStatus = "pending" | "running" | "waiting" | "done" | "failed";

export type PlanToolCall = {
  id: string;
  /** Tool name, e.g. "read_file". */
  name: string;
  /** Argument or target, e.g. "services/billing/webhooks.ts". */
  detail?: string;
  status: "running" | "done" | "failed";
  durationMs?: number;
};

export type PlanStep = {
  id: string;
  text: string;
  /** Off steps are left out of the totals and skipped when the plan runs. */
  enabled?: boolean;
  /** `ask` stops before the step and waits for approval. */
  mode?: PlanStepMode;
  /** The agent's estimate, before running. */
  estimate: { seconds: number; tokens: number };
  /** While running. Left out, the step is pending. */
  status?: PlanStepStatus;
  tools?: PlanToolCall[];
  /** Actuals, while running and after. */
  elapsedMs?: number;
  tokens?: number;
};

export type PlanPhase = "editing" | "running" | "done";

export type PlanEditorLabels = {
  done: string;
  draft: string;
  subtitleEditing: string;
  subtitleRunning: string;
  planStepsAria: string;
  addStep: string;
  stepsUnit: (count: number) => string;
  stepsIn: (count: number) => string;
  stepPrefix: string;
  stepOfTotal: (total: number) => string;
  tokens: string;
  runPlan: string;
  stop: string;
  movedAnnouncement: (text: string, index: number, total: number) => string;
  newStepFallback: string;
  thisStepFallback: string;
  reorderAria: (text: string, index: number, total: number) => string;
  includeAria: (text: string) => string;
  stepPlaceholder: string;
  stepTextAria: string;
  editAria: (text: string) => string;
  askBeforeAria: (text: string) => string;
  askFirst: string;
  auto: string;
  toolCount: (count: number) => string;
  waitingForGoAhead: string;
  skip: string;
  approve: string;
  statusRunning: string;
  statusWaiting: string;
  statusDone: string;
  statusFailed: string;
  statusSkipped: string;
  statusPending: string;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const defaultLabels: PlanEditorLabels = {
  done: "Done",
  draft: "Draft",
  subtitleEditing: "Review before the agent starts",
  subtitleRunning: "Running the plan",
  planStepsAria: "Plan steps",
  addStep: "Add step",
  stepsUnit: (n) => (n === 1 ? "step" : "steps"),
  stepsIn: (n) => `${plural(n, "step")} in`,
  stepPrefix: "Step",
  stepOfTotal: (total) => `of ${total}`,
  tokens: "tokens",
  runPlan: "Run plan",
  stop: "Stop",
  movedAnnouncement: (text, index, total) =>
    `${text} moved to step ${index} of ${total}.`,
  newStepFallback: "new step",
  thisStepFallback: "this step",
  reorderAria: (text, index, total) =>
    `Reorder “${text}”, step ${index} of ${total}. Use arrow keys to move.`,
  includeAria: (text) => `Include “${text}”`,
  stepPlaceholder: "Describe the step",
  stepTextAria: "Step text",
  editAria: (text) => `Edit “${text}”`,
  askBeforeAria: (text) => `Ask before “${text}”`,
  askFirst: "Ask first",
  auto: "Auto",
  toolCount: (n) => plural(n, "tool"),
  waitingForGoAhead: "Waiting for your go-ahead.",
  skip: "Skip",
  approve: "Approve",
  statusRunning: "Running",
  statusWaiting: "Waiting for approval",
  statusDone: "Done",
  statusFailed: "Failed",
  statusSkipped: "Skipped",
  statusPending: "Pending",
};

export type PlanEditorProps = {
  steps?: PlanStep[];
  defaultSteps?: PlanStep[];
  /** Called on every edit: toggle, reorder, mode, text, new step. */
  onStepsChange?: (steps: PlanStep[]) => void;
  /** `editing` rows can be changed; `running` and `done` show progress in the same rows. */
  phase?: PlanPhase;
  /** Shows Run plan. Gets the steps that are on, in order. */
  onRun?: (steps: PlanStep[]) => void;
  /** Shows Stop while running. */
  onStop?: () => void;
  /** Shows Approve on a step that is `waiting`. */
  onApprove?: (stepId: string) => void;
  /** Shows Skip on a step that is `waiting`. */
  onSkip?: (stepId: string) => void;
  /** Agent line above the steps. */
  note?: React.ReactNode;
  /** Estimate given to a step added by hand. */
  newStepEstimate?: { seconds: number; tokens: number };
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  formatTokens?: (tokens: number) => string;
  /** Formats an estimate in seconds, e.g. "~2 min". */
  formatEstimate?: (seconds: number) => string;
  /** Formats actual time in ms, e.g. "1m 04s". */
  formatElapsed?: (ms: number) => string;
  /** Override UI strings for localization. */
  labels?: Partial<PlanEditorLabels>;
  className?: string;
};

const defaultTokens = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n));
const defaultEstimate = (s: number) =>
  s < 60 ? `~${Math.round(s / 5) * 5 || 5}s` : `~${Math.round(s / 60)} min`;
const defaultElapsed = (ms: number) => {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
};

const isOn = (s: PlanStep) => s.enabled !== false;

/**
 * The agent's plan before it runs: drag steps into order, switch steps off,
 * edit their text, add steps and choose which ones ask first. Totals update as
 * you edit. Run plan turns the same rows into live progress, with each step's
 * tool calls nested under it.
 */
export function PlanEditor({
  steps: stepsProp,
  defaultSteps = [],
  onStepsChange,
  phase = "editing",
  onRun,
  onStop,
  onApprove,
  onSkip,
  note,
  newStepEstimate = { seconds: 20, tokens: 2000 },
  icon = ListChecks,
  title = "Plan",
  subtitle,
  formatTokens = defaultTokens,
  formatEstimate = defaultEstimate,
  formatElapsed = defaultElapsed,
  labels: labelOverrides,
  className,
}: PlanEditorProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const [inner, setInner] = useState(defaultSteps);
  const steps = stepsProp ?? inner;
  const setSteps = (next: PlanStep[]) => {
    if (!stepsProp) setInner(next);
    onStepsChange?.(next);
  };
  const update = (id: string, patch: Partial<PlanStep>) =>
    setSteps(steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const editing = phase === "editing";
  const on = steps.filter(isOn);
  const estSeconds = on.reduce((a, s) => a + s.estimate.seconds, 0);
  const estTokens = on.reduce((a, s) => a + s.estimate.tokens, 0);

  const doneCount = on.filter((s) => s.status === "done").length;
  const current = on.findIndex((s) => s.status === "running" || s.status === "waiting");
  const elapsed = on.reduce((a, s) => a + (s.elapsedMs ?? 0), 0);
  const usedTokens = on.reduce((a, s) => a + (s.tokens ?? 0), 0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const counter = useRef(0);
  const listRef = useRef<HTMLUListElement>(null);

  const move = (id: string, by: number) => {
    const i = steps.findIndex((s) => s.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    setSteps(next);
    setAnnounce(labels.movedAnnouncement(steps[i].text, j + 1, steps.length));
    // Keep focus on the moved step's handle.
    requestAnimationFrame(() =>
      listRef.current
        ?.querySelector<HTMLButtonElement>(`[data-handle="${CSS.escape(id)}"]`)
        ?.focus(),
    );
  };

  const addStep = () => {
    counter.current += 1;
    const id = `new-${counter.current}`;
    setSteps([...steps, { id, text: "", estimate: newStepEstimate, mode: "auto" }]);
    setEditingId(id);
  };

  const commitText = (id: string, text: string) => {
    setEditingId(null);
    const t = text.trim();
    if (!t) {
      const step = steps.find((s) => s.id === id);
      if (step && !step.text) setSteps(steps.filter((s) => s.id !== id));
      return;
    }
    update(id, { text: t });
  };

  const pill =
    phase === "done" ? (
      <StatusPill tone="positive" size="sm" icon={CheckCircle}>
        {labels.done}
      </StatusPill>
    ) : phase === "running" ? (
      <StatusPill tone="brand" size="sm" className="font-mono tabular-nums">
        <span dir="ltr">
          <RollingNumber value={`${Math.min(doneCount + 1, on.length)}/${on.length}`} />
        </span>
      </StatusPill>
    ) : (
      <StatusPill tone="neutral" size="sm">
        {labels.draft}
      </StatusPill>
    );

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-2xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={
            subtitle ?? (editing ? labels.subtitleEditing : labels.subtitleRunning)
          }
          aside={pill}
        />

        <Panel className="p-1.5">
          {note && (
            <div className="flex items-start gap-2 px-2.5 pt-2 pb-2.5 text-[0.8125rem]">
              <Sparkle
                weight="fill"
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-brand"
              />
              <div aria-live="polite" className="relative min-w-0 flex-1">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.p
                    key={typeof note === "string" ? note : phase}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: enter }}
                    exit={{ opacity: 0, y: -6, transition: exit }}
                    className="text-pretty"
                  >
                    {note}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          )}

          <Reorder.Group
            ref={listRef}
            axis="y"
            values={steps}
            onReorder={setSteps}
            aria-label={labels.planStepsAria}
            className="flex flex-col gap-0.5"
          >
            {steps.map((step) => (
              <Row
                key={step.id}
                step={step}
                number={on.indexOf(step) + 1}
                total={steps.length}
                index={steps.indexOf(step)}
                phase={phase}
                editingText={editingId === step.id}
                onStartEdit={() => setEditingId(step.id)}
                onCommit={(t) => commitText(step.id, t)}
                onCancel={() => {
                  setEditingId(null);
                  if (!step.text) setSteps(steps.filter((s) => s.id !== step.id));
                }}
                onToggle={(v) => update(step.id, { enabled: v })}
                onMode={(m) => update(step.id, { mode: m })}
                onMove={(by) => move(step.id, by)}
                onApprove={onApprove}
                onSkip={onSkip}
                formatTokens={formatTokens}
                formatEstimate={formatEstimate}
                formatElapsed={formatElapsed}
                labels={labels}
                reduce={!!reduce}
              />
            ))}
          </Reorder.Group>

          <AnimatePresence initial={false}>
            {editing && (
              <motion.div
                key="add"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: exit }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <button
                  type="button"
                  onClick={addStep}
                  className="mt-0.5 flex h-9 w-full items-center gap-3 rounded-xl px-2.5 text-[0.8125rem] text-muted-foreground transition-colors duration-150 outline-none hover:bg-foreground/[0.04] hover:text-foreground focus-visible:bg-foreground/[0.06] focus-visible:text-foreground"
                >
                  <span className="flex w-[2.875rem] shrink-0 justify-end pe-0.5">
                    <Plus weight="bold" aria-hidden="true" className="size-3.5" />
                  </span>
                  {labels.addStep}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <p aria-live="polite" className="sr-only">
            {announce}
          </p>
        </Panel>

        {/* Footer: live totals while editing, progress while running. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ps-3 pe-1 pt-2 pb-0.5">
          <p className="flex flex-wrap items-center gap-x-1 font-mono text-[0.6875rem] text-muted-foreground tabular-nums">
            {editing ? (
              <>
                <RollingNumber value={on.length} />
                <span>{labels.stepsUnit(on.length)} ·</span>
                <span dir="ltr">
                  <RollingNumber value={formatEstimate(estSeconds)} />
                </span>
                <span>·</span>
                <span dir="ltr">
                  <RollingNumber value={`~${formatTokens(estTokens)}`} />
                </span>
                <span>{labels.tokens}</span>
              </>
            ) : (
              <>
                {phase === "done" ? (
                  <span>{labels.stepsIn(doneCount)}</span>
                ) : (
                  <>
                    <span>{labels.stepPrefix}</span>
                    <RollingNumber value={Math.max(1, current + 1)} />
                    <span>{labels.stepOfTotal(on.length)} ·</span>
                  </>
                )}
                <span dir="ltr">
                  <RollingNumber value={formatElapsed(elapsed)} />
                </span>
                <span>·</span>
                <span dir="ltr">
                  <RollingNumber value={formatTokens(usedTokens)} />
                </span>
                <span>{labels.tokens}</span>
              </>
            )}
          </p>
          <div className="flex items-center gap-2 @max-sm:w-full @max-sm:justify-end">
            {editing && onRun && (
              <Button
                variant="primary"
                icon={Play}
                disabled={!on.length || editingId !== null}
                onClick={() => onRun(on)}
                className="@max-sm:flex-1"
              >
                {labels.runPlan}
              </Button>
            )}
            {phase === "running" && onStop && (
              <Button variant="secondary" icon={Stop} onClick={onStop}>
                {labels.stop}
              </Button>
            )}
          </div>
        </div>
      </Shell>
    </MotionConfig>
  );
}

function Row({
  step,
  number,
  total,
  index,
  phase,
  editingText,
  onStartEdit,
  onCommit,
  onCancel,
  onToggle,
  onMode,
  onMove,
  onApprove,
  onSkip,
  formatTokens,
  formatEstimate,
  formatElapsed,
  labels,
  reduce,
}: {
  step: PlanStep;
  number: number;
  total: number;
  index: number;
  phase: PlanPhase;
  editingText: boolean;
  onStartEdit: () => void;
  onCommit: (text: string) => void;
  onCancel: () => void;
  onToggle: (on: boolean) => void;
  onMode: (mode: PlanStepMode) => void;
  onMove: (by: number) => void;
  onApprove?: (id: string) => void;
  onSkip?: (id: string) => void;
  formatTokens: (n: number) => string;
  formatEstimate: (s: number) => string;
  formatElapsed: (ms: number) => string;
  labels: PlanEditorLabels;
  reduce: boolean;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const editing = phase === "editing";
  const enabled = isOn(step);
  const status: PlanStepStatus | "skipped" = !enabled
    ? "skipped"
    : (step.status ?? "pending");
  const mode = step.mode ?? "auto";
  const active = !editing && (status === "running" || status === "waiting");
  const toolCount = step.tools?.length ?? 0;
  // Tool calls open while the step runs and fold into a count once it's done.
  const showTools = active && enabled && toolCount > 0;
  const actual = status === "running" || status === "done" || status === "failed";

  return (
    <Reorder.Item
      value={step}
      dragListener={false}
      dragControls={controls}
      drag={editing ? "y" : false}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      layout="position"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: exit }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      whileDrag={{ scale: 1.015 }}
      className={cn(
        "group/row relative rounded-xl px-2.5 py-2 transition-colors duration-150",
        dragging
          ? "z-10 bg-surface-raised"
          : active
            ? "bg-foreground/[0.05]"
            : "hover:bg-foreground/[0.03]",
      )}
    >
      <div className="flex items-start gap-3">
        {/* Left slot: handle and checkbox while editing, number and status while running. */}
        <div className="relative flex h-6 w-[2.875rem] shrink-0 items-center">
          <AnimatePresence initial={false} mode="popLayout">
            {editing ? (
              <motion.div
                key="edit"
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0, transition: enter }}
                exit={{ opacity: 0, x: -4, transition: exit }}
                className="flex items-center gap-1"
              >
                <button
                  type="button"
                  data-handle={step.id}
                  aria-label={labels.reorderAria(
                    step.text || labels.newStepFallback,
                    index + 1,
                    total,
                  )}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    controls.start(e);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      e.preventDefault();
                      onMove(e.key === "ArrowUp" ? -1 : 1);
                    }
                  }}
                  className="flex h-6 w-5 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground/60 transition-colors duration-150 outline-none hover:text-foreground focus-visible:bg-foreground/[0.08] focus-visible:text-foreground active:cursor-grabbing"
                >
                  <DotsSixVertical weight="bold" aria-hidden="true" className="size-4" />
                </button>
                <Checkbox
                  checked={enabled}
                  onCheckedChange={onToggle}
                  aria-label={labels.includeAria(step.text || labels.newStepFallback)}
                />
              </motion.div>
            ) : (
              <motion.div
                key="run"
                initial={{ opacity: 0, x: 4 }}
                animate={{ opacity: 1, x: 0, transition: enter }}
                exit={{ opacity: 0, transition: exit }}
                className="flex w-full items-center justify-between gap-1 pe-0.5"
              >
                <span
                  dir="ltr"
                  className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums"
                >
                  {enabled ? String(number).padStart(2, "0") : "––"}
                </span>
                <StatusGlyph status={status} labels={labels} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-x-3 gap-y-1 @md:flex-row @md:items-start">
            {/* Text: click to edit while editing. */}
            <div className="min-w-0 flex-1 py-0.5">
              {editing && editingText ? (
                <input
                  autoFocus
                  defaultValue={step.text}
                  placeholder={labels.stepPlaceholder}
                  aria-label={labels.stepTextAria}
                  onBlur={(e) => onCommit(e.currentTarget.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onCommit(e.currentTarget.value);
                    if (e.key === "Escape") onCancel();
                  }}
                  className="-mx-1.5 -my-0.5 block h-6 w-[calc(100%+0.75rem)] rounded-md bg-foreground/[0.07] px-1.5 text-[0.8125rem] outline-none placeholder:text-muted-foreground"
                />
              ) : editing ? (
                <button
                  type="button"
                  onClick={onStartEdit}
                  aria-label={labels.editAria(step.text)}
                  className={cn(
                    "-mx-1.5 -my-0.5 block max-w-[calc(100%+0.75rem)] cursor-text rounded-md px-1.5 py-0.5 text-start text-[0.8125rem] leading-5 text-pretty transition-colors duration-150 outline-none hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.07]",
                    !enabled &&
                      "text-muted-foreground line-through decoration-foreground/30",
                  )}
                >
                  {step.text}
                </button>
              ) : (
                <p
                  className={cn(
                    "text-[0.8125rem] leading-5 text-pretty transition-colors duration-200",
                    status === "skipped" &&
                      "text-muted-foreground/60 line-through decoration-foreground/20",
                    status === "pending" && "text-muted-foreground",
                  )}
                >
                  {step.text}
                </p>
              )}
            </div>

            {/* Meta: mode and cost. */}
            <div className="flex h-6 shrink-0 items-center gap-2">
              {editing ? (
                <button
                  type="button"
                  aria-pressed={mode === "ask"}
                  aria-label={labels.askBeforeAria(step.text || labels.thisStepFallback)}
                  disabled={!enabled}
                  onClick={() => onMode(mode === "ask" ? "auto" : "ask")}
                  className={cn(
                    "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[0.6875rem] font-medium whitespace-nowrap transition-[background-color,color,scale,opacity] duration-150 outline-none active:scale-[0.96] disabled:opacity-40",
                    mode === "ask"
                      ? "bg-brand/15 text-brand hover:bg-brand/20 focus-visible:bg-brand/25"
                      : "bg-foreground/[0.06] text-muted-foreground hover:bg-foreground/[0.09] hover:text-foreground focus-visible:bg-foreground/[0.1]",
                  )}
                >
                  {mode === "ask" ? (
                    <HandPalm weight="fill" aria-hidden="true" className="size-3" />
                  ) : (
                    <Lightning weight="fill" aria-hidden="true" className="size-3" />
                  )}
                  {mode === "ask" ? labels.askFirst : labels.auto}
                </button>
              ) : (
                mode === "ask" &&
                enabled && (
                  <span className="inline-flex h-5 items-center gap-1 rounded-full bg-foreground/[0.06] px-1.5 text-[0.625rem] font-medium text-muted-foreground">
                    <HandPalm weight="fill" aria-hidden="true" className="size-2.5" />
                    {labels.askFirst}
                  </span>
                )
              )}
              <span
                className={cn(
                  "min-w-[5.5rem] text-end font-mono text-[0.6875rem] whitespace-nowrap text-muted-foreground tabular-nums transition-opacity duration-150 @max-md:min-w-0 @max-md:text-start",
                  !enabled && "opacity-50",
                )}
              >
                {!editing && actual && status !== "running" && toolCount > 0 && (
                  <span className="@max-md:hidden">{labels.toolCount(toolCount)} · </span>
                )}
                <span dir="ltr">
                  {editing || !actual ? (
                    <>
                      {formatEstimate(step.estimate.seconds)} ·{" "}
                      {formatTokens(step.estimate.tokens)}
                    </>
                  ) : (
                    <>
                      {formatElapsed(step.elapsedMs ?? 0)} ·{" "}
                      {formatTokens(step.tokens ?? 0)}
                    </>
                  )}
                </span>
              </span>
            </div>
          </div>

          {/* Waiting for approval. */}
          <AnimatePresence initial={false}>
            {!editing && status === "waiting" && (onApprove || onSkip) && (
              <motion.div
                key="ask"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: exit }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <p className="me-auto text-xs text-muted-foreground">
                    {labels.waitingForGoAhead}
                  </p>
                  {onSkip && (
                    <Button
                      variant="quiet"
                      onClick={() => onSkip(step.id)}
                      className="h-7 px-3 text-xs"
                    >
                      {labels.skip}
                    </Button>
                  )}
                  {onApprove && (
                    <Button
                      variant="primary"
                      icon={Check}
                      iconWeight="bold"
                      onClick={() => onApprove(step.id)}
                      className="h-7 px-3 text-xs"
                    >
                      {labels.approve}
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tool calls. */}
          <AnimatePresence initial={false}>
            {showTools && (
              <motion.div
                key="tools"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: exit }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <ul className="relative ms-[3px] mt-1.5 flex flex-col gap-0.5 ps-3.5 before:absolute before:start-0 before:top-1 before:bottom-2 before:w-px before:bg-foreground/[0.12]">
                  <AnimatePresence initial={false}>
                    {step.tools!.map((t) => (
                      <motion.li
                        key={t.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0, transition: enter }}
                        className="flex h-5 items-center gap-2 font-mono text-[0.6875rem]"
                      >
                        <ToolGlyph status={t.status} labels={labels} />
                        <span dir="ltr" className="shrink-0 text-foreground/85">
                          {t.name}
                        </span>
                        <span
                          dir="ltr"
                          className="min-w-0 flex-1 truncate text-start text-muted-foreground"
                        >
                          {t.detail}
                        </span>
                        {t.durationMs != null && (
                          <span
                            dir="ltr"
                            className="shrink-0 text-muted-foreground tabular-nums"
                          >
                            {(t.durationMs / 1000).toFixed(1)}s
                          </span>
                        )}
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Reorder.Item>
  );
}

function StatusGlyph({
  status,
  labels,
}: {
  status: PlanStepStatus | "skipped";
  labels: PlanEditorLabels;
}) {
  const cls = "size-4 shrink-0";
  const glyph =
    status === "running" ? (
      <CircleNotch
        weight="bold"
        className={cn(cls, "animate-spin text-brand motion-reduce:animate-none")}
      />
    ) : status === "waiting" ? (
      <HandPalm weight="fill" className={cn(cls, "text-warning")} />
    ) : status === "done" ? (
      <CheckCircle weight="fill" className={cn(cls, "text-positive")} />
    ) : status === "failed" ? (
      <XCircle weight="fill" className={cn(cls, "text-negative")} />
    ) : status === "skipped" ? (
      <MinusCircle weight="fill" className={cn(cls, "text-foreground/20")} />
    ) : (
      <span className="flex size-4 items-center justify-center">
        <span className="size-2 rounded-full bg-foreground/20" />
      </span>
    );
  const label = {
    running: labels.statusRunning,
    waiting: labels.statusWaiting,
    done: labels.statusDone,
    failed: labels.statusFailed,
    skipped: labels.statusSkipped,
    pending: labels.statusPending,
  }[status];
  return (
    <span role="img" aria-label={label} className="flex">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={status}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: { duration: 0.2, ease: EASE_OUT },
          }}
          exit={{ opacity: 0, scale: 0.6, transition: exit }}
          className="flex"
          aria-hidden="true"
        >
          {glyph}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function ToolGlyph({
  status,
  labels,
}: {
  status: PlanToolCall["status"];
  labels: PlanEditorLabels;
}) {
  if (status === "running")
    return (
      <CircleNotch
        weight="bold"
        aria-label={labels.statusRunning}
        className="size-3 shrink-0 animate-spin text-brand motion-reduce:animate-none"
      />
    );
  if (status === "failed")
    return (
      <XCircle
        weight="fill"
        aria-label={labels.statusFailed}
        className="size-3 shrink-0 text-negative"
      />
    );
  return (
    <Check
      weight="bold"
      aria-label={labels.statusDone}
      className="size-3 shrink-0 text-positive"
    />
  );
}
