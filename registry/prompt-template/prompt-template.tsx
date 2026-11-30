// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  CaretDown,
  Check,
  CopySimple,
  FileText,
  Minus,
  NotePencil,
  PaperPlaneTilt,
  Paperclip,
  Plus,
  UploadSimple,
  type Icon,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Kbd } from "@/components/ui/key-hint";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_OUT, enter, exit, instant, spring } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type PromptVariableType = "text" | "select" | "number" | "file";

export type PromptVariableOption = {
  value: string;
  label?: string;
  /** Right-aligned in the menu, e.g. "short sentences". */
  hint?: string;
};

export type PromptFile = {
  /** Stored as the variable's value. */
  name: string;
  /** Shown muted next to the name, e.g. "PDF · 4 pages". */
  meta?: string;
  /** Tokens the file adds to the prompt once attached. */
  tokens?: number;
};

export type PromptVariable = {
  /** Matches `{{name}}` in the template. */
  name: string;
  type?: PromptVariableType;
  /** Shown in the empty pill. Defaults to `name`. */
  placeholder?: string;
  /** `select`: the choices. */
  options?: PromptVariableOption[];
  /** `number`: bounds and step for the stepper. */
  min?: number;
  max?: number;
  step?: number;
  /** `number`: starting value when the stepper first opens. */
  defaultNumber?: number;
  /** `file`: recent files offered in the menu. */
  files?: PromptFile[];
};

export type PromptValues = Record<string, string>;

export type PromptTemplateLabels = {
  ready: string;
  toFill: (count: React.ReactNode) => React.ReactNode;
  ofTotal: (filled: React.ReactNode, total: number) => React.ReactNode;
  tokens: (count: React.ReactNode) => React.ReactNode;
  nextEmpty: string;
  saveAsNewTemplate: string;
  saveAsNew: string;
  send: string;
  readyStatus: string;
  remainingStatus: (remaining: number, total: number) => string;
  empty: string;
  more: (label: string) => string;
  less: (label: string) => string;
  fileTokens: (count: number) => string;
  uploadFile: string;
};

const defaultLabels: PromptTemplateLabels = {
  ready: "Ready",
  toFill: (count) => <>{count} to fill</>,
  ofTotal: (filled, total) => (
    <>
      {filled} of {total}
    </>
  ),
  tokens: (count) => <>≈ {count} tokens</>,
  nextEmpty: "next empty",
  saveAsNewTemplate: "Save as new template",
  saveAsNew: "Save as new",
  send: "Send",
  readyStatus: "All variables filled. Ready to send.",
  remainingStatus: (remaining, total) =>
    `${remaining} of ${total} variables left to fill.`,
  empty: "empty",
  more: (label) => `More ${label}`,
  less: (label) => `Less ${label}`,
  fileTokens: (count) => `${count.toLocaleString("en-US")} tok`,
  uploadFile: "Upload a file…",
};

export type PromptTemplateProps = {
  /** Saved prompt text with `{{variable}}` slots. Line breaks are kept. */
  template: string;
  variables: PromptVariable[];
  values?: PromptValues;
  defaultValues?: PromptValues;
  onValuesChange?: (values: PromptValues) => void;
  /** The variable being edited. `null` closes every editor. */
  activeName?: string | null;
  onActiveChange?: (name: string | null) => void;
  /** Called with the resolved prompt once every variable is filled. */
  onSend?: (prompt: string, values: PromptValues) => void;
  /** Shows "Save as new template". */
  onSaveAsNew?: (values: PromptValues) => void;
  /** `file` variables: shows "Upload…" under the recent files. */
  onUploadFile?: (name: string) => void;
  /** Token estimate for the resolved prompt. Defaults to about 4 characters a token. */
  countTokens?: (prompt: string) => number;
  /** Override UI strings for localization. */
  labels?: Partial<PromptTemplateLabels>;
  title?: string;
  subtitle?: string;
  icon?: Icon;
  sendLabel?: string;
  className?: string;
};

type Segment = { text: string } | { name: string };

const SLOT = /\{\{\s*([\w-]+)\s*\}\}/g;

function parse(template: string): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const m of template.matchAll(SLOT)) {
    if (m.index > at) out.push({ text: template.slice(at, m.index) });
    out.push({ name: m[1] });
    at = m.index + m[0].length;
  }
  if (at < template.length) out.push({ text: template.slice(at) });
  return out;
}

