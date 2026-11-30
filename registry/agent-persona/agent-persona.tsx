// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import { ArrowsClockwise, Check, Robot, type Icon } from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/agent-avatar";
import { Slider } from "@/components/ui/range-slider";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type PersonaShape = "orb" | "spark" | "hex" | "cube" | "ring" | "petal";

/** One avatar look: a glyph shape on a tint. */
export type PersonaLook = { id: string; shape: PersonaShape; tint: string };

export type PersonaVoice = {
  id: string;
  label: string;
  /** Short description under the picker, e.g. "Warm · low". */
  hint?: string;
};

export type PersonaTool = {
  id: string;
  label: string;
  icon: Icon;
};

export type AgentPersonaValue = {
  name: string;
  lookId: string;
  /** 0 formal … 100 casual. */
  tone: number;
  /** 0 brief … 100 detailed. */
  length: number;
  voiceId: string;
  toolIds: string[];
};

export type ToneBucket = "formal" | "friendly" | "casual";
export type LengthBucket = "brief" | "balanced" | "detailed";
/** Greeting per tone and length bucket. `{name}` is replaced with the agent's name. */
export type PersonaGreetings = Record<ToneBucket, Record<LengthBucket, string>>;

export type AgentPersonaLabels = {
  draft: string;
  draftNamed: (name: string) => string;
  unnamedAgent: string;
  unnamed: string;
  avatarLookAria: (index: number, total: number) => string;
  nameLabel: string;
  namePlaceholder: string;
  toneLabel: string;
  toneFormal: string;
  toneFriendly: string;
  toneCasual: string;
  lengthLabel: string;
  lengthBrief: string;
  lengthBalanced: string;
  lengthDetailed: string;
  voiceLabel: string;
  toolsLabel: string;
  ofMaxTools: (count: React.ReactNode, max: number) => React.ReactNode;
  toolLimitTitle: (max: number) => string;
  toolLimitReached: string;
  preview: string;
  live: string;
  canUse: string;
  canUseAria: string;
  noTools: string;
  cancel: string;
  saveAgent: string;
};

const defaultLabels: AgentPersonaLabels = {
  draft: "Draft",
  draftNamed: (name) => `Draft · ${name}`,
  unnamedAgent: "your agent",
  unnamed: "Unnamed",
  avatarLookAria: (index, total) => `Avatar look ${index} of ${total}. Change look`,
  nameLabel: "Name",
  namePlaceholder: "Name your agent",
  toneLabel: "Tone",
  toneFormal: "Formal",
  toneFriendly: "Friendly",
  toneCasual: "Casual",
  lengthLabel: "Length",
  lengthBrief: "Brief",
  lengthBalanced: "Balanced",
  lengthDetailed: "Detailed",
  voiceLabel: "Voice",
  toolsLabel: "Tools",
  ofMaxTools: (count, max) => (
    <>
      {count}&nbsp;of {max}
    </>
  ),
  toolLimitTitle: (max) => `Limit of ${max} tools reached`,
  toolLimitReached: "Limit reached — turn one off to add another.",
  preview: "Preview",
  live: "Live",
  canUse: "Can use",
  canUseAria: "Tools this agent can use",
  noTools: "No tools — chat only.",
  cancel: "Cancel",
  saveAgent: "Save agent",
};

export type AgentPersonaProps = {
  value?: AgentPersonaValue;
  defaultValue?: Partial<AgentPersonaValue>;
  onValueChange?: (value: AgentPersonaValue) => void;
  voices: PersonaVoice[];
  tools: PersonaTool[];
  /** Most tools the agent may have on at once. */
  maxTools?: number;
  /** Looks the avatar button cycles through. */
  looks?: PersonaLook[];
  greetings?: PersonaGreetings;
  /** Override UI strings for localization. */
  labels?: Partial<AgentPersonaLabels>;
  /** Shows the primary "Save agent" button. Disabled while the name is empty. */
  onSave?: (value: AgentPersonaValue) => void;
  onCancel?: () => void;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  className?: string;
};

export const PERSONA_LOOKS: PersonaLook[] = [
  { id: "orb-blue", shape: "orb", tint: "#0a84ff" },
  { id: "spark-violet", shape: "spark", tint: "#bf5af2" },
  { id: "hex-teal", shape: "hex", tint: "#1a9e8c" },
  { id: "cube-amber", shape: "cube", tint: "#ff9f0a" },
  { id: "ring-rose", shape: "ring", tint: "#ff375f" },
  { id: "petal-green", shape: "petal", tint: "#30c05a" },
  { id: "spark-indigo", shape: "spark", tint: "#5e5ce6" },
  { id: "cube-blue", shape: "cube", tint: "#0a84ff" },
];

