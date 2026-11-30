"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  PlanEditor,
  type PlanEditorLabels,
  type PlanPhase,
  type PlanStep,
  type PlanToolCall,
} from "./plan-editor";

const ltr = (text: string) => `\u2066${text}\u2069`;

type LocalePack = {
  title: string;
  subtitleEditing: string;
  subtitleRunning: string;
  steps: PlanStep[];
  notes: { proposed: string; running: string; done: string };
  labels?: Partial<PlanEditorLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Plan · Stripe webhooks to v2",
    subtitleEditing: "Proposed by the agent · not started",
    subtitleRunning: "services/billing · webhooks-v2",
    steps: [
      {
        id: "map",
        text: "Map every Stripe webhook handler in services/billing",
        estimate: { seconds: 15, tokens: 2_100 },
      },
      {
        id: "port",
        text: "Port the 7 handlers to v2 event payloads",
        estimate: { seconds: 50, tokens: 6_800 },
      },
      {
        id: "idem",
        text: "Add an idempotency check on event.id",
        estimate: { seconds: 25, tokens: 3_400 },
      },
      {
        id: "backfill",
        text: "Backfill events missed in the last 30 days",
        mode: "ask",
        estimate: { seconds: 40, tokens: 4_200 },
      },
      {
        id: "tests",
        text: "Run the billing suite against Stripe test mode",
        estimate: { seconds: 20, tokens: 1_600 },
      },
      {
        id: "pr",
        text: "Open a draft PR for the billing team",
        mode: "ask",
        estimate: { seconds: 10, tokens: 900 },
      },
    ],
    notes: {
      proposed:
        "Here's how I'd move the webhooks to v2. Switch off or reorder anything before I start.",
      running: "On it. I'll stop before any step marked Ask first.",
      done: "Done. Draft PR #4182 is up for the billing team, all 64 billing tests pass.",
    },
  },
  he: {
    title: `תוכנית · העברת ${ltr("Stripe webhooks")} ל-${ltr("v2")}`,
    subtitleEditing: "הוצע על ידי הסוכן · טרם התחיל",
    subtitleRunning: `${ltr("services/billing")} · ${ltr("webhooks-v2")}`,
    steps: [
      {
        id: "map",
        text: `מפה את כל מטפלי ה-${ltr("webhook")} של ${ltr("Stripe")} ב-${ltr("services/billing")}`,
        estimate: { seconds: 15, tokens: 2_100 },
      },
      {
        id: "port",
        text: `העבר את 7 המטפלים למבנה אירועי ${ltr("v2")}`,
        estimate: { seconds: 50, tokens: 6_800 },
      },
      {
        id: "idem",
        text: `הוסף בדיקת אידמפוטנטיות על ${ltr("event.id")}`,
        estimate: { seconds: 25, tokens: 3_400 },
      },
      {
        id: "backfill",
        text: "השלם אירועים שחסרים מ-30 הימים האחרונים",
        mode: "ask",
        estimate: { seconds: 40, tokens: 4_200 },
      },
      {
        id: "tests",
        text: `הרץ את חבילת בדיקות החיוב מול מצב הבדיקה של ${ltr("Stripe")}`,
        estimate: { seconds: 20, tokens: 1_600 },
      },
      {
        id: "pr",
        text: `פתח טיוטת ${ltr("PR")} עבור צוות החיוב`,
        mode: "ask",
        estimate: { seconds: 10, tokens: 900 },
      },
    ],
    notes: {
      proposed: `כך אעביר את ה-${ltr("webhooks")} ל-${ltr("v2")}. אפשר לכבות או לסדר מחדש כל שלב לפני שאתחיל.`,
      running: 'עובד על זה. אעצור לפני כל שלב שמסומן "שאל קודם".',
      done: `בוצע. טיוטת ${ltr("PR #4182")} מוכנה לצוות החיוב, וכל 64 בדיקות החיוב עברו.`,
    },
    labels: {
      done: "הושלם",
      draft: "טיוטה",
      subtitleEditing: "בדוק לפני שהסוכן מתחיל",
      subtitleRunning: "מריץ את התוכנית",
      planStepsAria: "שלבי התוכנית",
      addStep: "הוסף שלב",
      stepsUnit: (n) => (n === 1 ? "שלב" : "שלבים"),
      stepsIn: (n) => (n === 1 ? "שלב 1 תוך" : `${n} שלבים תוך`),
      stepPrefix: "שלב",
      stepOfTotal: (total) => `מתוך ${total}`,
      tokens: "טוקנים",
      runPlan: "הרץ תוכנית",
      stop: "עצור",
      movedAnnouncement: (text, index, total) =>
        `${text} הועבר לשלב ${index} מתוך ${total}.`,
      newStepFallback: "שלב חדש",
      thisStepFallback: "שלב זה",
      reorderAria: (text, index, total) =>
        `סדר מחדש את "${text}", שלב ${index} מתוך ${total}. השתמש בחצים להזזה.`,
      includeAria: (text) => `כלול את "${text}"`,
      stepPlaceholder: "תאר את השלב",
      stepTextAria: "טקסט השלב",
      editAria: (text) => `ערוך את "${text}"`,
      askBeforeAria: (text) => `שאל לפני "${text}"`,
      askFirst: "שאל קודם",
      auto: "אוטומטי",
      toolCount: (n) => (n === 1 ? "כלי 1" : `${n} כלים`),
      waitingForGoAhead: "ממתין לאישור שלך.",
      skip: "דלג",
      approve: "אשר",
      statusRunning: "רץ",
      statusWaiting: "ממתין לאישור",
      statusDone: "הושלם",
      statusFailed: "נכשל",
      statusSkipped: "דולג",
      statusPending: "ממתין",
    },
  },
  ar: {
    title: `خطة · ترقية ${ltr("Stripe webhooks")} إلى ${ltr("v2")}`,
    subtitleEditing: "مقترحة من الوكيل · لم تبدأ بعد",
    subtitleRunning: `${ltr("services/billing")} · ${ltr("webhooks-v2")}`,
    steps: [
      {
        id: "map",
        text: `حصر جميع معالجات ${ltr("Stripe webhook")} في ${ltr("services/billing")}`,
        estimate: { seconds: 15, tokens: 2_100 },
      },
      {
        id: "port",
        text: `ترحيل المعالجات السبعة إلى حمولات أحداث ${ltr("v2")}`,
        estimate: { seconds: 50, tokens: 6_800 },
      },
      {
        id: "idem",
        text: `إضافة فحص عدم التكرار على ${ltr("event.id")}`,
        estimate: { seconds: 25, tokens: 3_400 },
      },
      {
        id: "backfill",
        text: "استدراك الأحداث الفائتة خلال آخر 30 يوماً",
        mode: "ask",
        estimate: { seconds: 40, tokens: 4_200 },
      },
      {
        id: "tests",
        text: `تشغيل اختبارات الفوترة على وضع الاختبار في ${ltr("Stripe")}`,
        estimate: { seconds: 20, tokens: 1_600 },
      },
      {
        id: "pr",
        text: `فتح مسودة ${ltr("PR")} لفريق الفوترة`,
        mode: "ask",
        estimate: { seconds: 10, tokens: 900 },
      },
    ],
    notes: {
      proposed: `إليك خطتي لترحيل ${ltr("webhooks")} إلى ${ltr("v2")}. يمكنك تعطيل أي خطوة أو إعادة ترتيبها قبل البدء.`,
      running: 'جارٍ التنفيذ. سأتوقف قبل أي خطوة محددة بـ "اسأل أولاً".',
      done: `تم. مسودة ${ltr("PR #4182")} جاهزة لفريق الفوترة، واجتازت جميع اختبارات الفوترة الـ 64 بنجاح.`,
    },
    labels: {
      done: "مكتمل",
      draft: "مسودة",
      subtitleEditing: "راجع الخطة قبل بدء الوكيل",
      subtitleRunning: "جارٍ تنفيذ الخطة",
      planStepsAria: "خطوات الخطة",
      addStep: "إضافة خطوة",
      stepsUnit: (n) => (n === 1 ? "خطوة" : "خطوات"),
      stepsIn: (n) => (n === 1 ? "خطوة واحدة خلال" : `${n} خطوات خلال`),
      stepPrefix: "خطوة",
      stepOfTotal: (total) => `من ${total}`,
      tokens: "رمز",
      runPlan: "تشغيل الخطة",
      stop: "إيقاف",
      movedAnnouncement: (text, index, total) =>
        `تم نقل ${text} إلى الخطوة ${index} من ${total}.`,
      newStepFallback: "خطوة جديدة",
      thisStepFallback: "هذه الخطوة",
      reorderAria: (text, index, total) =>
        `إعادة ترتيب "${text}"، الخطوة ${index} من ${total}. استخدم مفاتيح الأسهم للنقل.`,
      includeAria: (text) => `تضمين "${text}"`,
      stepPlaceholder: "صف الخطوة",
      stepTextAria: "نص الخطوة",
      editAria: (text) => `تعديل "${text}"`,
      askBeforeAria: (text) => `اسأل قبل "${text}"`,
      askFirst: "اسأل أولاً",
      auto: "تلقائي",
      toolCount: (n) => (n === 1 ? "أداة واحدة" : `${n} أدوات`),
      waitingForGoAhead: "بانتظار موافقتك للمتابعة.",
      skip: "تخطي",
      approve: "موافقة",
      statusRunning: "قيد التشغيل",
      statusWaiting: "بانتظار الموافقة",
      statusDone: "مكتمل",
      statusFailed: "فشل",
      statusSkipped: "تم التخطي",
      statusPending: "معلّق",
    },
  },
};