const defaultTokens = (text: string) => Math.ceil(text.length / 4);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const press =
  "transition-[background-color,color,scale,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none active:scale-[0.97]";

/**
 * A saved prompt read as text, with each `{{variable}}` as an inline pill:
 * type into it, pick from a menu, step a number or attach a file. Empty pills
 * stay highlighted, Tab jumps to the next one, and Send waits until all are filled.
 */
export function PromptTemplate({
  template,
  variables,
  values: valuesProp,
  defaultValues = {},
  onValuesChange,
  activeName: activeProp,
  onActiveChange,
  onSend,
  onSaveAsNew,
  onUploadFile,
  countTokens = defaultTokens,
  labels: labelOverrides,
  title = "Prompt template",
  subtitle,
  icon = NotePencil,
  sendLabel,
  className,
}: PromptTemplateProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const resolvedSendLabel = sendLabel ?? labels.send;
  const uid = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [innerValues, setInnerValues] = useState<PromptValues>(defaultValues);
  const values = valuesProp ?? innerValues;
  const [innerActive, setInnerActive] = useState<string | null>(null);
  const active = activeProp !== undefined ? activeProp : innerActive;
  // Focus follows only activations a person made; a parent driving the
  // editors (an agent, a demo) never steals focus.
  const [byUser, setByUser] = useState(false);

  const segments = parse(template);
  const byName = new Map(variables.map((v) => [v.name, v]));
  // Slot order in the text drives Tab, and only slots with a definition count.
  const order = segments
    .filter((s): s is { name: string } => "name" in s && byName.has(s.name))
    .map((s) => s.name)
    .filter((n, i, all) => all.indexOf(n) === i);
  const isFilled = (n: string) => (values[n] ?? "").trim() !== "";
  const filled = order.filter(isFilled).length;
  const ready = order.length > 0 && filled === order.length;

  const resolved = segments
    .map((s) => ("text" in s ? s.text : values[s.name] || `{{${s.name}}}`))
    .join("");
  const fileTokens = order.reduce((sum, n) => {
    const v = byName.get(n);
    if (v?.type !== "file" || !isFilled(n)) return sum;
    return sum + (v.files?.find((f) => f.name === values[n])?.tokens ?? 0);
  }, 0);
  const tokens = countTokens(resolved) + fileTokens;

  const setValue = (name: string, value: string) => {
    const next = { ...values, [name]: value };
    if (!valuesProp) setInnerValues(next);
    onValuesChange?.(next);
  };
  const setActive = (name: string | null, user: boolean) => {
    setByUser(user && name !== null);
    if (activeProp === undefined) setInnerActive(name);
    onActiveChange?.(name);
  };

  /** Next empty slot after `from`, wrapping; `null` once all are filled. */
  const nextEmpty = (from: string | null, dir: 1 | -1 = 1) => {
    const start = from ? order.indexOf(from) : -1;
    for (let k = 1; k <= order.length; k++) {
      const n = order[(start + dir * k + order.length * 2) % order.length];
      if (n !== from && !isFilled(n)) return n;
    }
    return null;
  };

  // Close a person's editor on a press outside it.
  useEffect(() => {
    if (!active || !byUser) return;
    const onDown = (e: PointerEvent) => {
      const slot = rootRef.current?.querySelector(`[data-slot="${active}"]`);
      if (slot && !slot.contains(e.target as Node)) setActive(null, false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  });

  const focusSlot = (name: string) =>
    requestAnimationFrame(() =>
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-slot="${name}"] [data-focus]`)
        ?.focus(),
    );

  /** Tab and Enter move to the next empty slot; with none left, Tab moves on as usual. */
  const advance = (from: string, e?: React.KeyboardEvent, dir: 1 | -1 = 1) => {
    const to = nextEmpty(from, dir);
    if (!to) {
      setActive(null, false);
      // Enter on the last slot: keep focus on its pill.
      if (!e)
        requestAnimationFrame(() =>
          rootRef.current
            ?.querySelector<HTMLElement>(`[data-slot="${from}"] [data-pill]`)
            ?.focus(),
        );
      return;
    }
    e?.preventDefault();
    setActive(to, true);
    focusSlot(to);
  };

  const send = () => {
    if (ready) onSend?.(resolved, values);
  };

  return (
    <MotionConfig reducedMotion="user">
      <Shell ref={rootRef} className={cn("max-w-xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle}
          aside={
            <StatusPill
              tone={ready ? "brand" : "neutral"}
              size="sm"
              icon={ready ? Check : undefined}
              iconWeight="bold"
              className="font-mono tabular-nums"
            >
              {ready
                ? labels.ready
                : labels.toFill(<RollingNumber value={order.length - filled} />)}
            </StatusPill>
          }
        />

        <Panel className="p-4 @max-sm:p-3.5 @lg:px-5 @lg:pt-5">
          <div
            id={`${uid}-text`}
            className="text-[0.9375rem] leading-8 text-pretty whitespace-pre-wrap text-foreground/80 @max-sm:text-sm @max-sm:leading-[1.875rem]"
          >
            {segments.map((s, i) =>
              "text" in s ? (
                <Fragment key={i}>{s.text}</Fragment>
              ) : byName.has(s.name) ? (
                <Slot
                  key={i}
                  variable={byName.get(s.name)!}
                  value={values[s.name] ?? ""}
                  active={active === s.name}
                  byUser={byUser}
                  labels={labels}
                  rootRef={rootRef}
                  onActivate={() => {
                    setActive(s.name, true);
                    focusSlot(s.name);
                  }}
                  onClose={(refocus) => {
                    setActive(null, false);
                    if (refocus)
                      requestAnimationFrame(() =>
                        rootRef.current
                          ?.querySelector<HTMLElement>(
                            `[data-slot="${s.name}"] [data-pill]`,
                          )
                          ?.focus(),
                      );
                  }}
                  onChange={(v) => setValue(s.name, v)}
                  onAdvance={(e, dir) => advance(s.name, e, dir)}
                  onUpload={onUploadFile ? () => onUploadFile(s.name) : undefined}
                />
              ) : (
                <Fragment key={i}>{`{{${s.name}}}`}</Fragment>
              ),
            )}
          </div>

          <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground">
            <div
              aria-hidden="true"
              className="flex w-24 shrink-0 items-center gap-1 @sm:w-40"
            >
              {order.map((n) => (
                <span
                  key={n}
                  className="relative h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-foreground/[0.1]"
                >
                  <span
                    className={cn(
                      "absolute inset-0 origin-left rounded-full bg-brand transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none rtl:origin-right",
                      isFilled(n) ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </span>
              ))}
            </div>
            <span className="shrink-0 font-mono tabular-nums">
              {labels.ofTotal(
                <RollingNumber value={filled} className="text-foreground" />,
                order.length,
              )}
            </span>
            <span className="flex-1" />
            <span className="shrink-0 font-mono whitespace-nowrap tabular-nums">
              {labels.tokens(
                <RollingNumber value={tokens} className="text-foreground" />,
              )}
            </span>
          </div>
        </Panel>

        <div className="flex items-center justify-end gap-2 px-2 pt-2.5 pb-1">
          <span className="me-auto flex items-center gap-1.5 ps-1 text-xs text-muted-foreground @max-sm:hidden">
            <Kbd dir="ltr" aria-hidden="true">
              Tab
            </Kbd>
            {labels.nextEmpty}
          </span>
          {onSaveAsNew && (
            <Button icon={CopySimple} onClick={() => onSaveAsNew(values)}>
              <span className="@max-sm:hidden">{labels.saveAsNewTemplate}</span>
              <span className="@sm:hidden">{labels.saveAsNew}</span>
            </Button>
          )}
          <Button
            variant="primary"
            icon={PaperPlaneTilt}
            disabled={!ready}
            onClick={send}
            aria-describedby={`${uid}-text`}
          >
            {resolvedSendLabel}
          </Button>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {ready
            ? labels.readyStatus
            : labels.remainingStatus(order.length - filled, order.length)}
        </p>
      </Shell>
    </MotionConfig>
  );
}

type SlotProps = {
  variable: PromptVariable;
  value: string;
  active: boolean;
  byUser: boolean;
  labels: PromptTemplateLabels;
  rootRef: React.RefObject<HTMLElement | null>;
  onActivate: () => void;
  onClose: (refocus: boolean) => void;
  onChange: (value: string) => void;
  onAdvance: (e: React.KeyboardEvent | undefined, dir?: 1 | -1) => void;
  onUpload?: () => void;
};

function Slot(props: SlotProps) {
  const { variable, value, active, labels } = props;
  const type = variable.type ?? "text";
  const empty = value.trim() === "";
  const label = variable.placeholder ?? variable.name;
  const hasMenu = type === "select" || type === "file";
  // Editing text keeps up with each keystroke, so its width follows at once.
  const typing = active && type === "text";

  return (
    <span data-slot={variable.name} className="relative inline">
      <Pill
        empty={empty}
        active={active}
        instantWidth={typing}
        contentKey={
          active && type !== "select" && type !== "file" ? "edit" : value || "empty"
        }
      >
        {active && type === "text" ? (
          <TextEditor {...props} label={label} />
        ) : active && type === "number" ? (
          <NumberEditor {...props} label={label} />
        ) : (
          <PillButton
            aria-haspopup={hasMenu ? "listbox" : undefined}
            aria-expanded={hasMenu ? active : undefined}
            aria-label={`${label}: ${empty ? labels.empty : displayValue(variable, value)}`}
            onClick={() => (active ? props.onClose(true) : props.onActivate())}
            onKeyDown={(e) => {
              if (e.key === "Tab") props.onAdvance(e, e.shiftKey ? -1 : 1);
            }}
            className="inline-flex items-baseline gap-1.5 rounded-[inherit] px-2 outline-none"
          >
            <PillContent variable={variable} value={value} label={label} />
          </PillButton>
        )}
      </Pill>
      <AnimatePresence>
        {active && hasMenu && <Menu key="menu" {...props} label={label} />}
      </AnimatePresence>
    </span>
  );
}

/** The closed pill. Only the one still present is a focus target, not one fading out. */
function PillButton(props: React.ComponentProps<"button">) {
  const present = useIsPresent();
  return (
    <button
      type="button"
      data-pill={present ? "" : undefined}
      tabIndex={present ? undefined : -1}
      {...props}
    />
  );
}

function displayValue(variable: PromptVariable, value: string) {
  return variable.options?.find((o) => o.value === value)?.label ?? value;
}

function PillContent({
  variable,
  value,
  label,
}: {
  variable: PromptVariable;
  value: string;
  label: string;
}) {
  const type = variable.type ?? "text";
  const empty = value.trim() === "";
  const FileIcon = empty ? Paperclip : FileText;
  const leading = type === "file";
  const trailing = type === "select";
  return (
    <>
      {leading && (
        <FileIcon
          weight="fill"
          aria-hidden="true"
          className="size-3.5 shrink-0 translate-y-[0.125rem] opacity-70"
        />
      )}
      <span
        dir={!empty && type === "file" ? "ltr" : undefined}
        className={cn("max-w-[16rem] truncate", empty && "font-medium")}
      >
        {empty ? label : displayValue(variable, value)}
      </span>
      {trailing && (
        <CaretDown
          weight="bold"
          aria-hidden="true"
          className="size-3 shrink-0 translate-y-[0.0625rem] opacity-60"
        />
      )}
    </>
  );
}

/**
 * The pill frame. Its width springs to fit whatever is inside, so a slot
 * grows from its placeholder to the value and the text around it reflows.
 */
function Pill({
  empty,
  active,
  instantWidth,
  contentKey,
  children,
}: {
  empty: boolean;
  active: boolean;
  instantWidth: boolean;
  contentKey: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const inner = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => setWidth(el.offsetWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <motion.span
      initial={false}
      animate={width === null ? undefined : { width }}
      transition={instantWidth || reduce ? instant : spring}
      className={cn(
        "relative mx-px inline-flex h-[1.625rem] items-baseline overflow-clip rounded-lg align-baseline leading-[1.625rem] whitespace-nowrap transition-[background-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
        empty
          ? active
            ? "bg-brand/25 text-brand"
            : "bg-brand/[0.14] text-brand hover:bg-brand/20 has-focus-visible:bg-brand/25"
          : active
            ? "bg-foreground/[0.14] text-foreground"
            : "bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.12] has-focus-visible:bg-foreground/[0.16]",
      )}
    >
      <span ref={inner} className="relative inline-flex items-baseline">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={contentKey}
            initial={{ opacity: 0, y: reduce ? 0 : 8, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: enter }}
            exit={{
              opacity: 0,
              y: reduce ? 0 : -8,
              filter: "blur(2px)",
              transition: exit,
            }}
            className="inline-flex items-baseline"
          >
            {children}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
}

function TextEditor({
  variable,
  value,
  label,
  byUser,
  onChange,
  onClose,
  onAdvance,
}: SlotProps & { label: string }) {
  return (
    <span className="inline-grid px-2">
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 whitespace-pre"
      >
        {value || label}
        {" "}
      </span>
      <input
        data-focus=""
        aria-label={label}
        value={value}
        placeholder={label}
        size={1}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onAdvance(undefined);
          } else if (e.key === "Escape") {
            e.preventDefault();
            onClose(true);
          } else if (e.key === "Tab") onAdvance(e, e.shiftKey ? -1 : 1);
        }}
        name={variable.name}
        className="col-start-1 row-start-1 w-full min-w-0 bg-transparent p-0 text-inherit caret-brand outline-none placeholder:text-brand/60"
      />
      {/* A caret while a parent types in the slot, so it reads as typing. */}
      {!byUser && (
        <motion.span
          aria-hidden="true"
          className="col-start-1 row-start-1 h-[1.1em] w-[2px] self-center justify-self-end rounded-full bg-brand"
          animate={{ opacity: [1, 1, 0, 0] }}
          transition={{
            duration: 1,
            repeat: Infinity,
            times: [0, 0.5, 0.5, 1],
            ease: "linear",
          }}
        />
      )}
    </span>
  );
}

function NumberEditor({
  variable,
  value,
  label,
  labels,
  onChange,
  onClose,
  onAdvance,
}: SlotProps & { label: string }) {
  const min = variable.min ?? 0;
  const max = variable.max ?? Number.MAX_SAFE_INTEGER;
  const step = variable.step ?? 1;
  const current = value === "" ? (variable.defaultNumber ?? min) : Number(value);
  const set = (n: number) =>
    onChange(String(clamp(Math.round(n / step) * step, min, max)));
  // Opening the stepper commits its starting value.
  useEffect(() => {
    if (value === "") set(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stepButton = (dir: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={dir > 0 ? labels.more(label) : labels.less(label)}
      disabled={dir > 0 ? current >= max : current <= min}
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => set(current + dir * step)}
      className={cn(
        press,
        "flex size-5 items-center justify-center self-center rounded-md text-muted-foreground hover:bg-foreground/[0.1] hover:text-foreground disabled:opacity-35",
      )}
    >
      {dir > 0 ? (
        <Plus weight="bold" className="size-3" />
      ) : (
        <Minus weight="bold" className="size-3" />
      )}
    </button>
  );

  return (
    <span
      data-focus=""
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={current}
      aria-valuemin={variable.min}
      aria-valuemax={variable.max}
      onKeyDown={(e) => {
        const moves: Record<string, number> = {
          ArrowUp: step,
          ArrowRight: step,
          ArrowDown: -step,
          ArrowLeft: -step,
          PageUp: step * 10,
          PageDown: -step * 10,
        };
        if (e.key in moves) {
          e.preventDefault();
          set(current + moves[e.key]);
        } else if (e.key === "Home") {
          e.preventDefault();
          set(min);
        } else if (e.key === "End" && variable.max !== undefined) {
          e.preventDefault();
          set(max);
        } else if (e.key === "Enter") {
          e.preventDefault();
          onAdvance(undefined);
        } else if (e.key === "Escape") {
          e.preventDefault();
          onClose(true);
        } else if (e.key === "Tab") onAdvance(e, e.shiftKey ? -1 : 1);
      }}
      className="inline-flex items-baseline gap-1 px-1 outline-none"
    >
      {stepButton(-1)}
      <span className="min-w-[2ch] text-center font-medium tabular-nums">
        <RollingNumber value={current} stagger={16} />
      </span>
      {stepButton(1)}
    </span>
  );
}

/** Choices for `select`, recent files for `file`, under the pill. */
function Menu({
  variable,
  value,
  label,
  labels,
  byUser,
  rootRef,
  onChange,
  onClose,
  onAdvance,
  onUpload,
}: SlotProps & { label: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const type = variable.type ?? "text";
  const items =
    type === "file"
      ? (variable.files ?? []).map((f) => ({
          value: f.name,
          label: f.name,
          hint: f.meta,
          tokens: f.tokens,
        }))
      : (variable.options ?? []).map((o) => ({
          value: o.value,
          label: o.label ?? o.value,
          hint: o.hint,
          tokens: undefined as number | undefined,
        }));
  const [highlight, setHighlight] = useState(() =>
    Math.max(
      0,
      items.findIndex((i) => i.value === value),
    ),
  );
  const [shift, setShift] = useState(0);
  const [isRtl, setIsRtl] = useState(false);

  // Keep the menu inside the card: slide it inward when the pill sits near the trailing edge.
  useLayoutEffect(() => {
    const el = ref.current;
    const menu = el?.getBoundingClientRect();
    const box = rootRef.current?.getBoundingClientRect();
    if (!el || !menu || !box) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    setIsRtl(rtl);
    if (rtl) {
      const over = box.left + 8 - menu.left;
      setShift(over > 0 ? -Math.min(over, box.right - 8 - menu.right) : 0);
    } else {
      const over = menu.right - (box.right - 8);
      setShift(over > 0 ? -Math.min(over, menu.left - box.left - 8) : 0);
    }
  }, [rootRef]);

  useEffect(() => {
    if (byUser) ref.current?.focus();
  }, [byUser]);

  const pick = (v: string) => {
    onChange(v);
    onAdvance(undefined);
  };

  return (
    <motion.div
      ref={ref}
      role="listbox"
      tabIndex={-1}
      data-focus=""
      aria-label={label}
      aria-activedescendant={`${variable.name}-opt-${highlight}`}
      initial={{ opacity: 0, scale: reduce ? 1 : 0.97, y: reduce ? 0 : -4 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
        transition: { duration: 0.18, ease: EASE_OUT },
      }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.98, transition: exit }}
      onKeyDown={(e) => {
        const n = items.length;
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setHighlight((h) => (h + 1) % n);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setHighlight((h) => (h - 1 + n) % n);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (items[highlight]) pick(items[highlight].value);
        } else if (e.key === "Escape") {
          e.preventDefault();
          onClose(true);
        } else if (e.key === "Tab") onAdvance(e, e.shiftKey ? -1 : 1);
      }}
      style={{
        insetInlineStart: shift,
        transformOrigin: isRtl ? `calc(100% - ${-shift + 16}px) 0` : `${-shift + 16}px 0`,
      }}
      className="absolute top-full z-20 mt-1.5 w-60 rounded-2xl bg-surface-raised p-1 text-[0.8125rem] leading-5 whitespace-normal text-foreground outline-none"
    >
      {items.map((item, i) => {
        const selected = item.value === value;
        return (
          <div
            key={item.value}
            id={`${variable.name}-opt-${i}`}
            role="option"
            aria-selected={selected}
            onPointerEnter={() => setHighlight(i)}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pick(item.value)}
            className={cn(
              "flex cursor-default items-center gap-2 rounded-xl py-1.5 ps-2 pe-3 transition-colors duration-100",
              i === highlight && "bg-foreground/[0.07]",
            )}
          >
            <span className="flex w-4 shrink-0 justify-center">
              {selected ? (
                <Check weight="bold" className="size-3.5 text-brand" />
              ) : type === "file" ? (
                <FileText weight="fill" className="size-3.5 text-muted-foreground" />
              ) : null}
            </span>
            <span dir={type === "file" ? "ltr" : undefined} className="min-w-0 truncate">
              {item.label}
            </span>
            {(item.hint || item.tokens) && (
              <span className="ms-auto shrink-0 ps-3 text-xs text-muted-foreground tabular-nums">
                {item.hint ?? labels.fileTokens(item.tokens!)}
              </span>
            )}
          </div>
        );
      })}
      {type === "file" && onUpload && (
        <button
          type="button"
          tabIndex={-1}
          onPointerDown={(e) => e.preventDefault()}
          onClick={onUpload}
          className="mt-0.5 flex w-full items-center gap-2 rounded-xl py-1.5 ps-2 pe-3 text-muted-foreground transition-colors duration-100 hover:bg-foreground/[0.07] hover:text-foreground"
        >
          <span className="flex w-4 shrink-0 justify-center">
            <UploadSimple weight="bold" className="size-3.5" />
          </span>
          {labels.uploadFile}
        </button>
      )}
    </motion.div>
  );
}