export const PERSONA_GREETINGS: PersonaGreetings = {
  formal: {
    brief: "Good morning. I'm {name}. How may I assist you today?",
    balanced:
      "Good morning. I'm {name}, your assistant. I can manage your schedule, draft correspondence and research questions. How may I assist you today?",
    detailed:
      "Good morning. I'm {name}, and I'll be assisting you today. I can arrange your calendar, draft and send correspondence on your behalf, and research questions in depth with sources cited. Where would you like to begin?",
  },
  friendly: {
    brief: "Hi, I'm {name}. What can I help with?",
    balanced:
      "Hi, I'm {name}! I can sort out your calendar, draft emails and dig up answers. What are we working on today?",
    detailed:
      "Hi, I'm {name}! Think of me as a second pair of hands: I can untangle your calendar, draft emails in your voice and look into anything you're curious about, with links so you can check my work. What's first?",
  },
  casual: {
    brief: "Hey! {name} here. What's up?",
    balanced:
      "Hey, {name} here! Calendar chaos, a tricky email, a quick question — throw it at me.",
    detailed:
      "Hey, {name} here! I'm good at the stuff that eats your day: shuffling meetings, writing the email you keep putting off, and digging up answers with links so you can double-check me. So — what's on your plate?",
  },
};

export const toneBucket = (v: number): ToneBucket =>
  v < 34 ? "formal" : v < 67 ? "friendly" : "casual";
export const lengthBucket = (v: number): LengthBucket =>
  v < 34 ? "brief" : v < 67 ? "balanced" : "detailed";

const GLYPHS: Record<PersonaShape, (c: string) => string> = {
  orb: (c) =>
    `<circle cx="24" cy="24" r="10" fill="${c}"/><circle cx="20.5" cy="20.5" r="3" fill="#fff" fill-opacity=".45"/>`,
  spark: (c) =>
    `<path d="M24 11c1.2 7.4 5.6 11.8 13 13-7.4 1.2-11.8 5.6-13 13-1.2-7.4-5.6-11.8-13-13 7.4-1.2 11.8-5.6 13-13Z" fill="${c}"/>`,
  hex: (c) =>
    `<path d="M24 12.5 34 18.25v11.5L24 35.5 14 29.75v-11.5Z" fill="${c}"/><path d="M24 19.5 28 21.8v4.6L24 28.7l-4-2.3v-4.6Z" fill="#fff" fill-opacity=".4"/>`,
  cube: (c) =>
    `<path d="M24 12 34.5 18 24 24 13.5 18Z" fill="${c}"/><path d="M13.5 18 24 24v12l-10.5-6Z" fill="${c}" fill-opacity=".72"/><path d="M34.5 18 24 24v12l10.5-6Z" fill="${c}" fill-opacity=".48"/>`,
  ring: (c) =>
    `<circle cx="24" cy="24" r="9.5" fill="none" stroke="${c}" stroke-width="4.5"/><circle cx="24" cy="24" r="2.75" fill="${c}"/>`,
  petal: (c) =>
    `<g fill="${c}"><circle cx="24" cy="17.5" r="6"/><circle cx="24" cy="30.5" r="6"/><circle cx="17.5" cy="24" r="6"/><circle cx="30.5" cy="24" r="6"/></g><circle cx="24" cy="24" r="3.5" fill="#fff" fill-opacity=".5"/>`,
};

/** The look as an SVG data URL, ready for `<Avatar src>` anywhere the agent appears. */
export function personaAvatarSrc(look: PersonaLook) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${look.tint}" fill-opacity=".2"/>${GLYPHS[look.shape](look.tint)}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** A fixed, voice-specific waveform: same id, same shape. */
function waveform(id: string, bars = 40) {
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const a = 1.3 + (Math.abs(seed) % 7) * 0.22;
  const b = 0.4 + (Math.abs(seed >> 3) % 5) * 0.17;
  return Array.from({ length: bars }, (_, i) => {
    const v = Math.abs(Math.sin(i * b + a) * 0.6 + Math.sin(i * a * 0.37) * 0.4);
    return Math.round((0.18 + 0.82 * v) * 100) / 100;
  });
}

const sectionLabel = "px-1 text-[0.8125rem] font-medium";

