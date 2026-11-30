"use client";

import {
  ArrowBendDownRight,
  ChatCircleText,
  CheckCircle,
  Lightbulb,
  MagnifyingGlass,
  Receipt,
  Scroll,
  ShieldCheck,
  Tag,
  UserSwitch,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/agent-avatar";
import { ChartCard, type ChartCardLabels } from "@/components/ui/chart-card";
import {
  ChatThread,
  type ChatThreadLabels,
  type ThreadMessage,
} from "@/components/ui/chat-thread";
import {
  ConfirmationCard,
  type ConfirmationCardLabels,
  type ConfirmationStatus,
} from "@/components/ui/confirmation-card";
import { Spinner } from "@/components/ui/loader";
import { StatusPill } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import {
  ToolApprovalQueue,
  type ToolApprovalQueueLabels,
  type ToolApprovalRequest,
} from "@/components/ui/tool-approval-queue";
import {
  VoiceSession,
  type VoiceActivity,
  type VoiceSessionLabels,
  type VoiceTurn,
} from "@/components/ui/voice-session";
import { EASE_OUT } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import {
  streamText,
  useMockRun,
  wait,
  type MockStep,
} from "@/registry/use-mock-run/use-mock-run";

/*
 * The live product moments on the Hollis landing. Each one waits until it
 * scrolls into view, then plays its script once. With `autoplay` off (paused
 * thumbnails) they show their finished state instead.
 */

export type HollisMomentsLabels = {
  hero: {
    customer: string;
    opening: string;
    reply: string;
    askRefund: string;
    confirmPrompt: string;
    brandName: string;
    brandSubtitle: string;
    online: string;
    behindReply: string;
    working: string;
    done: string;
    steps: { label: string; meta: string }[];
    moodLabel: string;
    moodRelieved: string;
    moodUpset: string;
    costLabel: string;
    outcomeLabel: string;
    resolvedIn: string;
    workingOnIt: string;
    resolvedPill: string;
    openPill: string;
    cardTitle: string;
    cardSubtitle: string;
    lampLabel: string;
    lampDetail: string;
    shippingLabel: string;
    doneAt: string;
    confirmLabel: string;
    doneLabel: string;
    chatLabels?: Partial<ChatThreadLabels>;
    confirmationLabels?: Partial<ConfirmationCardLabels>;
  };
  voice: {
    title: string;
    subtitle: string;
    v1: string;
    v2: string;
    offer: string;
    cutWords: number;
    pick: string;
    confirm: string;
    voiceLabels?: Partial<VoiceSessionLabels>;
  };
  actions: {
    refundTitle: string;
    rebookTitle: string;
    creditTitle: string;
    queueLabels?: Partial<ToolApprovalQueueLabels>;
  };
  handoff: {
    ariaLabel: string;
    title: string;
    subtitle: string;
    joined: string;
    routing: string;
    customerName: string;
    customerMeta: string;
    frustrated: string;
    wantsLabel: string;
    wantsText: string;
    alreadyLabel: string;
    tried: string[];
    suggestedReplyLabel: string;
    suggestedReply: string;
    send: string;
    edit: string;
  };
  insights: {
    chartTitle: string;
    chartSubtitle: string;
    seriesLabel: string;
    weeks: string[];
    chartLabels?: Partial<ChartCardLabels>;
    rows: { title: string; meta: string }[];
  };
};

export const defaultMomentsLabels: HollisMomentsLabels = {
  hero: {
    customer: "Dana Whitfield",
    opening: "My Aster lamp arrived with a cracked shade. Order LH-20417.",
    reply:
      "I'm sorry, Dana — that's not the welcome it deserved. I found it: Aster table lamp, delivered Tuesday. I can ship a new shade by Friday, or refund the lamp in full. Which would you prefer?",
    askRefund: "A refund, please. I'll pick a different lamp.",
    confirmPrompt: "Done on my side — confirm and the refund is on its way.",
    brandName: "Larkspur Home",
    brandSubtitle: "Hollis · usually replies in seconds",
    online: "Online",
    behindReply: "Behind the reply",
    working: "Working",
    done: "Done",
    steps: [
      { label: "Looked up order LH-20417", meta: "0.4s" },
      { label: "Returns policy: within 30 days", meta: "Policy 4.2" },
      { label: "$160 is under your $200 limit", meta: "Auto-approve" },
      { label: "Refunded to Visa ending 4417", meta: "RF-88213" },
      { label: "Tagged damaged in transit", meta: "Warehouse told" },
    ],
    moodLabel: "Customer mood",
    moodRelieved: "Relieved",
    moodUpset: "Upset",
    costLabel: "Cost of this chat",
    outcomeLabel: "Outcome",
    resolvedIn: "Resolved in 1m 52s",
    workingOnIt: "Working on it…",
    resolvedPill: "Resolved",
    openPill: "Open",
    cardTitle: "Refund LH-20417",
    cardSubtitle: "Back to Visa ending 4417",
    lampLabel: "Aster table lamp",
    lampDetail: "Oat linen",
    shippingLabel: "Original shipping",
    doneAt: "3–5 days",
    confirmLabel: "Refund $160",
    doneLabel: "Refunded",
  },
  voice: {
    title: "Inbound call",
    subtitle: "Marcus Bell · support line",
    v1: "Thanks for calling Larkspur Home, this is Hollis. How can I help?",
    v2: "My sofa's coming Thursday, but I won't be home after all.",
    offer:
      "No problem, Marcus. I can move it to Saturday between nine and noon, or Monday afternoon from one to five. Which works",
    cutWords: 16,
    pick: "Saturday morning's perfect.",
    confirm:
      "Done. Saturday, nine to noon, and the crew will call thirty minutes out. I've texted you the new slot.",
  },
  actions: {
    refundTitle: "Refund $412.00 to Priya Anand",
    rebookTitle: "Move Marcus Bell's sofa delivery to Saturday",
    creditTitle: "Add $15 goodwill credit for a late order",
  },
  handoff: {
    ariaLabel: "Handoff to a person",
    title: "Handed to Priya Raman",
    subtitle: "Order issues · warm transfer",
    joined: "Priya joined",
    routing: "Routing",
    customerName: "Owen Gallagher",
    customerMeta: "Home+ member since 2023 · 7 orders · $2,340 lifetime",
    frustrated: "Frustrated",
    wantsLabel: "Wants",
    wantsText:
      "The missing leg for his Linden dining table before guests arrive on Saturday.",
    alreadyLabel: "Hollis already",
    tried: [
      "Reset the delivery address on the order",
      "Offered a replacement for the missing leg",
      "Checked the carrier: parcel split in two",
    ],
    suggestedReplyLabel: "Suggested first reply",
    suggestedReply:
      "“Hi Owen, Priya here. I can courier the leg from our Leeds store tomorrow by 6 pm — shall I book it?”",
    send: "Send",
    edit: "Edit",
  },
  insights: {
    chartTitle: "Resolved without a person",
    chartSubtitle: "Share of conversations · last 8 weeks",
    seriesLabel: "Resolved by Hollis",
    weeks: ["Sep 22", "Sep 29", "Oct 6", "Oct 13", "Oct 20", "Oct 27", "Nov 3", "Nov 10"],
    rows: [
      { title: "3 answers drafted from team replies", meta: "Review" },
      { title: "“Assembly help” asked 412×, no article", meta: "Write" },
    ],
  },
};

type Mode = "start" | "play" | "still";

/**
 * Plays once the block is on screen (`amount` of it); the script remounts with a
 * fresh key so it starts from the top.
 */
function useMode(autoplay: boolean, amount: number | "some" = 0.35) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount });
  const mode: Mode = !autoplay ? "still" : inView ? "play" : "start";
  return [ref, mode] as const;
}

