"use client";

import { Flask, PlayCircle } from "@phosphor-icons/react";
import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  FunnelAnswer,
  type FunnelAnswerLabels,
  type FunnelDropoff,
  type FunnelPeriod,
  type FunnelStep,
} from "./funnel-answer";

const ltr = (text: string) => `\u2066${text}\u2069`;

type PeriodKey = "30d" | "7d";

const COUNTS: Record<PeriodKey, { n: number[]; prev: number[] }> = {
  "30d": {
    n: [48_210, 14_860, 11_920, 5_010, 4_180, 1_290],
    prev: [45_900, 14_100, 11_500, 6_900, 5_520, 1_610],
  },
  "7d": {
    n: [11_240, 3_420, 2_770, 1_050, 880, 262],
    prev: [10_800, 3_300, 2_690, 1_640, 1_370, 350],
  },
};

type LocalePack = {
  title: string;
  chartTitle: string;
  subtitle: (p: PeriodKey) => string;
  previousLabel: (p: PeriodKey) => string;
  periods: FunnelPeriod[];
  summary: Record<PeriodKey, string>;
  stepLabels: [string, string, string, string, string, string];
  signupDrop: FunnelDropoff;
  connectDrop: FunnelDropoff;
  paidDrop: FunnelDropoff;
  followUps: [string, string];
  labels?: Partial<FunnelAnswerLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Signup funnel",
    chartTitle: "Users per step",
    subtitle: (p) =>
      `Trial signups · last ${p === "7d" ? "7" : "30"} days vs the ${p === "7d" ? "week" : "month"} before`,
    previousLabel: (p) => (p === "7d" ? "Week before" : "Month before"),
    periods: [
      { value: "7d", label: "7 days" },
      { value: "30d", label: "30 days" },
    ],
    summary: {
      "30d":
        "You lose the most at connecting a source: 42% get through, down from 60%. That's 6,910 users who verified their email and stopped.",
      "7d": "It got worse this week: 38% connect a source, down from 61%. The Drive OAuth error is still the top reason.",
    },
    stepLabels: [
      "Visited pricing",
      "Started signup",
      "Verified email",
      "Connected a source",
      "Ran first agent",
      "Upgraded to paid",
    ],
    signupDrop: {
      reasons: [
        { id: "price", label: "Left from the pricing table", share: 0.58 },
        { id: "sso", label: "Looked for SSO, not on Starter", share: 0.24 },
        { id: "bounce", label: "Bounced in under 10 s", share: 0.18 },
      ],
      segments: [
        { id: "desktop", label: "Desktop", conversion: 0.36 },
        { id: "mobile", label: "Mobile", conversion: 0.21 },
      ],
    },
    connectDrop: {
      reasons: [
        { id: "oauth", label: "Google Drive OAuth error", share: 0.46 },
        { id: "scopes", label: "Closed the permissions screen", share: 0.31 },
        { id: "unsupported", label: "Picked a source we don't support", share: 0.23 },
      ],
      segments: [
        { id: "desktop", label: "Desktop", conversion: 0.51 },
        { id: "mobile", label: "Mobile", conversion: 0.24 },
      ],
      note: "OAuth errors started on Oct 28, the day the Drive scopes changed. Mobile users hit it twice as often.",
    },
    paidDrop: {
      reasons: [
        { id: "limit", label: "Never hit the free run limit", share: 0.52 },
        { id: "seats", label: "Asked a teammate, then went quiet", share: 0.29 },
        { id: "card", label: "Card declined at checkout", share: 0.19 },
      ],
    },
    followUps: ["Draft an experiment", "Show sessions"],
  },
  he: {
    title: "משפך הרשמה",
    chartTitle: "משתמשים לפי שלב",
    subtitle: (p) =>
      p === "7d"
        ? "הרשמות לניסיון · 7 הימים האחרונים מול השבוע הקודם"
        : "הרשמות לניסיון · 30 הימים האחרונים מול החודש הקודם",
    previousLabel: (p) => (p === "7d" ? "שבוע קודם" : "חודש קודם"),
    periods: [
      { value: "7d", label: "7 ימים" },
      { value: "30d", label: "30 ימים" },
    ],
    summary: {
      "30d":
        "הנשירה הגדולה ביותר היא בחיבור מקור: 42% עוברים הלאה, ירידה מ־60%. אלה 6,910 משתמשים שאימתו אימייל ועצרו.",
      "7d": `המצב החמיר השבוע: רק 38% מחברים מקור, ירידה מ־61%. שגיאת ${ltr("Drive OAuth")} עדיין הסיבה המרכזית.`,
    },
    stepLabels: [
      "ביקרו בתמחור",
      "התחילו הרשמה",
      "אימתו אימייל",
      "חיברו מקור",
      "הריצו סוכן ראשון",
      "שדרגו לתשלום",
    ],
    signupDrop: {
      reasons: [
        { id: "price", label: "עזבו מטבלת התמחור", share: 0.58 },
        {
          id: "sso",
          label: `חיפשו ${ltr("SSO")}, לא כלול ב־${ltr("Starter")}`,
          share: 0.24,
        },
        { id: "bounce", label: "נטשו תוך פחות מ־10 שניות", share: 0.18 },
      ],
      segments: [
        { id: "desktop", label: "דסקטופ", conversion: 0.36 },
        { id: "mobile", label: "מובייל", conversion: 0.21 },
      ],
    },
    connectDrop: {
      reasons: [
        {
          id: "oauth",
          label: `שגיאת ${ltr("OAuth")} ב־${ltr("Google Drive")}`,
          share: 0.46,
        },
        { id: "scopes", label: "סגרו את מסך ההרשאות", share: 0.31 },
        { id: "unsupported", label: "בחרו מקור שאינו נתמך", share: 0.23 },
      ],
      segments: [
        { id: "desktop", label: "דסקטופ", conversion: 0.51 },
        { id: "mobile", label: "מובייל", conversion: 0.24 },
      ],
      note: `שגיאות ${ltr("OAuth")} החלו ב־28 באוקטובר, ביום שהשתנו הרשאות ${ltr("Drive")}. משתמשי מובייל נתקלים בהן פי שניים.`,
    },
    paidDrop: {
      reasons: [
        { id: "limit", label: "לא הגיעו למכסת הריצות החינמיות", share: 0.52 },
        { id: "seats", label: "הזמינו חבר צוות ולא חזרו", share: 0.29 },
        { id: "card", label: "הכרטיס נדחה בתשלום", share: 0.19 },
      ],
    },
    followUps: ["נסח ניסוי", "הצג סשנים"],
    labels: {
      endToEnd: "מקצה לקצה",
      periodLabel: "תקופה",
      biggestDrop: "הנשירה החדה ביותר",
      noBreakdown: "אין עדיין פירוט לשלב זה.",
      subtitle: (firstCount, stepCount) => `${firstCount} משתמשים · ${stepCount} שלבים`,
      pts: (v) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v)} נק׳`,
      leftBefore: (next) => `עזבו לפני «${next}»`,
    },
  },
  ar: {
    title: "قمع التسجيل",
    chartTitle: "المستخدمون لكل خطوة",
    subtitle: (p) =>
      p === "7d"
        ? "التسجيلات التجريبية · آخر 7 أيام مقابل الأسبوع السابق"
        : "التسجيلات التجريبية · آخر 30 يومًا مقابل الشهر السابق",
    previousLabel: (p) => (p === "7d" ? "الأسبوع السابق" : "الشهر السابق"),
    periods: [
      { value: "7d", label: "7 أيام" },
      { value: "30d", label: "30 يومًا" },
    ],
    summary: {
      "30d":
        "أكبر تسرب يحدث عند ربط مصدر بيانات: 42% فقط يكملون، هبوطًا من 60%. أي 6,910 مستخدمًا أكّدوا البريد وتوقفوا.",
      "7d": `ازداد الأمر سوءًا هذا الأسبوع: 38% يربطون مصدرًا، هبوطًا من 61%. خطأ ${ltr("Drive OAuth")} لا يزال السبب الأول.`,
    },
    stepLabels: [
      "زاروا صفحة الأسعار",
      "بدؤوا التسجيل",
      "أكّدوا البريد",
      "ربطوا مصدرًا",
      "شغّلوا أول وكيل",
      "ترقّوا إلى المدفوع",
    ],
    signupDrop: {
      reasons: [
        { id: "price", label: "غادروا من جدول الأسعار", share: 0.58 },
        {
          id: "sso",
          label: `بحثوا عن ${ltr("SSO")} غير المتاح في ${ltr("Starter")}`,
          share: 0.24,
        },
        { id: "bounce", label: "ارتدّوا خلال أقل من 10 ثوانٍ", share: 0.18 },
      ],
      segments: [
        { id: "desktop", label: "سطح المكتب", conversion: 0.36 },
        { id: "mobile", label: "الجوال", conversion: 0.21 },
      ],
    },
    connectDrop: {
      reasons: [
        {
          id: "oauth",
          label: `خطأ ${ltr("OAuth")} في ${ltr("Google Drive")}`,
          share: 0.46,
        },
        { id: "scopes", label: "أغلقوا شاشة الأذونات", share: 0.31 },
        { id: "unsupported", label: "اختاروا مصدرًا غير مدعوم", share: 0.23 },
      ],
      segments: [
        { id: "desktop", label: "سطح المكتب", conversion: 0.51 },
        { id: "mobile", label: "الجوال", conversion: 0.24 },
      ],
      note: `بدأت أخطاء ${ltr("OAuth")} في 28 أكتوبر، يوم تغيّر نطاقات ${ltr("Drive")}. يواجهها مستخدمو الجوال بمعدل الضعف.`,
    },
    paidDrop: {
      reasons: [
        { id: "limit", label: "لم يبلغوا حد التشغيل المجاني", share: 0.52 },
        { id: "seats", label: "استشاروا زميلًا ثم توقفوا", share: 0.29 },
        { id: "card", label: "رُفضت البطاقة عند الدفع", share: 0.19 },
      ],
    },
    followUps: ["اقترح تجربة", "اعرض الجلسات"],
    labels: {
      endToEnd: "من البداية للنهاية",
      periodLabel: "الفترة",
      biggestDrop: "أكبر هبوط",
      noBreakdown: "لا يوجد تفصيل لهذه الخطوة بعد.",
      subtitle: (firstCount, stepCount) => `${firstCount} مستخدم · ${stepCount} خطوات`,
      pts: (v) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v)} نقطة`,
      leftBefore: (next) => `غادروا قبل «${next}»`,
    },
  },
};