type State = {
  steps: PlanStep[];
  phase: PlanPhase;
  note: string;
  /** Once someone edits the plan, the script stops editing it. */
  touched: boolean;
};

type Apply = MockStep<State>["apply"];
const patch =
  (id: string, p: Partial<PlanStep>): Apply =>
  (s) => ({ ...s, steps: s.steps.map((x) => (x.id === id ? { ...x, ...p } : x)) });
const tool =
  (id: string, call: PlanToolCall): Apply =>
  (s) => ({
    ...s,
    steps: s.steps.map((x) => {
      if (x.id !== id) return x;
      const tools = x.tools ?? [];
      const i = tools.findIndex((t) => t.id === call.id);
      return {
        ...x,
        tools: i < 0 ? [...tools, call] : tools.map((t, j) => (j === i ? call : t)),
      };
    }),
  });
const at = (delay: number, ...fns: Apply[]): MockStep<State> => ({
  delay,
  apply: (s) => fns.reduce((acc, f) => f(acc), s),
});

/** One step's run: start, tool calls in order, finish. */
function runStep(
  id: string,
  calls: [name: string, detail: string, ms: number][],
  total: { elapsedMs: number; tokens: number },
): MockStep<State>[] {
  const out: MockStep<State>[] = [
    at(380, patch(id, { status: "running", elapsedMs: 1_000, tokens: 300 })),
  ];
  calls.forEach(([name, detail, ms], i) => {
    const callId = `${id}-${i}`;
    const share = (i + 1) / (calls.length + 1);
    out.push(
      at(
        i === 0 ? 240 : 420,
        tool(id, { id: callId, name, detail, status: "running" }),
        patch(id, {
          elapsedMs: Math.round(total.elapsedMs * share),
          tokens: Math.round(total.tokens * share),
        }),
      ),
      at(380, tool(id, { id: callId, name, detail, status: "done", durationMs: ms })),
    );
  });
  out.push(at(320, patch(id, { status: "done", ...total })));
  return out;
}

