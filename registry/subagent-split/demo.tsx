"use client";

import { ChartLineUp, Code, MagnifyingGlass, ShieldCheck } from "@phosphor-icons/react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  SubagentSplit,
  type MergePoint,
  type MergeStatus,
  type SubagentLane,
  type SubagentSplitLabels,
} from "./subagent-split";

const ltr = (text: string) => `\u2066${text}\u2069`;

type LocalePack = {
  title: string;
  leadLabel: string;
  goal: string;
  lanes: SubagentLane[];
  doneSteps: [string, string, string, string];
  points: MergePoint[];
  live: {
    research1: string;
    analyst1: string;
    coder1: string;
    research2: string;
    analyst2: string;
    coderAskStep: string;
    coderQuestion: string;
    coderOptions: [string, string];
    research3: string;
    analyst3: string;
    coder3: string;
    reviewer1: string;
    analyst4: string;
    coder4: string;
    reviewer2: string;
    reviewer3: string;
    answeredStep: string;
    rerunningStep: string;
  };
  labels?: Partial<SubagentSplitLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Subagent split",
    leadLabel: "Lead agent",
    goal: "Find out why trial-to-paid conversion fell 18% in October and propose a fix we can ship this sprint.",
    lanes: [
      {
        id: "research",
        role: "Researcher",
        task: "Support tickets and churn interviews",
        icon: MagnifyingGlass,
        status: "queued",
      },
      {
        id: "analyst",
        role: "Analyst",
        task: "Funnel by step, device and cohort",
        icon: ChartLineUp,
        status: "queued",
      },
      {
        id: "coder",
        role: "Coder",
        task: "Onboarding changes shipped in October",
        icon: Code,
        status: "queued",
      },
      {
        id: "reviewer",
        role: "Reviewer",
        task: "Cross-check claims, rule out confounders",
        icon: ShieldCheck,
        status: "queued",
      },
    ],
    doneSteps: [
      "Tagged 214 tickets, 9 interviews",
      "Queried 11,382 trials by step",
      "Diffed 23 PRs in web/onboarding",
      "4 claims checked, 1 confounder out",
    ],
    points: [
      {
        id: "cause",
        text: "The Oct 3 onboarding release made “Connect a data source” required instead of optional.",
        sources: ["coder", "analyst"],
      },
      {
        id: "drop",
        text: "Drop-off at that step went from 12% to 41%, and 68% of the new drop-off is on mobile.",
        sources: ["analyst"],
      },
      {
        id: "safari",
        text: "37 of 214 October tickets say the OAuth popup is blocked in Safari, so users can't finish the step.",
        sources: ["research"],
      },
      {
        id: "confounder",
        text: "The pricing-page test (Oct 10–17) is excluded: conversion fell the same in both arms.",
        sources: ["reviewer"],
      },
      {
        id: "fix",
        text: "Ship: make the step skippable again and fall back to redirect OAuth on Safari. Expected to win back ~70% of the drop.",
        sources: ["coder", "reviewer"],
      },
    ],
    live: {
      research1: "Searching Zendesk for “trial”, Oct 1–31",
      analyst1: "Reading the events schema",
      coder1: "git log web/onboarding --since=Sep 25",
      research2: "Reading 214 tickets",
      analyst2: "Building the step-by-step funnel",
      coderAskStep: "Two events tables match",
      coderQuestion: "Join PR timestamps against prod events or the anonymized mirror?",
      coderOptions: ["Prod events", "Anonymized mirror"],
      research3: "Clustering complaints by theme",
      analyst3: "Splitting drop-off by device",
      coder3: "Matching 23 PRs to the funnel dip",
      reviewer1: "Waiting on first claims",
      analyst4: "Checking cohorts against the pricing test",
      coder4: "Reading PR #4127 “Require data source”",
      reviewer2: "Checking the Safari popup claim",
      reviewer3: "Ruling out the pricing-page test",
      answeredStep: "Joining against prod events",
      rerunningStep: "Re-running",
    },
  },
  he: {
    title: "פיצול תתי-סוכנים",
    leadLabel: "סוכן מוביל",
    goal: "גלה מדוע ההמרה מניסיון לתשלום ירדה ב-18% באוקטובר והצע תיקון שניתן לשחרר בספרינט הזה.",
    lanes: [
      {
        id: "research",
        role: "חוקר",
        task: "פניות תמיכה וראיונות נטישה",
        icon: MagnifyingGlass,
        status: "queued",
      },
      {
        id: "analyst",
        role: "אנליסט",
        task: "משפך לפי שלב, מכשיר וקוהורט",
        icon: ChartLineUp,
        status: "queued",
      },
      {
        id: "coder",
        role: "מפתח",
        task: "שינויי אונבורדינג ששוחררו באוקטובר",
        icon: Code,
        status: "queued",
      },
      {
        id: "reviewer",
        role: "בודק",
        task: "הצלבת טענות ושלילת גורמים מבלבלים",
        icon: ShieldCheck,
        status: "queued",
      },
    ],
    doneSteps: [
      "סווגו 214 פניות ו-9 ראיונות",
      "נותחו 11,382 תקופות ניסיון לפי שלב",
      `הושוו 23 ${ltr("PRs")} ב-${ltr("web/onboarding")}`,
      "4 טענות אומתו, גורם מבלבל 1 נשלל",
    ],
    points: [
      {
        id: "cause",
        text: 'גרסת האונבורדינג מ-3 באוקטובר הפכה את "חיבור מקור נתונים" לחובה במקום רשות.',
        sources: ["coder", "analyst"],
      },
      {
        id: "drop",
        text: "הנטישה בשלב הזה קפצה מ-12% ל-41%, ו-68% מהנטישה החדשה היא במובייל.",
        sources: ["analyst"],
      },
      {
        id: "safari",
        text: `37 מתוך 214 פניות באוקטובר מדווחות שחלון ה-${ltr("OAuth")} נחסם ב-${ltr("Safari")}, כך שמשתמשים לא יכולים להשלים את השלב.`,
        sources: ["research"],
      },
      {
        id: "confounder",
        text: "ניסוי עמוד התמחור (10–17 באוקטובר) נשלל: ההמרה ירדה באותה מידה בשתי הקבוצות.",
        sources: ["reviewer"],
      },
      {
        id: "fix",
        text: `לשחרור: להחזיר את האפשרות לדלג על השלב ולעבור להפניית ${ltr("OAuth")} ב-${ltr("Safari")}. צפוי להחזיר כ-70% מהירידה.`,
        sources: ["coder", "reviewer"],
      },
    ],
    live: {
      research1: `מחפש ב-${ltr("Zendesk")} אחר "trial", 1–31 באוקטובר`,
      analyst1: "קורא את סכמת האירועים",
      coder1: ltr("git log web/onboarding --since=Sep 25"),
      research2: "קורא 214 פניות תמיכה",
      analyst2: "בונה את המשפך שלב אחר שלב",
      coderAskStep: "שתי טבלאות אירועים מתאימות",
      coderQuestion: `להצליב זמני ${ltr("PR")} מול אירועי ייצור או מול העותק האנונימי?`,
      coderOptions: ["אירועי ייצור", "עותק אנונימי"],
      research3: "מקבץ תלונות לפי נושא",
      analyst3: "מפצל נטישה לפי מכשיר",
      coder3: `מתאים 23 ${ltr("PRs")} לירידה במשפך`,
      reviewer1: "ממתין לטענות ראשונות",
      analyst4: "בודק קוהורטים מול ניסוי התמחור",
      coder4: `קורא את ${ltr("PR #4127")} "חיוב מקור נתונים"`,
      reviewer2: `מאמת את טענת החסימה ב-${ltr("Safari")}`,
      reviewer3: "שולל את ניסוי עמוד התמחור",
      answeredStep: "מצליב מול אירועי ייצור",
      rerunningStep: "מריץ מחדש",
    },
    labels: {
      accepted: "אושר",
      merged: "מוזג",
      needsInputCount: (n) => (n === 1 ? "1 ממתין לקלט" : `${n} ממתינים לקלט`),
      doneSuffix: "הושלמו",
      subtitle: (leadLabel, count) => `${leadLabel} · ${count} תתי-סוכנים`,
      splitInto: (leadLabel, count) => `${leadLabel} · פוצל ל-${count}`,
      subagentsAria: "תתי-סוכנים",
      mergedAnswer: "תשובה ממוזגת",
      pointsCount: (n) => (n === 1 ? "נקודה 1" : `${n} נקודות`),
      reportsCount: (n) => (n === 1 ? "דוח 1" : `${n} דוחות`),
      mergingReports: (done) => `ממזג ${done} דוחות…`,
      waitingForSubagents: (remaining, total) =>
        `ממתין ל-${remaining} מתוך ${total} תתי-סוכנים שיחזירו תשובה…`,
      fromSourcesSr: (roles) => ` מאת ${roles.join(" ו-")}.`,
      tokens: "טוקנים",
      discard: "בטל",
      acceptMerge: "אשר מיזוג",
      waitingToStart: "ממתין להתחלה",
      rerunLane: (role) => `הרץ מחדש את ${role}`,
      openLane: (role) => `פתח את ${role}`,
      laneProgressAria: (role) => `התקדמות ${role}`,
      statusQueued: "בתור",
      statusRunning: "רץ",
      statusNeedsInput: "נדרש קלט",
      statusDone: "הושלם",
      statusFailed: "נכשל",
    },
  },
  ar: {
    title: "توزيع الوكلاء الفرعيين",
    leadLabel: "الوكيل الرئيسي",
    goal: "اكتشف سبب انخفاض التحويل من التجربة إلى الاشتراك المدفوع بنسبة 18% في أكتوبر، واقترح حلاً يمكن إطلاقه في هذا السبرنت.",
    lanes: [
      {
        id: "research",
        role: "باحث",
        task: "تذاكر الدعم ومقابلات الإلغاء",
        icon: MagnifyingGlass,
        status: "queued",
      },
      {
        id: "analyst",
        role: "محلل",
        task: "مسار التحويل حسب الخطوة والجهاز والفئة",
        icon: ChartLineUp,
        status: "queued",
      },
      {
        id: "coder",
        role: "مبرمج",
        task: "تغييرات الإعداد التي أُطلقت في أكتوبر",
        icon: Code,
        status: "queued",
      },
      {
        id: "reviewer",
        role: "مراجع",
        task: "التحقق من الادعاءات واستبعاد العوامل المضللة",
        icon: ShieldCheck,
        status: "queued",
      },
    ],
    doneSteps: [
      "صُنّفت 214 تذكرة و9 مقابلات",
      "فُحصت 11,382 تجربة حسب الخطوة",
      `قورنت 23 ${ltr("PRs")} في ${ltr("web/onboarding")}`,
      "تُحقّق من 4 ادعاءات واستُبعد عامل مضلل واحد",
    ],
    points: [
      {
        id: "cause",
        text: 'تحديث الإعداد في 3 أكتوبر جعل خطوة "ربط مصدر بيانات" إلزامية بدلاً من اختيارية.',
        sources: ["coder", "analyst"],
      },
      {
        id: "drop",
        text: "ارتفع الانسحاب عند تلك الخطوة من 12% إلى 41%، و68% من الانسحاب الجديد على الجوال.",
        sources: ["analyst"],
      },
      {
        id: "safari",
        text: `تذكر 37 من أصل 214 تذكرة في أكتوبر أن نافذة ${ltr("OAuth")} محجوبة في ${ltr("Safari")}، مما يمنع المستخدمين من إكمال الخطوة.`,
        sources: ["research"],
      },
      {
        id: "confounder",
        text: "تم استبعاد اختبار صفحة الأسعار (10–17 أكتوبر): التحويل انخفض بالمقدار نفسه في المجموعتين.",
        sources: ["reviewer"],
      },
      {
        id: "fix",
        text: `للإطلاق: إعادة إمكانية تخطي الخطوة واستخدام إعادة التوجيه لـ ${ltr("OAuth")} على ${ltr("Safari")}. يُتوقع استعادة نحو 70% من التراجع.`,
        sources: ["coder", "reviewer"],
      },
    ],
    live: {
      research1: `يبحث في ${ltr("Zendesk")} عن "trial"، 1–31 أكتوبر`,
      analyst1: "يقرأ مخطط الأحداث",
      coder1: ltr("git log web/onboarding --since=Sep 25"),
      research2: "يقرأ 214 تذكرة دعم",
      analyst2: "يبني مسار التحويل خطوة بخطوة",
      coderAskStep: "جدولا أحداث متطابقان",
      coderQuestion: `هل نربط أوقات ${ltr("PR")} بأحداث الإنتاج أم بالنسخة مجهولة الهوية؟`,
      coderOptions: ["أحداث الإنتاج", "النسخة المجهولة"],
      research3: "يصنّف الشكاوى حسب الموضوع",
      analyst3: "يقسّم الانسحاب حسب الجهاز",
      coder3: `يطابق 23 ${ltr("PRs")} مع هبوط المسار`,
      reviewer1: "بانتظار النتائج الأولية",
      analyst4: "يقارن الفئات مع اختبار التسعير",
      coder4: `يقرأ ${ltr("PR #4127")} "إلزام مصدر البيانات"`,
      reviewer2: `يتحقق من ادعاء حجب ${ltr("Safari")}`,
      reviewer3: "يستبعد اختبار صفحة الأسعار",
      answeredStep: "يربط بأحداث الإنتاج",
      rerunningStep: "يعيد التشغيل",
    },
    labels: {
      accepted: "مقبول",
      merged: "مُدمج",
      needsInputCount: (n) => (n === 1 ? "1 بانتظار إدخال" : `${n} بانتظار إدخال`),
      doneSuffix: "مكتمل",
      subtitle: (leadLabel, count) => `${leadLabel} · ${count} وكلاء فرعيين`,
      splitInto: (leadLabel, count) => `${leadLabel} · قُسّم إلى ${count}`,
      subagentsAria: "الوكلاء الفرعيون",
      mergedAnswer: "الإجابة المدمجة",
      pointsCount: (n) => (n === 1 ? "نقطة واحدة" : `${n} نقاط`),
      reportsCount: (n) => (n === 1 ? "تقرير واحد" : `${n} تقارير`),
      mergingReports: (done) => `جارٍ دمج ${done} تقارير…`,
      waitingForSubagents: (remaining, total) =>
        `بانتظار تقارير ${remaining} من أصل ${total} وكلاء فرعيين…`,
      fromSourcesSr: (roles) => ` من ${roles.join(" و")}.`,
      tokens: "رمز",
      discard: "تجاهل",
      acceptMerge: "اعتماد الدمج",
      waitingToStart: "بانتظار البدء",
      rerunLane: (role) => `إعادة تشغيل ${role}`,
      openLane: (role) => `فتح ${role}`,
      laneProgressAria: (role) => `تقدم ${role}`,
      statusQueued: "في الانتظار",
      statusRunning: "قيد التشغيل",
      statusNeedsInput: "يحتاج إدخالاً",
      statusDone: "مكتمل",
      statusFailed: "فشل",
    },
  },
};