type State = { expanded: string | null; period: PeriodKey };

export default function FunnelAnswerDemo({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  // The funnel builds, the costliest drop is marked, its reasons open, then
  // the period switches to the last 7 days.
  const script: MockStep<State>[] = autoplay
    ? [
        wait(2200),
        { delay: 0, apply: (s) => ({ ...s, expanded: "verified" }) },
        { delay: 3400, apply: (s) => ({ ...s, period: "7d" }) },
      ]
    : [];
  const { state } = useMockRun<State>(
    autoplay
      ? { expanded: null, period: "30d" }
      : { expanded: thumbnail ? null : "verified", period: "30d" },
    script,
    { autoplay },
  );
  // Once someone clicks, the script stops steering.
  const [expanded, setExpanded] = useState<string | null | undefined>(undefined);
  const [period, setPeriod] = useState<PeriodKey | null>(null);
  const p = period ?? state.period;
  const { n, prev } = COUNTS[p];

  const steps: FunnelStep[] = [
    {
      id: "pricing",
      label: t.stepLabels[0],
      count: n[0],
      previous: prev[0],
      dropoff: t.signupDrop,
    },
    { id: "signup", label: t.stepLabels[1], count: n[1], previous: prev[1] },
    {
      id: "verified",
      label: t.stepLabels[2],
      count: n[2],
      previous: prev[2],
      dropoff: t.connectDrop,
    },
    { id: "connected", label: t.stepLabels[3], count: n[3], previous: prev[3] },
    {
      id: "first-run",
      label: t.stepLabels[4],
      count: n[4],
      previous: prev[4],
      dropoff: t.paidDrop,
    },
    { id: "paid", label: t.stepLabels[5], count: n[5], previous: prev[5] },
  ];

  return (
    <FunnelAnswer
      steps={steps}
      title={t.title}
      chartTitle={t.chartTitle}
      subtitle={t.subtitle(p)}
      summary={t.summary[p]}
      periods={t.periods}
      period={p}
      onPeriodChange={(next) => setPeriod(next as PeriodKey)}
      expandedId={expanded !== undefined ? expanded : state.expanded}
      onExpandedChange={setExpanded}
      followUps={
        thumbnail
          ? undefined
          : [
              { id: "experiment", title: t.followUps[0], icon: Flask },
              { id: "sessions", title: t.followUps[1], icon: PlayCircle },
            ]
      }
      onFollowUp={() => {}}
      previousLabel={t.previousLabel(p)}
      labels={t.labels}
      intro={autoplay}
    />
  );
}
