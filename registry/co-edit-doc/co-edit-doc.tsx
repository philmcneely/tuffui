// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  Check,
  CheckCircle,
  Checks,
  FileText,
  PencilSimpleLine,
  Sparkle,
  X,
  type Icon,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/agent-avatar";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { CSS_EASE_OUT, EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

/** One change the agent proposes: text it would remove, text it would add, and why. */
export type CoEditSuggestion = {
  id: string;
  /** Text struck through until the suggestion is accepted. */
  delete?: string;
  /** Text on a soft accent background until accepted. */
  insert?: string;
  /** The agent's margin note on why it made the change. */
  comment?: React.ReactNode;
};

/** Plain text, or a suggestion in the flow of the paragraph. */
export type CoEditSegment = string | CoEditSuggestion;

export type CoEditSection = {
  id: string;
  /** Short reference shown before the title and in presence, e.g. "§2". */
  label?: string;
  title: string;
  /** Each paragraph is a run of segments. */
  paragraphs: CoEditSegment[][];
};

export type CoEditDecision = "accepted" | "rejected";

export type CoEditDocLabels = {
  editing: (agentName: string, target: string) => React.ReactNode;
  idle: (agentName: string) => string;
  suggestionsBadge: (count: number) => React.ReactNode;
  openSuggestions: (count: number) => string;
  resolvedCount: (count: number) => string;
  resolved: string;
  suggestionsAsideAria: string;
  rejectAll: string;
  acceptAll: string;
  allResolved: string;
  deletedSr: string;
  insertedSr: string;
  noteAria: (agentName: string, target: string) => string;
  accept: string;
  reject: string;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const defaultLabels: CoEditDocLabels = {
  editing: (agentName, target) => (
    <>
      <span className="text-brand">{agentName}</span> editing {target}
    </>
  ),
  idle: (agentName) => `${agentName} idle`,
  suggestionsBadge: (n) => (
    <>
      <RollingNumber value={n} />
      <span className="@max-sm:hidden">{n === 1 ? " suggestion" : " suggestions"}</span>
    </>
  ),
  openSuggestions: (n) => plural(n, "open suggestion"),
  resolvedCount: (n) => `${n} resolved`,
  resolved: "Resolved",
  suggestionsAsideAria: "Suggestions",
  rejectAll: "Reject all",
  acceptAll: "Accept all",
  allResolved: "All suggestions resolved",
  deletedSr: "deleted: ",
  insertedSr: "inserted: ",
  noteAria: (agentName, target) => `${agentName} on ${target}`,
  accept: "Accept",
  reject: "Reject",
};

export type CoEditDocProps = {
  sections: CoEditSection[];
  /** Controlled decisions by suggestion id. Missing ids are still open. */
  decisions?: Record<string, CoEditDecision>;
  defaultDecisions?: Record<string, CoEditDecision>;
  /** Called by Accept and Reject on a margin note, and once per id by the bulk actions. */
  onDecide?: (id: string, decision: CoEditDecision) => void;
  /** Suggestion the agent's caret sits after. `null` hides the caret. */
  agentCaret?: string | null;
  /** Stops the caret blinking while the agent types. */
  agentTyping?: boolean;
  agentName?: string;
  userName?: string;
  /** Who "You" is, for the avatar: a name for initials, or an image. */
  userAvatar?: { name: string; src?: string };
  /** Replaces "Agent editing §2" in the presence line. */
  agentActivity?: React.ReactNode;
  /** Suggestion picked out in the text and the margin, e.g. the one the agent talks about. */
  activeId?: string | null;
  /** Shows the margin notes. Off leaves just the marked-up text. */
  comments?: boolean;
  /** Override UI strings for localization. */
  labels?: Partial<CoEditDocLabels>;
  icon?: Icon;
  title?: React.ReactNode;
  className?: string;
};

const isSuggestion = (s: CoEditSegment): s is CoEditSuggestion => typeof s !== "string";

/** The text a section reads as once every open suggestion is accepted or rejected. */
export function resolveText(
  segments: CoEditSegment[],
  decisions: Record<string, CoEditDecision>,
) {
  return segments
    .map((s) =>
      isSuggestion(s)
        ? decisions[s.id] === "accepted"
          ? (s.insert ?? "")
          : decisions[s.id] === "rejected"
            ? (s.delete ?? "")
            : `${s.delete ?? ""}${s.insert ?? ""}`
        : s,
    )
    .join("");
}

/**
 * A document the agent edits next to you: its labelled caret moves and types,
 * every change lands as a suggestion — insertions tinted, deletions struck —
 * and a margin note anchored to each one says why, with Accept and Reject.
 */
export function CoEditDoc({
  sections,
  decisions: decisionsProp,
  defaultDecisions = {},
  onDecide,
  agentCaret = null,
  agentTyping = false,
  agentName = "Agent",
  userName = "You",
  userAvatar,
  agentActivity,
  activeId = null,
  comments = true,
  labels: labelOverrides,
  icon = FileText,
  title = "Untitled doc",
  className,
}: CoEditDocProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId();
  const [inner, setInner] = useState(defaultDecisions);
  const decisions = decisionsProp ?? inner;
  const decide = (id: string, d: CoEditDecision) => {
    if (!decisionsProp) setInner((m) => ({ ...m, [id]: d }));
    onDecide?.(id, d);
  };

  const [hoverId, setHoverId] = useState<string | null>(null);
  const active = hoverId ?? activeId;

  // Where each suggestion lives.
  const all: { s: CoEditSuggestion; section: CoEditSection }[] = [];
  for (const section of sections)
    for (const p of section.paragraphs)
      for (const seg of p) if (isSuggestion(seg)) all.push({ s: seg, section });
  const open = all.filter(({ s }) => !decisions[s.id]);
  const notes = comments ? open.filter(({ s }) => s.comment) : [];
  const caretSection = agentCaret
    ? all.find(({ s }) => s.id === agentCaret)?.section
    : undefined;

  // Wide cards put the notes in a margin column; narrow ones under each paragraph.
  const rootRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(true);
  const docRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef(new Map<string, HTMLElement>());
  const [margin, setMargin] = useState<{ tops: Record<string, number>; height: number }>({
    tops: {},
    height: 0,
  });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      setWide(e.contentRect.width >= 600);
      setTick((t) => t + 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Each note sits level with its suggestion, pushed down past the one above.
  // Measured a frame after anything that can move the text or the notes.
  const layoutKey = [
    wide,
    tick,
    sections
      .flatMap((sec) => sec.paragraphs.flat())
      .map((seg) =>
        isSuggestion(seg) ? `${seg.id}${seg.insert?.length}${decisions[seg.id]}` : "",
      )
      .join("|"),
    notes.map(({ s }) => s.id).join(","),
  ].join(";");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const doc = docRef.current;
      if (!wide || !doc) return;
      const base = doc.getBoundingClientRect().top;
      const next: Record<string, number> = {};
      let floor = 0;
      let height = 0;
      for (const id of layoutKey.split(";")[3].split(",").filter(Boolean)) {
        const mark = doc.querySelector<HTMLElement>(`[data-sid="${CSS.escape(id)}"]`);
        if (!mark) continue;
        const top = Math.max(
          Math.round(mark.getBoundingClientRect().top - base - 6),
          floor,
        );
        const h = noteRefs.current.get(id)?.offsetHeight ?? 120;
        next[id] = top;
        floor = top + h + 8;
        height = top + h;
      }
      setMargin((m) =>
        m.height === height &&
        Object.keys(next).length === Object.keys(m.tops).length &&
        Object.entries(next).every(([k, v]) => m.tops[k] === v)
          ? m
          : { tops: next, height },
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [layoutKey, wide]);
  const { tops, height: marginHeight } = margin;

  const note = (s: CoEditSuggestion, section: CoEditSection) => (
    <Note
      key={s.id}
      s={s}
      section={section}
      agentName={agentName}
      labels={labels}
      active={active === s.id}
      onHover={(on) => setHoverId(on ? s.id : null)}
      onDecide={(d) => decide(s.id, d)}
      refCallback={(el) => {
        if (el) noteRefs.current.set(s.id, el);
        else noteRefs.current.delete(s.id);
      }}
    />
  );

  const presence = (
    <span className="inline-flex max-w-full items-center gap-1.5">
      <span className="inline-flex shrink-0 items-center">
        <Avatar name={userAvatar?.name ?? userName} src={userAvatar?.src} size="xs" />
        <span className="-ms-1 inline-flex rounded-[30%] bg-surface p-[2px]">
          <AgentMark />
        </span>
      </span>
      <span className="truncate">
        {userName} ·{" "}
        {agentActivity ??
          (caretSection
            ? labels.editing(agentName, caretSection.label ?? caretSection.title)
            : labels.idle(agentName))}
      </span>
    </span>
  );

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-3xl", className)}>
        <div ref={rootRef}>
          <ShellHeader
            icon={icon}
            title={title}
            subtitle={presence}
            aside={
              open.length ? (
                <StatusPill
                  tone="brand"
                  size="sm"
                  icon={PencilSimpleLine}
                  className="font-mono tabular-nums"
                  aria-label={labels.openSuggestions(open.length)}
                >
                  {labels.suggestionsBadge(open.length)}
                </StatusPill>
              ) : all.length ? (
                <StatusPill tone="positive" size="sm" icon={CheckCircle}>
                  {labels.resolved}
                </StatusPill>
              ) : null
            }
          />

          <Panel className="p-4 @lg:p-5">
            <LayoutGroup id={uid}>
              <div
                className={cn(
                  "grid gap-5",
                  wide && comments && "grid-cols-[minmax(0,1fr)_14.5rem]",
                )}
              >
                <div ref={docRef} className="relative min-w-0 space-y-5">
                  {sections.map((section) => (
                    <section key={section.id} aria-label={section.title}>
                      <h4 className="mb-1.5 flex items-baseline gap-2 text-sm font-medium">
                        {section.label && (
                          <span
                            dir="ltr"
                            className="font-mono text-[0.6875rem] font-normal text-muted-foreground"
                          >
                            {section.label}
                          </span>
                        )}
                        {section.title}
                      </h4>
                      <div className="space-y-2.5">
                        {section.paragraphs.map((p, pi) => {
                          const inline = !wide
                            ? notes.filter(({ s }) => p.includes(s))
                            : [];
                          return (
                            <Fragment key={pi}>
                              <p className="text-[0.875rem] leading-[1.75] text-pretty text-foreground/85">
                                {p.map((seg, si) =>
                                  isSuggestion(seg) ? (
                                    <Mark
                                      key={seg.id}
                                      s={seg}
                                      decision={decisions[seg.id]}
                                      active={active === seg.id}
                                      labels={labels}
                                      onHover={(on) => setHoverId(on ? seg.id : null)}
                                      caret={
                                        agentCaret === seg.id ? (
                                          <Caret
                                            uid={uid}
                                            name={agentName}
                                            blink={!agentTyping && !reduce}
                                          />
                                        ) : null
                                      }
                                    />
                                  ) : (
                                    <Fragment key={si}>{seg}</Fragment>
                                  ),
                                )}
                              </p>
                              <AnimatePresence initial={false}>
                                {inline.map(({ s }) => (
                                  <motion.div
                                    key={s.id}
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{
                                      height: "auto",
                                      opacity: 1,
                                      transition: { duration: 0.26, ease: EASE_OUT },
                                    }}
                                    exit={{ height: 0, opacity: 0, transition: exit }}
                                    className="overflow-hidden"
                                  >
                                    {note(s, section)}
                                  </motion.div>
                                ))}
                              </AnimatePresence>
                            </Fragment>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>

                {wide && comments && (
                  <aside
                    aria-label={labels.suggestionsAsideAria}
                    className="relative"
                    style={{ minHeight: marginHeight }}
                  >
                    <AnimatePresence initial={false}>
                      {notes.map(({ s, section }) => {
                        const top = tops[s.id];
                        return (
                          <motion.div
                            key={s.id}
                            className="absolute inset-x-0 top-0"
                            initial={{ opacity: 0, x: 10, y: top ?? 0 }}
                            animate={{
                              opacity: top === undefined ? 0 : 1,
                              x: 0,
                              y: top ?? 0,
                            }}
                            exit={{ opacity: 0, x: 10, transition: exit }}
                            transition={{ duration: 0.26, ease: EASE_OUT }}
                          >
                            {note(s, section)}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </aside>
                )}
              </div>
            </LayoutGroup>
          </Panel>

          <div className="relative min-h-11 pt-1.5">
            <AnimatePresence mode="popLayout" initial={false}>
              {open.length ? (
                <motion.div
                  key="actions"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: enter }}
                  exit={{ opacity: 0, transition: exit }}
                  className="flex flex-wrap items-center justify-end gap-2 px-1 pb-0.5"
                >
                  <p className="me-auto ps-1.5 text-xs text-muted-foreground tabular-nums @max-sm:hidden">
                    {labels.openSuggestions(open.length)}
                    {all.length > open.length
                      ? ` · ${labels.resolvedCount(all.length - open.length)}`
                      : ""}
                  </p>
                  <Button
                    variant="quiet"
                    onClick={() => open.forEach(({ s }) => decide(s.id, "rejected"))}
                  >
                    {labels.rejectAll}
                  </Button>
                  <Button
                    variant="primary"
                    icon={Checks}
                    iconWeight="bold"
                    onClick={() => open.forEach(({ s }) => decide(s.id, "accepted"))}
                  >
                    {labels.acceptAll}
                  </Button>
                </motion.div>
              ) : all.length ? (
                <motion.p
                  key="done"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: enter }}
                  exit={{ opacity: 0, transition: exit }}
                  className="flex items-center gap-2 px-2.5 py-1.5 text-[0.8125rem] text-muted-foreground"
                >
                  <CheckCircle
                    weight="fill"
                    aria-hidden="true"
                    className="size-4 text-positive"
                  />
                  {labels.allResolved}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </Shell>
    </MotionConfig>
  );
}

function Mark({
  s,
  decision,
  active,
  labels,
  onHover,
  caret,
}: {
  s: CoEditSuggestion;
  decision?: CoEditDecision;
  active: boolean;
  labels: CoEditDocLabels;
  onHover: (on: boolean) => void;
  caret: React.ReactNode;
}) {
  const open = !decision;
  const ease = { transitionTimingFunction: CSS_EASE_OUT };
  return (
    <span
      data-sid={s.id}
      onPointerEnter={open ? () => onHover(true) : undefined}
      onPointerLeave={open ? () => onHover(false) : undefined}
    >
      <AnimatePresence initial={false}>
        {s.delete && decision !== "accepted" && (
          <motion.span
            key="del"
            exit={{ opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
            className={cn(
              "rounded-[3px] box-decoration-clone transition-[color,background-color,text-decoration-color] duration-300",
              open
                ? cn(
                    "text-muted-foreground line-through decoration-negative/80 decoration-[1.5px]",
                    active && "bg-negative/10",
                  )
                : "text-inherit no-underline decoration-transparent",
            )}
            style={ease}
          >
            {open && <span className="sr-only">{labels.deletedSr}</span>}
            {s.delete}
          </motion.span>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {s.insert && decision !== "rejected" && (
          <motion.span
            key="ins"
            exit={{ opacity: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
            className={cn(
              "rounded-[3px] box-decoration-clone transition-[color,background-color] duration-500",
              open
                ? cn("text-foreground", active ? "bg-brand/30" : "bg-brand/[0.16]")
                : "bg-transparent text-inherit",
            )}
            style={ease}
          >
            {open && <span className="sr-only">{labels.insertedSr}</span>}
            {s.insert}
          </motion.span>
        )}
      </AnimatePresence>
      {caret}
    </span>
  );
}

function Caret({ uid, name, blink }: { uid: string; name: string; blink: boolean }) {
  return (
    <motion.span
      layoutId={`${uid}-agent-caret`}
      aria-hidden="true"
      transition={{ layout: { duration: 0.32, ease: EASE_OUT } }}
      className="relative -me-[2px] inline-block h-[1.2em] w-[2px] align-[-0.22em]"
    >
      <motion.span
        className="absolute inset-0 rounded-full bg-brand"
        animate={blink ? { opacity: [1, 1, 0, 0] } : { opacity: 1 }}
        transition={
          blink
            ? {
                duration: 1.1,
                times: [0, 0.5, 0.55, 1],
                repeat: Infinity,
                ease: "linear",
              }
            : { duration: 0 }
        }
      />
      <span className="absolute start-0 bottom-full mb-px rounded-[4px] rounded-es-none bg-brand px-1 font-sans text-[0.625rem] leading-[0.9rem] font-medium whitespace-nowrap text-brand-foreground">
        {name}
      </span>
    </motion.span>
  );
}

function Note({
  s,
  section,
  agentName,
  labels,
  active,
  onHover,
  onDecide,
  refCallback,
}: {
  s: CoEditSuggestion;
  section: CoEditSection;
  agentName: string;
  labels: CoEditDocLabels;
  active: boolean;
  onHover: (on: boolean) => void;
  onDecide: (d: CoEditDecision) => void;
  refCallback: (el: HTMLElement | null) => void;
}) {
  return (
    <article
      ref={refCallback}
      aria-label={labels.noteAria(agentName, section.label ?? section.title)}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      className={cn(
        "rounded-xl p-3 transition-colors duration-150",
        active ? "bg-foreground/[0.08]" : "bg-foreground/[0.04]",
      )}
    >
      <header className="mb-1.5 flex items-center gap-1.5 text-xs">
        <AgentMark />
        <span className="font-medium">{agentName}</span>
        {section.label && (
          <span dir="ltr" className="font-mono text-[0.6875rem] text-muted-foreground">
            {section.label}
          </span>
        )}
      </header>
      <p className="text-[0.8125rem] leading-snug text-pretty text-foreground/80">
        {s.comment}
      </p>
      <div className="mt-2.5 flex items-center gap-1">
        <Button
          variant="secondary"
          icon={Check}
          iconWeight="bold"
          onClick={() => onDecide("accepted")}
          className="h-7 px-3 text-xs"
        >
          {labels.accept}
        </Button>
        <Button
          variant="quiet"
          icon={X}
          iconWeight="bold"
          onClick={() => onDecide("rejected")}
          className="h-7 px-2.5 text-xs"
        >
          {labels.reject}
        </Button>
      </div>
    </article>
  );
}

function AgentMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-5 shrink-0 items-center justify-center rounded-[30%] bg-brand/15 text-brand"
    >
      <Sparkle weight="fill" className="size-3" />
    </span>
  );
}