/**
 * Set up an agent in one card: name, avatar look, two personality sliders,
 * a voice and a capped set of tools. The greeting on the side is rewritten
 * the moment a setting moves, so you hear the agent before you save it.
 */
export function AgentPersona({
  value: valueProp,
  defaultValue,
  onValueChange,
  voices,
  tools,
  maxTools = 5,
  looks = PERSONA_LOOKS,
  greetings = PERSONA_GREETINGS,
  labels: labelOverrides,
  onSave,
  onCancel,
  icon = Robot,
  title = "New agent",
  subtitle,
  className,
}: AgentPersonaProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const toneLabels: Record<ToneBucket, string> = {
    formal: labels.toneFormal,
    friendly: labels.toneFriendly,
    casual: labels.toneCasual,
  };
  const lengthLabels: Record<LengthBucket, string> = {
    brief: labels.lengthBrief,
    balanced: labels.lengthBalanced,
    detailed: labels.lengthDetailed,
  };
  const reduce = useReducedMotion();
  const toolsLabelId = useId();
  const [inner, setInner] = useState<AgentPersonaValue>(() => ({
    name: "",
    lookId: looks[0]?.id ?? "",
    tone: 50,
    length: 50,
    voiceId: voices[0]?.id ?? "",
    toolIds: [],
    ...defaultValue,
  }));
  const value = valueProp ?? inner;
  const set = (patch: Partial<AgentPersonaValue>) => {
    const next = { ...value, ...patch };
    if (!valueProp) setInner(next);
    onValueChange?.(next);
  };

  const lookIndex = Math.max(
    0,
    looks.findIndex((l) => l.id === value.lookId),
  );
  const look = looks[lookIndex] ?? PERSONA_LOOKS[0];
  // Which way the avatar turned last, so the glyph slides in from that side.
  const [dir, setDir] = useState(1);
  const cycle = (step: number) => {
    setDir(step);
    set({ lookId: looks[(lookIndex + step + looks.length) % looks.length].id });
  };

  const voice = voices.find((v) => v.id === value.voiceId) ?? voices[0];
  const tb = toneBucket(value.tone);
  const lb = lengthBucket(value.length);
  const displayName = value.name.trim() || labels.unnamedAgent;
  const greeting = greetings[tb][lb].replaceAll("{name}", displayName);

  const on = new Set(value.toolIds);
  const atLimit = on.size >= maxTools;
  const toggleTool = (id: string) => {
    if (on.has(id)) set({ toolIds: value.toolIds.filter((t) => t !== id) });
    else if (!atLimit) set({ toolIds: [...value.toolIds, id] });
  };
  const enabledTools = tools.filter((t) => on.has(t.id));

  // The bubble's height follows its text, so a longer greeting grows instead of jumping.
  const bubbleRef = useRef<HTMLDivElement>(null);
  const [bubbleH, setBubbleH] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = bubbleRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBubbleH(entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const canSave = value.name.trim().length > 0;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-3xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={
            subtitle ??
            (value.name.trim() ? labels.draftNamed(value.name.trim()) : labels.draft)
          }
        />

        <div className="grid gap-1.5 @2xl:grid-cols-[minmax(0,1fr)_17rem]">
          <Panel className="flex flex-col gap-5 p-4 @max-sm:p-3 @lg:p-5">
            {/* Identity. */}
            <div className="flex items-end gap-3">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={(e) => cycle(e.shiftKey ? -1 : 1)}
                  aria-label={labels.avatarLookAria(lookIndex + 1, looks.length)}
                  className="block rounded-[30%] transition-[scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.96]"
                >
                  <span className="relative block size-14 overflow-hidden rounded-[30%]">
                    <AnimatePresence initial={false} custom={dir} mode="popLayout">
                      <motion.span
                        key={look.id}
                        custom={dir}
                        variants={{
                          from: (d: number) => ({
                            opacity: 0,
                            x: reduce ? 0 : d * 14,
                            scale: 0.92,
                          }),
                          to: { opacity: 1, x: 0, scale: 1 },
                          gone: (d: number) => ({
                            opacity: 0,
                            x: reduce ? 0 : d * -14,
                            scale: 0.92,
                          }),
                        }}
                        initial="from"
                        animate="to"
                        exit="gone"
                        transition={{ duration: 0.22, ease: EASE_OUT }}
                        className="absolute inset-0 flex"
                      >
                        <Avatar
                          name={displayName}
                          src={personaAvatarSrc(look)}
                          kind="agent"
                          className="size-14"
                        />
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </button>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -end-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full bg-surface-raised p-[3px] text-muted-foreground"
                >
                  <motion.span
                    key={lookIndex}
                    initial={reduce ? false : { rotate: -120 * dir }}
                    animate={{ rotate: 0 }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                    className="flex"
                  >
                    <ArrowsClockwise weight="bold" className="size-3" />
                  </motion.span>
                </span>
              </div>
              <TextField
                label={labels.nameLabel}
                value={value.name}
                placeholder={labels.namePlaceholder}
                maxLength={32}
                onChange={(e) => set({ name: e.target.value })}
                className="min-w-0 flex-1"
              />
            </div>

            {/* Personality. */}
            <div className="flex flex-col gap-3">
              <Slider
                label={labels.toneLabel}
                value={value.tone}
                defaultValue={value.tone}
                onValueChange={(tone) => set({ tone })}
                format={(v) => toneLabels[toneBucket(v)]}
                marks={[
                  { value: 0, label: labels.toneFormal },
                  { value: 100, label: labels.toneCasual },
                ]}
              />
              <Slider
                label={labels.lengthLabel}
                value={value.length}
                defaultValue={value.length}
                onValueChange={(length) => set({ length })}
                format={(v) => lengthLabels[lengthBucket(v)]}
                marks={[
                  { value: 0, label: labels.lengthBrief },
                  { value: 100, label: labels.lengthDetailed },
                ]}
              />
            </div>

            {/* Voice. */}
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className={sectionLabel}>{labels.voiceLabel}</span>
                {voice?.hint && (
                  <span className="truncate px-1 text-xs text-muted-foreground">
                    {voice.hint}
                  </span>
                )}
              </div>
              <Segmented
                label={labels.voiceLabel}
                options={voices.map((v) => ({ value: v.id, label: v.label }))}
                value={value.voiceId}
                onValueChange={(voiceId) => set({ voiceId })}
                className="self-start @max-[22rem]:self-stretch @max-[22rem]:overflow-x-auto"
              />
            </div>

            {/* Tools. */}
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <span id={toolsLabelId} className={sectionLabel}>
                  {labels.toolsLabel}
                </span>
                <span
                  aria-live="polite"
                  className={cn(
                    "flex items-center gap-2 px-1 text-xs tabular-nums transition-colors duration-150",
                    atLimit ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <span aria-hidden="true" className="flex gap-0.5">
                    {Array.from({ length: maxTools }, (_, i) => (
                      <span
                        key={i}
                        className={cn(
                          "h-1.5 w-2.5 rounded-full transition-colors duration-200",
                          i < on.size ? "bg-brand" : "bg-foreground/[0.12]",
                        )}
                      />
                    ))}
                  </span>
                  <span className="inline-flex">
                    {labels.ofMaxTools(<RollingNumber value={on.size} />, maxTools)}
                  </span>
                </span>
              </div>
              <div
                role="group"
                aria-labelledby={toolsLabelId}
                className="flex flex-wrap gap-1.5"
              >
                {tools.map((t) => {
                  const active = on.has(t.id);
                  const blocked = !active && atLimit;
                  const ToolIcon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      aria-disabled={blocked || undefined}
                      title={blocked ? labels.toolLimitTitle(maxTools) : undefined}
                      onClick={() => toggleTool(t.id)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full ps-2.5 pe-3 text-[0.8125rem] font-medium whitespace-nowrap transition-[background-color,color,opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "bg-brand/15 text-brand hover:bg-brand/20 active:scale-[0.97]"
                          : "bg-foreground/[0.05] text-muted-foreground",
                        !active &&
                          !blocked &&
                          "hover:bg-foreground/[0.08] hover:text-foreground active:scale-[0.97]",
                        blocked && "cursor-not-allowed opacity-40",
                      )}
                    >
                      <ToolIcon weight="fill" aria-hidden="true" className="size-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <AnimatePresence initial={false}>
                {atLimit && (
                  <motion.p
                    key="limit"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto", transition: enter }}
                    exit={{ opacity: 0, height: 0, transition: exit }}
                    className="overflow-hidden px-1 text-xs text-muted-foreground"
                  >
                    {labels.toolLimitReached}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </Panel>

          {/* Live preview. */}
          <Panel className="flex flex-col p-4 @max-sm:p-3 @lg:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h4 className="text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
                {labels.preview}
              </h4>
              <span className="flex items-center gap-1.5 font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand" />
                {labels.live}
              </span>
            </div>

            <div className="flex gap-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={look.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1, transition: enter }}
                  exit={{ opacity: 0, scale: 0.9, transition: exit }}
                  className="flex shrink-0"
                >
                  <Avatar
                    name={displayName}
                    src={personaAvatarSrc(look)}
                    kind="agent"
                    size="sm"
                  />
                </motion.span>
              </AnimatePresence>
              <div className="min-w-0 flex-1">
                <p className="mb-1.5 flex min-w-0 items-baseline gap-1.5 text-[0.8125rem]">
                  <span
                    className={cn(
                      "truncate font-medium",
                      !value.name.trim() && "text-muted-foreground",
                    )}
                  >
                    {value.name.trim() || labels.unnamed}
                  </span>
                </p>
                <motion.div
                  animate={bubbleH === null ? undefined : { height: bubbleH + 20 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className="overflow-hidden rounded-2xl rounded-ss-md bg-foreground/[0.06]"
                >
                  <div ref={bubbleRef} className="relative px-3 pt-2.5">
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.p
                        key={`${tb}-${lb}`}
                        aria-live="polite"
                        initial={{ opacity: 0, filter: "blur(6px)" }}
                        animate={{
                          opacity: 1,
                          filter: "blur(0px)",
                          transition: { duration: 0.26, ease: EASE_OUT },
                        }}
                        exit={{
                          opacity: 0,
                          filter: "blur(6px)",
                          transition: { duration: 0.16, ease: EASE_OUT },
                        }}
                        className="text-[0.8125rem] leading-relaxed text-pretty"
                      >
                        {greeting}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </motion.div>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className="rounded-md bg-foreground/[0.05] px-1.5 py-0.5 font-mono text-[0.625rem] tracking-[0.04em] text-muted-foreground uppercase">
                    {toneLabels[tb]}
                  </span>
                  <span className="rounded-md bg-foreground/[0.05] px-1.5 py-0.5 font-mono text-[0.625rem] tracking-[0.04em] text-muted-foreground uppercase">
                    {lengthLabels[lb]}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-1.5 @2xl:mt-auto">
              {voice && (
                <Inset className="p-3">
                  <div className="mb-2.5 flex items-baseline justify-between gap-3">
                    <p className="font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
                      {labels.voiceLabel}
                    </p>
                    <p className="truncate text-xs">
                      <span className="font-medium">{voice.label}</span>
                    </p>
                  </div>
                  <div
                    dir="ltr"
                    aria-hidden="true"
                    className="flex h-6 items-center justify-between gap-[3px]"
                  >
                    {waveform(voice.id).map((h, i) => (
                      <motion.span
                        key={i}
                        initial={false}
                        animate={{ scaleY: h }}
                        transition={{
                          duration: 0.32,
                          ease: EASE_OUT,
                          delay: reduce ? 0 : i * 0.008,
                        }}
                        className="h-full max-w-[3px] min-w-px flex-1 rounded-full bg-foreground/35"
                      />
                    ))}
                  </div>
                </Inset>
              )}
              <Inset className="p-3">
                <p className="mb-2 font-mono text-[0.625rem] tracking-[0.06em] text-muted-foreground uppercase">
                  {labels.canUse}
                </p>
                <ul
                  className="flex min-h-7 flex-wrap gap-1.5"
                  aria-label={labels.canUseAria}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {enabledTools.map((t) => {
                      const ToolIcon = t.icon;
                      return (
                        <motion.li
                          key={t.id}
                          layout
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1, transition: enter }}
                          exit={{ opacity: 0, scale: 0.85, transition: exit }}
                          title={t.label}
                          className="flex size-7 items-center justify-center rounded-lg bg-brand/15 text-brand"
                        >
                          <ToolIcon
                            weight="fill"
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          <span className="sr-only">{t.label}</span>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                  {!enabledTools.length && (
                    <li className="flex h-7 items-center text-xs text-muted-foreground">
                      {labels.noTools}
                    </li>
                  )}
                </ul>
              </Inset>
            </div>
          </Panel>
        </div>

        {(onSave || onCancel) && (
          <div className="flex flex-wrap items-center justify-end gap-2 ps-1 pe-1 pt-2 pb-0.5">
            {onCancel && (
              <Button variant="quiet" onClick={onCancel}>
                {labels.cancel}
              </Button>
            )}
            {onSave && (
              <Button
                variant="primary"
                icon={Check}
                iconWeight="bold"
                disabled={!canSave}
                onClick={() => onSave(value)}
                className="@max-sm:flex-1"
              >
                {labels.saveAgent}
              </Button>
            )}
          </div>
        )}
      </Shell>
    </MotionConfig>
  );
}