// Fixed clock so the prerendered page and the browser agree.
const base = Date.parse("2026-11-14T15:20:00Z");
const at = (minute: number) => new Date(base + minute * 60_000).toISOString();

/* ------------------------------------------------------------------ Hero */

type HeroState = {
  messages: ThreadMessage[];
  card: ConfirmationStatus | null;
  /** Steps finished on the right; the next one shows a spinner while `working`. */
  done: number;
  working: boolean;
};

const STEP_ICONS = [MagnifyingGlass, Scroll, ShieldCheck, Receipt, Tag];

function heroScript(h: HollisMomentsLabels["hero"]): MockStep<HeroState>[] {
  const askRefund: ThreadMessage = {
    id: "c2",
    role: "user",
    author: h.customer,
    at: at(1),
    content: h.askRefund,
  };
  const set = (patch: Partial<HeroState>, delay = 0): MockStep<HeroState> => ({
    delay,
    apply: (s) => ({ ...s, ...patch }),
  });
  const push = (m: ThreadMessage, delay = 0): MockStep<HeroState> => ({
    delay,
    apply: (s) => ({ ...s, messages: [...s.messages, m] }),
  });
  return [
    set({ working: true }, 700),
    set({ done: 1 }, 700),
    push({ id: "h1", role: "assistant", at: at(0), content: "", streaming: true }, 200),
    ...streamText<HeroState>(
      h.reply,
      (s, content) => ({
        ...s,
        messages: s.messages.map((m) => (m.id === "h1" ? { ...m, content } : m)),
      }),
      { interval: 22 },
    ),
    {
      delay: 0,
      apply: (s) => ({
        ...s,
        messages: s.messages.map((m) => (m.id === "h1" ? { ...m, streaming: false } : m)),
      }),
    },
    push(askRefund, 1300),
    set({ done: 2 }, 600),
    set({ done: 3 }, 700),
    push(
      {
        id: "h2",
        role: "assistant",
        at: at(1),
        content: h.confirmPrompt,
      },
      300,
    ),
    set({ card: "review" }, 500),
    set({ card: "confirming" }, 1900),
    set({ card: "done", done: 4 }, 1100),
    set({ done: 5, working: false }, 800),
  ];
}

