"use client";

import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { EASE_IN_OUT } from "@/lib/motion-tokens";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  BudgetGuard,
  type BudgetGuardLabels,
  type BudgetRule,
  type SpendCategory,
} from "./budget-guard";

const ltr = (text: string) => `\u2066${text}\u2069`;

const monthHe = new Intl.DateTimeFormat("he-IL", { month: "short", timeZone: "UTC" });
const monthAr = new Intl.DateTimeFormat("ar", { month: "short", timeZone: "UTC" });

/** Workspace spend per day, Nov 1–13: quiet weekends, a busier second week. */
const DAILY = [38, 72, 81, 77, 88, 69, 34, 41, 96, 104, 118, 112, 109];

type LocalePack = {
  title: string;
  saveLabel: string;
  breakdown: SpendCategory[];
  rules: BudgetRule[];
  labels?: Partial<BudgetGuardLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Budget guard",
    saveLabel: "Save cap",
    breakdown: [
      { id: "agents", label: "Agents", value: 538 },
      { id: "chat", label: "Chat", value: 412 },
      { id: "embeddings", label: "Embeddings", value: 89 },
    ],
    rules: [
      {
        value: "pause",
        label: "Pause agents",
        description:
          "Running agents finish their current step, then pause until Dec 1. Chat keeps working.",
      },
      {
        value: "downgrade",
        label: "Cheaper model",
        description:
          "New requests move from Chord Pro to Chord Mini, about 70% cheaper per token.",
      },
      {
        value: "notify",
        label: "Notify only",
        description: "Owners get an email and a note in #ai-spend. Nothing is stopped.",
      },
    ],
  },
  he: {
    title: "בקרת תקציב",
    saveLabel: "שמור תקרה",
    breakdown: [
      { id: "agents", label: "סוכנים", value: 538 },
      { id: "chat", label: "צ׳אט", value: 412 },
      { id: "embeddings", label: "הטמעות", value: 89 },
    ],
    rules: [
      {
        value: "pause",
        label: "השהה סוכנים",
        description:
          "סוכנים פעילים משלימים את הצעד הנוכחי ומושבתים עד 1 בדצמ׳. הצ׳אט ממשיך לעבוד.",
      },
      {
        value: "downgrade",
        label: "מודל זול יותר",
        description: `בקשות חדשות עוברות מ־${ltr("Chord Pro")} ל־${ltr("Chord Mini")}, כ־${ltr("70%")} זול יותר לטוקן.`,
      },
      {
        value: "notify",
        label: "התראה בלבד",
        description: `הבעלים מקבלים מייל והודעה בערוץ ${ltr("#ai-spend")}. שום דבר לא נעצר.`,
      },
    ],
    labels: {
      subtitle: (m, y, nm) => `${m} ${y} · מתאפס ב־1 ב${nm}`,
      overCap: (amount) => <>{amount} מעל התקרה</>,
      toSpare: (amount) => <>{amount} יתרה</>,
      spent: "הוצאה",
      percentOfCap: (p) => `${ltr(`${p}%`)} מהתקרה`,
      forecast: "תחזית",
      pacePerDay: (p) => (
        <>
          <span className="@max-sm:hidden">בקצב </span>
          <span dir="ltr">{p}</span> ליום
        </>
      ),
      cap: "תקרה",
      hitStat: (passed, m, d) => `${passed ? "נחצתה" : "תיחצה"} ב־${d} ב${m}`,
      notReached: "לא תיחצה",
      today: "היום",
      capHitChip: (passed, m, day) => (
        <>
          {passed ? "נחצתה" : "תיחצה ב־"}
          {day} ב{m}
        </>
      ),
      capHitText: (passed, m, d) =>
        `${passed ? "התקרה נחצתה" : "התקרה תיחצה"} ב־${d} ב${m}`,
      sliderAria: "תקרת הוצאה חודשית",
      notReachedMonth: "לא תיחצה החודש",
      summary: ({ spent, cap, monthName, today, pace, forecast, hitText, headroom }) =>
        `הוצאו ${spent} מתוך תקרה של ${cap} עד ${today} ב${monthName}. בקצב של ${pace} ליום החודש יסתיים סביב ${forecast}${
          hitText ? `; ${hitText}.` : `, ${headroom} מתחת לתקרה.`
        }`,
      spendByTypeAria: (items) => `הוצאה לפי סוג: ${items}`,
      whenCapHit: "כשהתקרה נחצתה",
      formatMonth: (d) => monthHe.format(d),
    },
  },
  ar: {
    title: "حارس الميزانية",
    saveLabel: "حفظ السقف",
    breakdown: [
      { id: "agents", label: "الوكلاء", value: 538 },
      { id: "chat", label: "المحادثة", value: 412 },
      { id: "embeddings", label: "التضمينات", value: 89 },
    ],
    rules: [
      {
        value: "pause",
        label: "إيقاف الوكلاء",
        description:
          "يُنهي الوكلاء خطوتهم الحالية ثم يتوقفون حتى 1 ديسمبر. تستمر المحادثة في العمل.",
      },
      {
        value: "downgrade",
        label: "نموذج أوفر",
        description: `تنتقل الطلبات الجديدة من ${ltr("Chord Pro")} إلى ${ltr("Chord Mini")}، بتكلفة أقل بنحو ${ltr("70%")} لكل رمز.`,
      },
      {
        value: "notify",
        label: "إشعار فقط",
        description: `يتلقى المالكون بريدًا وتنبيهًا في ${ltr("#ai-spend")}. لا يتوقف أي شيء.`,
      },
    ],
    labels: {
      subtitle: (m, y, nm) => `${m} ${y} · يتجدد في 1 ${nm}`,
      overCap: (amount) => <>{amount} فوق السقف</>,
      toSpare: (amount) => <>{amount} متبقٍ</>,
      spent: "المُنفق",
      percentOfCap: (p) => `${ltr(`${p}%`)} من السقف`,
      forecast: "المتوقع",
      pacePerDay: (p) => (
        <>
          <span className="@max-sm:hidden">بمعدل </span>
          <span dir="ltr">{p}</span>/يوم
        </>
      ),
      cap: "السقف",
      hitStat: (passed, m, d) => `${passed ? "بُلغ في" : "يُبلغ في"} ${d} ${m}`,
      notReached: "لن يُبلغ",
      today: "اليوم",
      capHitChip: (passed, m, day) => (
        <>
          {passed ? "بُلغ السقف" : "يُبلغ السقف"} {day} {m}
        </>
      ),
      capHitText: (passed, m, d) =>
        `${passed ? "بُلغ السقف في" : "يُبلغ السقف في"} ${d} ${m}`,
      sliderAria: "سقف الإنفاق الشهري",
      notReachedMonth: "لن يُبلغ هذا الشهر",
      summary: ({ spent, cap, monthName, today, pace, forecast, hitText, headroom }) =>
        `تم إنفاق ${spent} من سقف ${cap} حتى ${today} ${monthName}. بمعدل ${pace} يوميًا سينتهي الشهر قرب ${forecast}${
          hitText ? `؛ ${hitText}.` : `، أقل من السقف بمقدار ${headroom}.`
        }`,
      spendByTypeAria: (items) => `الإنفاق حسب النوع: ${items}`,
      whenCapHit: "عند بلوغ السقف",
      formatMonth: (d) => monthAr.format(d),
    },
  },
};