type DemoProps = {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
};

export default function PlanEditorDemo(props: DemoProps) {
  return <PlanEditorDemoInner key={props.locale ?? "en"} {...props} />;
}

function PlanEditorDemoInner({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: DemoProps) {
  const t = copy[locale];
  const proposed = t.steps;
  const edited: PlanStep[] = [
    proposed[0],
    proposed[2],
    proposed[1],
    { ...proposed[3], enabled: false },
    proposed[4],
    proposed[5],
  ];

  // The agent proposes six steps. The user switches off the backfill, moves the
  // idempotency check ahead of the port, then runs it. The PR step asks first.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(1500),
        at(0, (s) => (s.touched ? s : patch("backfill", { enabled: false })(s))),
        at(1300, (s) =>
          s.touched
            ? s
            : { ...s, steps: edited.map((e) => s.steps.find((x) => x.id === e.id)!) },
        ),
        at(1500, (s) => ({ ...s, phase: "running", note: t.notes.running })),
        ...runStep(
          "map",
          [
            ["grep", '"stripe.webhooks" services/billing', 420],
            ["read_file", "services/billing/webhooks/router.ts", 180],
          ],
          { elapsedMs: 11_000, tokens: 1_840 },
        ),
        ...runStep(
          "idem",
          [
            ["read_file", "services/billing/lib/events.ts", 160],
            ["edit_file", "services/billing/lib/idempotency.ts", 940],
            ["run_tests", "idempotency.spec.ts", 2_300],
          ],
          { elapsedMs: 23_000, tokens: 3_120 },
        ),
        ...runStep(
          "port",
          [
            ["edit_file", "handlers/invoice-paid.ts", 1_120],
            ["edit_file", "handlers/subscription-updated.ts", 1_480],
            ["edit_file", "handlers/charge-refunded.ts", 860],
            ["typecheck", "services/billing", 3_900],
          ],
          { elapsedMs: 47_000, tokens: 7_260 },
        ),
        ...runStep(
          "tests",
          [["run_tests", "billing --stripe=test · 64 passed", 14_200]],
          { elapsedMs: 18_000, tokens: 1_410 },
        ),
        at(420, patch("pr", { status: "waiting" })),
        at(1500, patch("pr", { status: "running", elapsedMs: 1_000, tokens: 200 })),
        at(
          260,
          tool("pr", {
            id: "pr-0",
            name: "git_push",
            detail: "webhooks-v2",
            status: "running",
          }),
        ),
        at(
          380,
          tool("pr", {
            id: "pr-0",
            name: "git_push",
            detail: "webhooks-v2",
            status: "done",
            durationMs: 1_300,
          }),
          tool("pr", {
            id: "pr-1",
            name: "create_pull_request",
            detail: "draft #4182 → billing-team",
            status: "running",
          }),
        ),
        at(
          420,
          tool("pr", {
            id: "pr-1",
            name: "create_pull_request",
            detail: "draft #4182 → billing-team",
            status: "done",
            durationMs: 900,
          }),
        ),
        at(300, patch("pr", { status: "done", elapsedMs: 6_000, tokens: 780 })),
        at(200, (s) => ({ ...s, phase: "done", note: t.notes.done })),
      ]
    : [];

  const { state, setState } = useMockRun<State>(
    autoplay
      ? { steps: proposed, phase: "editing", note: t.notes.proposed, touched: false }
      : { steps: edited, phase: "editing", note: t.notes.proposed, touched: false },
    steps,
    { autoplay },
  );

  return (
    <PlanEditor
      title={t.title}
      subtitle={state.phase === "editing" ? t.subtitleEditing : t.subtitleRunning}
      note={thumbnail ? undefined : state.note}
      steps={thumbnail ? state.steps.slice(0, 5) : state.steps}
      onStepsChange={(next) => setState((s) => ({ ...s, steps: next, touched: true }))}
      phase={state.phase}
      onRun={() => setState((s) => ({ ...s, phase: "running", note: t.notes.running }))}
      onStop={() => setState((s) => ({ ...s, phase: "editing", note: t.notes.proposed }))}
      onApprove={(id) => setState(patch(id, { status: "running" }))}
      onSkip={(id) => setState(patch(id, { enabled: false }))}
      labels={t.labels}
    />
  );
}