type State = {
  lanes: SubagentLane[];
  points: MergePoint[];
  merge: MergeStatus;
  pointed: string | null;
};

type Patch = Partial<SubagentLane>;
const patch =
  (id: string, p: Patch): MockStep<State>["apply"] =>
  (s) => ({ ...s, lanes: s.lanes.map((l) => (l.id === id ? { ...l, ...p } : l)) });
const multi =
  (...fns: MockStep<State>["apply"][]): MockStep<State>["apply"] =>
  (s) =>
    fns.reduce((acc, f) => f(acc), s);
const step = (delay: number, ...fns: MockStep<State>["apply"][]): MockStep<State> => ({
  delay,
  apply: multi(...fns),
});

type DemoProps = {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
};

export default function SubagentSplitDemo(props: DemoProps) {
  return <SubagentSplitDemoInner key={props.locale ?? "en"} {...props} />;
}

function SubagentSplitDemoInner({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: DemoProps) {
  const t = copy[locale];

  const done: SubagentLane[] = [
    {
      ...t.lanes[0],
      status: "done",
      step: t.doneSteps[0],
      progress: 1,
      tokens: 18_420,
      elapsedMs: 74_000,
    },
    {
      ...t.lanes[1],
      status: "done",
      step: t.doneSteps[1],
      progress: 1,
      tokens: 12_960,
      elapsedMs: 81_000,
    },
    {
      ...t.lanes[2],
      status: "done",
      step: t.doneSteps[2],
      progress: 1,
      tokens: 21_340,
      elapsedMs: 96_000,
    },
    {
      ...t.lanes[3],
      status: "done",
      step: t.doneSteps[3],
      progress: 1,
      tokens: 8_710,
      elapsedMs: 102_000,
    },
  ];

  const settled: State = {
    lanes: done,
    points: t.points,
    merge: "ready",
    pointed: "safari",
  };

  // The lead forks four subagents, the Coder stops to ask which table to use,
  // reports come back one by one and the lead merges them point by point.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(700),
        step(
          0,
          patch("research", {
            status: "running",
            step: t.live.research1,
            progress: 0.08,
            tokens: 1_240,
            elapsedMs: 4_000,
          }),
          patch("analyst", {
            status: "running",
            step: t.live.analyst1,
            progress: 0.06,
            tokens: 980,
            elapsedMs: 3_000,
          }),
          patch("coder", {
            status: "running",
            step: t.live.coder1,
            progress: 0.1,
            tokens: 1_610,
            elapsedMs: 4_000,
          }),
        ),
        step(
          900,
          patch("research", {
            step: t.live.research2,
            progress: 0.32,
            tokens: 6_820,
            elapsedMs: 21_000,
          }),
          patch("analyst", {
            step: t.live.analyst2,
            progress: 0.28,
            tokens: 4_110,
            elapsedMs: 19_000,
          }),
          patch("coder", {
            status: "needs-input",
            step: t.live.coderAskStep,
            progress: 0.34,
            tokens: 5_930,
            elapsedMs: 22_000,
            question: {
              text: t.live.coderQuestion,
              options: t.live.coderOptions,
            },
          }),
        ),
        step(
          1100,
          patch("research", {
            step: t.live.research3,
            progress: 0.58,
            tokens: 11_240,
            elapsedMs: 39_000,
          }),
          patch("analyst", {
            step: t.live.analyst3,
            progress: 0.52,
            tokens: 7_860,
            elapsedMs: 41_000,
          }),
        ),
        step(
          700,
          patch("coder", {
            status: "running",
            step: t.live.coder3,
            question: undefined,
            progress: 0.5,
            tokens: 9_420,
            elapsedMs: 47_000,
          }),
          patch("reviewer", {
            status: "running",
            step: t.live.reviewer1,
            progress: 0.1,
            tokens: 1_320,
            elapsedMs: 6_000,
          }),
        ),
        step(
          900,
          patch("research", {
            status: "done",
            step: done[0].step,
            progress: 1,
            tokens: done[0].tokens,
            elapsedMs: done[0].elapsedMs,
          }),
          patch("analyst", {
            step: t.live.analyst4,
            progress: 0.84,
            tokens: 11_020,
            elapsedMs: 68_000,
          }),
          patch("coder", {
            step: t.live.coder4,
            progress: 0.76,
            tokens: 16_480,
            elapsedMs: 71_000,
          }),
          patch("reviewer", {
            step: t.live.reviewer2,
            progress: 0.38,
            tokens: 3_940,
            elapsedMs: 28_000,
          }),
        ),
        step(800, patch("analyst", done[1])),
        step(
          700,
          patch("coder", done[2]),
          patch("reviewer", {
            step: t.live.reviewer3,
            progress: 0.78,
            tokens: 6_920,
            elapsedMs: 84_000,
          }),
        ),
        step(800, patch("reviewer", done[3]), (s) => ({ ...s, merge: "merging" })),
        ...t.points.map((p, i) => ({
          delay: i === 0 ? 700 : 380,
          apply: (s: State) => ({ ...s, points: [...s.points, p] }),
        })),
        { delay: 300, apply: (s) => ({ ...s, merge: "ready" as const }) },
        { delay: 900, apply: (s) => ({ ...s, pointed: "safari" }) },
        { delay: 1600, apply: (s) => ({ ...s, pointed: "fix" }) },
      ]
    : [];

  const { state, setState } = useMockRun<State>(
    autoplay ? { lanes: t.lanes, points: [], merge: "waiting", pointed: null } : settled,
    steps,
    { autoplay },
  );

  return (
    <SubagentSplit
      title={t.title}
      leadLabel={t.leadLabel}
      goal={t.goal}
      lanes={thumbnail ? state.lanes.slice(0, 3) : state.lanes}
      points={thumbnail ? state.points.slice(0, 3) : state.points}
      mergeStatus={state.merge}
      highlightedPointId={state.pointed}
      onAnswer={(id) =>
        setState(
          patch(id, {
            status: "running",
            question: undefined,
            step: t.live.answeredStep,
          }),
        )
      }
      onRerunLane={(id) =>
        setState(
          patch(id, { status: "running", step: t.live.rerunningStep, progress: 0.05 }),
        )
      }
      onOpenLane={() => {}}
      onAccept={() => setState((s) => ({ ...s, merge: "accepted" }))}
      onDiscard={() => {}}
      labels={t.labels}
    />
  );
}