export function HeroMoment({
  autoplay = true,
  labels,
}: {
  autoplay?: boolean;
  labels?: Partial<HollisMomentsLabels["hero"]>;
}) {
  // The hero starts as soon as any of it shows, even if it only peeks above the fold.
  const [ref, mode] = useMode(autoplay, "some");
  const h = { ...defaultMomentsLabels.hero, ...labels };
  return (
    <div ref={ref}>
      <HeroRun key={mode} mode={mode} h={h} />
    </div>
  );
}

function HeroRun({ mode, h }: { mode: Mode; h: HollisMomentsLabels["hero"] }) {
  const opening: ThreadMessage = {
    id: "c1",
    role: "user",
    author: h.customer,
    at: at(0),
    content: h.opening,
  };
  const askRefund: ThreadMessage = {
    id: "c2",
    role: "user",
    author: h.customer,
    at: at(1),
    content: h.askRefund,
  };
  const heroStart: HeroState = {
    messages: [opening],
    card: null,
    done: 0,
    working: false,
  };
  const heroStill: HeroState = {
    messages: [
      opening,
      { id: "h1", role: "assistant", at: at(0), content: h.reply },
      askRefund,
      { id: "h2", role: "assistant", at: at(1), content: h.confirmPrompt },
    ],
    card: "done",
    done: 5,
    working: false,
  };

  const { state, setState } = useMockRun<HeroState>(
    mode === "still" ? heroStill : heroStart,
    mode === "play" ? heroScript(h) : [],
    { autoplay: mode === "play" },
  );
  const reduce = useReducedMotion();

  const messages: ThreadMessage[] = state.card
    ? [
        ...state.messages,
        {
          id: "card",
          role: "assistant",
          at: at(1),
          content: (
            <ConfirmationCard
              className="mt-1 max-w-sm"
              data={{
                title: h.cardTitle,
                subtitle: h.cardSubtitle,
                items: [
                  {
                    id: "lamp",
                    label: h.lampLabel,
                    detail: h.lampDetail,
                    amount: 148,
                  },
                  { id: "ship", label: h.shippingLabel, amount: 12 },
                ],
                reference: "RF-88213",
                doneAt: h.doneAt,
              }}
              status={state.card}
              onConfirm={() => setState((s) => ({ ...s, card: "confirming" }))}
              confirmLabel={h.confirmLabel}
              doneLabel={h.doneLabel}
              labels={h.confirmationLabels}
            />
          ),
        },
      ]
    : state.messages;

  const resolved = state.done === h.steps.length;

  return (
    <div className="grid gap-2 @4xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <Panel className="flex h-[34rem] flex-col overflow-hidden @4xl:h-[36rem]">
        <div className="flex items-center gap-3 px-4 pt-4 pb-2">
          <span className="flex size-9 items-center justify-center rounded-[30%] bg-brand/15 font-semibold text-brand">
            L
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9375rem] font-medium">{h.brandName}</p>
            <p className="truncate text-[0.8125rem] text-muted-foreground">
              {h.brandSubtitle}
            </p>
          </div>
          <StatusPill tone="positive" size="sm">
            {h.online}
          </StatusPill>
        </div>
        <div className="min-h-0 flex-1">
          <ChatThread
            bare
            agentName="Hollis"
            userName={h.customer}
            data={{ messages }}
            labels={h.chatLabels}
            contentClassName="px-4 @md:px-5"
          />
        </div>
      </Panel>

      <Panel className="flex flex-col p-4 @md:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[0.8125rem] font-medium text-muted-foreground">
            {h.behindReply}
          </p>
          <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
            {state.done}/{h.steps.length}
          </span>
        </div>
        <ol className="mt-4 flex flex-col gap-1">
          {h.steps.map((step, i) => {
            const isDone = i < state.done;
            const isWorking = state.working && i === state.done;
            const Icon = STEP_ICONS[i] ?? Tag;
            return (
              <li
                key={step.label}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-[background-color,opacity] duration-300",
                  isDone || isWorking ? "opacity-100" : "opacity-35",
                  isWorking && "bg-foreground/[0.04]",
                )}
              >
                <span className="relative flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/[0.05] text-muted-foreground">
                  <Icon weight="fill" className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{step.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {step.meta}
                  </span>
                </span>
                <span className="flex size-5 shrink-0 items-center justify-center">
                  {isWorking ? (
                    <Spinner size="sm" label={h.working} />
                  ) : isDone ? (
                    <motion.span
                      initial={reduce || mode === "still" ? false : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, ease: EASE_OUT }}
                    >
                      <CheckCircle
                        weight="fill"
                        className="size-[1.125rem] text-positive"
                        aria-label={h.done}
                      />
                    </motion.span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
          {[
            { label: h.moodLabel, value: resolved ? h.moodRelieved : h.moodUpset },
            { label: h.costLabel, value: resolved ? "$0.70" : "—", ltr: true },
          ].map((tile) => (
            <Inset key={tile.label} className="p-3.5">
              <p className="text-xs text-muted-foreground">{tile.label}</p>
              <p
                dir={tile.ltr ? "ltr" : undefined}
                className="mt-0.5 truncate text-[0.9375rem] font-medium tabular-nums"
              >
                {tile.value}
              </p>
            </Inset>
          ))}
          <Inset className="col-span-2 flex items-center gap-3 p-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{h.outcomeLabel}</p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={resolved ? "resolved" : "open"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="truncate text-[0.9375rem] font-medium"
                >
                  {resolved ? h.resolvedIn : h.workingOnIt}
                </motion.p>
              </AnimatePresence>
            </div>
            <StatusPill tone={resolved ? "positive" : "neutral"} size="sm">
              {resolved ? h.resolvedPill : h.openPill}
            </StatusPill>
          </Inset>
        </div>
      </Panel>
    </div>
  );
}

/* ----------------------------------------------------------------- Voice */

type VoiceState = { activity: VoiceActivity; turns: VoiceTurn[] };

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

function speak(
  id: string,
  speaker: "user" | "agent",
  text: string,
  { upTo = words(text), pace = 200 } = {},
): MockStep<VoiceState>[] {
  const out: MockStep<VoiceState>[] = [
    {
      delay: 0,
      apply: (s) => ({
        activity: speaker,
        turns: [...s.turns, { id, speaker, text, spoken: 0 }],
      }),
    },
  ];
  for (let w = 1; w <= upTo; w++) {
    out.push({
      delay:
        pace +
        ((w * 7919) % 5) * 22 +
        (/[.,?]$/.test(text.split(" ")[w - 2] ?? "") ? 170 : 0),
      apply: (s) => ({
        ...s,
        turns: s.turns.map((t) => (t.id === id ? { ...t, spoken: w } : t)),
      }),
    });
  }
  return out;
}

const finishTurn = (id: string): MockStep<VoiceState> => ({
  delay: 240,
  apply: (s) => ({
    ...s,
    turns: s.turns.map((t) => (t.id === id ? { ...t, spoken: undefined } : t)),
  }),
});

const setActivity = (activity: VoiceActivity, delay = 0): MockStep<VoiceState> => ({
  delay,
  apply: (s) => ({ ...s, activity }),
});

function voiceScript(v: HollisMomentsLabels["voice"]): MockStep<VoiceState>[] {
  const cut = Math.min(v.cutWords, words(v.offer));
  return [
    setActivity("thinking", 500),
    wait(800),
    ...speak("v3", "agent", v.offer, { upTo: cut }),
    // Caller answers before Hollis finishes; the line is cut and marked.
    {
      delay: 150,
      apply: (s) => ({
        activity: "user",
        turns: s.turns.map((t) =>
          t.id === "v3"
            ? {
                ...t,
                text: v.offer.split(" ").slice(0, cut).join(" "),
                spoken: undefined,
                interrupted: true,
              }
            : t,
        ),
      }),
    },
    ...speak("v4", "user", v.pick, { pace: 240 }),
    finishTurn("v4"),
    setActivity("thinking", 200),
    wait(700),
    ...speak("v5", "agent", v.confirm),
    finishTurn("v5"),
    setActivity("listening", 100),
  ];
}

function speech(t: number, seed: number) {
  const syllable = Math.abs(Math.sin(t / 88 + seed));
  const phrase = 0.6 + 0.4 * Math.sin(t / 640 + seed * 2);
  const gap = Math.sin(t / 410 + seed * 3) > 0.88 ? 0.12 : 1;
  return Math.min(1, (0.2 + 0.8 * syllable) * phrase * gap + Math.random() * 0.08);
}

export function VoiceMoment({
  autoplay = true,
  labels,
}: {
  autoplay?: boolean;
  labels?: Partial<HollisMomentsLabels["voice"]>;
}) {
  const [ref, mode] = useMode(autoplay);
  const v = { ...defaultMomentsLabels.voice, ...labels };
  return (
    <div ref={ref} className="flex w-full justify-center">
      <VoiceRun key={mode} mode={mode} v={v} />
    </div>
  );
}

function VoiceRun({ mode, v }: { mode: Mode; v: HollisMomentsLabels["voice"] }) {
  const earlier: VoiceTurn[] = [
    { id: "v1", speaker: "agent", text: v.v1 },
    { id: "v2", speaker: "user", text: v.v2 },
  ];
  const cut = Math.min(v.cutWords, words(v.offer));
  const still: VoiceState = {
    activity: "listening",
    turns: [
      ...earlier,
      {
        id: "v3",
        speaker: "agent",
        text: v.offer.split(" ").slice(0, cut).join(" "),
        interrupted: true,
      },
      { id: "v4", speaker: "user", text: v.pick },
      { id: "v5", speaker: "agent", text: v.confirm },
    ],
  };

  const { state } = useMockRun<VoiceState>(
    mode === "still" ? still : { activity: "listening", turns: earlier },
    mode === "play" ? voiceScript(v) : [],
    { autoplay: mode === "play" },
  );
  const [startedAt] = useState(() => Date.now() - 41_000);
  const activity = useRef(state.activity);
  useLayoutEffect(() => {
    activity.current = state.activity;
  });
  const [getLevel] = useState(() => () => {
    const t = performance.now();
    const a = activity.current;
    if (a === "user") return speech(t, 1.7);
    if (a === "agent") return speech(t, 0.4) * 0.92;
    return 0.12 + Math.random() * 0.1;
  });

  return (
    <VoiceSession
      className="max-w-lg"
      agentName="Hollis"
      title={v.title}
      subtitle={v.subtitle}
      activity={state.activity}
      getLevel={getLevel}
      turns={state.turns}
      startedAt={startedAt}
      labels={v.voiceLabels}
      onEnd={() => {}}
    />
  );
}

/* --------------------------------------------------------------- Actions */

function buildActionRequests(a: HollisMomentsLabels["actions"]): ToolApprovalRequest[] {
  return [
    {
      id: "refund",
      tool: "payments.refund",
      title: a.refundTitle,
      risk: "high",
      agent: "Hollis",
      payload: {
        kind: "json",
        args: {
          order: "LH-19882",
          amount: 412,
          reason: "Two chairs scratched",
          limit: "Over $200 auto-approve",
        },
      },
    },
    {
      id: "rebook",
      tool: "delivery.reschedule",
      title: a.rebookTitle,
      risk: "medium",
      agent: "Hollis",
      payload: {
        kind: "json",
        args: { order: "LH-20102", from: "Thu 1–5 pm", to: "Sat 9–12 am", fee: 0 },
      },
    },
    {
      id: "credit",
      tool: "account.credit",
      title: a.creditTitle,
      risk: "low",
      agent: "Hollis",
      payload: {
        kind: "json",
        args: { customer: "Jonah Reyes", amount: 15, note: "Arrived 4 days late" },
      },
    },
  ];
}

type ActionsState = { data: ToolApprovalRequest[]; selected: string[] };

const resolveRequests =
  (ids: string[], status: "approved" | "denied") => (s: ActionsState) => ({
    data: s.data.map((r) => (ids.includes(r.id) ? { ...r, status } : r)),
    selected: s.selected.filter((id) => !ids.includes(id)),
  });

export function ActionsMoment({
  autoplay = true,
  labels,
}: {
  autoplay?: boolean;
  labels?: Partial<HollisMomentsLabels["actions"]>;
}) {
  const [ref, mode] = useMode(autoplay);
  const a = { ...defaultMomentsLabels.actions, ...labels };
  return (
    // Fixed height, anchored to the top: the queue grows downward as requests
    // arrive instead of the whole block re-centering.
    <div ref={ref} className="flex min-h-[27rem] w-full items-start justify-center">
      <ActionsRun key={mode} mode={mode} a={a} />
    </div>
  );
}

function ActionsRun({ mode, a }: { mode: Mode; a: HollisMomentsLabels["actions"] }) {
  const requests = buildActionRequests(a);
  const script: MockStep<ActionsState>[] = [
    ...requests.slice(1).map((r, i) => ({
      delay: i ? 650 : 500,
      apply: (s: ActionsState) => ({ ...s, data: [...s.data, r] }),
    })),
    wait(1200),
    { delay: 0, apply: (s) => ({ ...s, selected: ["credit"] }) },
    { delay: 500, apply: (s) => ({ ...s, selected: ["credit", "rebook"] }) },
    { delay: 1300, apply: resolveRequests(["credit", "rebook"], "approved") },
  ];

  const { state, setState } = useMockRun<ActionsState>(
    {
      data:
        mode === "still"
          ? requests.map((r) =>
              r.id === "refund" ? r : { ...r, status: "approved" as const },
            )
          : requests.slice(0, 1),
      selected: [],
    },
    mode === "play" ? script : [],
    { autoplay: mode === "play" },
  );

  return (
    <ToolApprovalQueue
      className="max-w-lg"
      data={state.data}
      defaultExpanded="refund"
      selected={state.selected}
      onSelectedChange={(selected) => setState((s) => ({ ...s, selected }))}
      onUndo={(request) =>
        setState((s) => ({
          ...s,
          data: s.data.map((r) =>
            r.id === request.id ? { ...r, status: "pending" } : r,
          ),
        }))
      }
      labels={a.queueLabels}
    />
  );
}

/* --------------------------------------------------------------- Handoff */

export function HandoffMoment({
  autoplay = true,
  labels,
}: {
  autoplay?: boolean;
  labels?: Partial<HollisMomentsLabels["handoff"]>;
}) {
  const [ref, mode] = useMode(autoplay);
  const h = { ...defaultMomentsLabels.handoff, ...labels };
  return (
    <div ref={ref} className="flex w-full justify-center">
      <HandoffRun key={mode} mode={mode} h={h} />
    </div>
  );
}

type HandoffState = { shown: number; joined: boolean };

function HandoffRun({ mode, h }: { mode: Mode; h: HollisMomentsLabels["handoff"] }) {
  const reduce = useReducedMotion();
  const total = 4;
  const { state } = useMockRun<HandoffState>(
    mode === "still" ? { shown: total, joined: true } : { shown: 0, joined: false },
    mode === "play"
      ? [
          ...Array.from({ length: total }, (_, i) => ({
            delay: i ? 450 : 400,
            apply: (s: HandoffState) => ({ ...s, shown: i + 1 }),
          })),
          { delay: 1400, apply: (s) => ({ ...s, joined: true }) },
        ]
      : [],
    { autoplay: mode === "play" },
  );

  const block = (i: number, children: React.ReactNode) => (
    <motion.div
      initial={false}
      animate={state.shown > i ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : 8 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );

  return (
    <Shell aria-label={h.ariaLabel} className="max-w-lg">
      <ShellHeader
        icon={UserSwitch}
        title={h.title}
        subtitle={h.subtitle}
        aside={
          <StatusPill tone={state.joined ? "positive" : "brand"} size="sm">
            {state.joined ? h.joined : h.routing}
          </StatusPill>
        }
      />
      <Panel className="flex flex-col gap-4 p-4 @md:p-5">
        {block(
          0,
          <div className="flex items-start gap-3">
            <Avatar name={h.customerName} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{h.customerName}</p>
              <p className="text-[0.8125rem] text-muted-foreground">{h.customerMeta}</p>
            </div>
            <StatusPill tone="warning" size="sm">
              {h.frustrated}
            </StatusPill>
          </div>,
        )}
        {block(
          1,
          <div>
            <p className="text-xs font-medium text-muted-foreground">{h.wantsLabel}</p>
            <p className="mt-1 text-[0.9375rem] text-pretty">{h.wantsText}</p>
          </div>,
        )}
        {block(
          2,
          <div>
            <p className="text-xs font-medium text-muted-foreground">{h.alreadyLabel}</p>
            <ul className="mt-1.5 flex flex-col gap-1.5">
              {h.tried.map((line) => (
                <li key={line} className="flex items-center gap-2 text-sm">
                  <CheckCircle
                    weight="fill"
                    className="size-4 shrink-0 text-positive"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">{line}</span>
                </li>
              ))}
            </ul>
          </div>,
        )}
        {block(
          3,
          <Inset className="p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ArrowBendDownRight
                weight="bold"
                className="size-3.5 rtl:-scale-x-100"
                aria-hidden="true"
              />
              {h.suggestedReplyLabel}
            </p>
            <p className="mt-1.5 text-sm text-pretty">{h.suggestedReply}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="primary">{h.send}</Button>
              <Button>{h.edit}</Button>
            </div>
          </Inset>,
        )}
      </Panel>
    </Shell>
  );
}

/* -------------------------------------------------------------- Insights */

const INSIGHT_ICONS = [Lightbulb, ChatCircleText];

export function InsightsMoment({
  autoplay = true,
  labels,
}: {
  autoplay?: boolean;
  labels?: Partial<HollisMomentsLabels["insights"]>;
}) {
  const [ref, mode] = useMode(autoplay);
  const show = mode !== "start";
  const ins = { ...defaultMomentsLabels.insights, ...labels };
  return (
    <div ref={ref} className="flex w-full flex-col items-center gap-2">
      <div className="w-full max-w-lg">
        {show ? (
          <ChartCard
            type="line"
            title={ins.chartTitle}
            subtitle={ins.chartSubtitle}
            total="78%"
            format={(v) => `${v}%`}
            labels={ins.chartLabels}
            data={{
              labels: ins.weeks,
              series: [
                {
                  id: "rate",
                  label: ins.seriesLabel,
                  values: [52, 57, 61, 64, 69, 71, 75, 78],
                },
              ],
            }}
          />
        ) : (
          <div className="h-[19rem] rounded-[1.375rem] bg-surface" />
        )}
      </div>
      <Shell className="max-w-lg">
        <div className="flex flex-col gap-1 p-1">
          {ins.rows.map((row, i) => {
            const RowIcon = INSIGHT_ICONS[i] ?? Lightbulb;
            return (
              <div
                key={row.title}
                className="flex items-center gap-3 rounded-xl px-2.5 py-2"
              >
                <RowIcon
                  weight="fill"
                  className="size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-sm">{row.title}</span>
                <Button size="sm" variant="quiet">
                  {row.meta}
                </Button>
              </div>
            );
          })}
        </div>
      </Shell>
    </div>
  );
}