type State = { cap: number; rule: string };

const START: State = { cap: 2000, rule: "pause" };
const SETTLED: State = { cap: 2200, rule: "downgrade" };

export default function BudgetGuardDemo({
  autoplay = true,
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  // The cap gets a tug: down to $1,500 (hit moves to Nov 19), up past the
  // forecast (no hit), then settles at $2,200 and the rule switches.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(1700),
        { delay: 0, apply: (s) => ({ ...s, cap: 1500 }) },
        { delay: 1700, apply: (s) => ({ ...s, cap: 2700 }) },
        { delay: 1900, apply: (s) => ({ ...s, cap: 2200 }) },
        { delay: 1500, apply: (s) => ({ ...s, rule: "downgrade" }) },
      ]
    : [];
  const { state } = useMockRun<State>(autoplay ? START : SETTLED, steps, { autoplay });

  const [cap, setCap] = useState(state.cap);
  // Once someone drags the cap, the script stops steering it.
  const [capTouched, setCapTouched] = useState(false);
  const capRef = useRef(state.cap);
  useEffect(() => {
    if (capTouched || capRef.current === state.cap) return;
    const controls = animate(capRef.current, state.cap, {
      duration: 0.8,
      ease: EASE_IN_OUT,
      onUpdate: (v) => {
        capRef.current = v;
        setCap(Math.round(v / 10) * 10);
      },
    });
    return () => controls.stop();
  }, [state.cap, capTouched]);

  const [rule, setRule] = useState<string | null>(null);

  return (
    <BudgetGuard
      title={t.title}
      saveLabel={t.saveLabel}
      month="2026-11-01"
      daily={DAILY}
      maxCap={3000}
      cap={cap}
      onCapChange={(c) => {
        setCapTouched(true);
        setCap(c);
      }}
      breakdown={t.breakdown}
      rules={t.rules}
      labels={t.labels}
      rule={rule ?? state.rule}
      onRuleChange={setRule}
      onSave={() => {}}
      intro={autoplay}
    />
  );
}
