"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  RunReceipt,
  type ReceiptLine,
  type RunReceiptLabels,
  type RunReceiptStatus,
} from "./run-receipt";

const ltr = (text: string) => `\u2066${text}\u2069`;

type LocalePack = {
  task: string;
  date: string;
  note: string;
  lines: ReceiptLine[];
  labels?: Partial<RunReceiptLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    task: "Compare EU grid-storage subsidies for the Q1 memo",
    date: "Nov 13, 2026 · 14:32 UTC",
    note: "Thank you for delegating",
    lines: [
      {
        id: "plan",
        label: "sonnet-5.5 · plan",
        detail: "8.2k in · 1.4k out",
        cost: 0.046,
      },
      { id: "search", label: "web_search", qty: 14, cost: 0.14 },
      { id: "fetch", label: "fetch_page", qty: 22, detail: "9 from cache", cost: 0.088 },
      { id: "pdf", label: "pdf_extract", qty: 3, detail: "41 pages", cost: 0.072 },
      {
        id: "synth",
        label: "opus-5.5 · synthesize",
        qty: 2,
        detail: "61.3k in · 6.8k out",
        cost: 1.43,
      },
      { id: "cite", label: "haiku-5.5 · cite check", qty: 5, cost: 0.024 },
      { id: "docs", label: "docs.create", detail: "Q1 storage memo", cost: 0.004 },
    ],
  },
  he: {
    task: `השוואת סובסידיות אגירת אנרגיה באיחוד האירופי למזכר ${ltr("Q1")}`,
    date: `13 בנוב׳ 2026 · ${ltr("14:32 UTC")}`,
    note: "תודה שהאצלת סמכויות",
    lines: [
      {
        id: "plan",
        label: `${ltr("sonnet-5.5")} · תכנון`,
        detail: `${ltr("8.2k")} קלט · ${ltr("1.4k")} פלט`,
        cost: 0.046,
      },
      { id: "search", label: ltr("web_search"), qty: 14, cost: 0.14 },
      {
        id: "fetch",
        label: ltr("fetch_page"),
        qty: 22,
        detail: "9 מהמטמון",
        cost: 0.088,
      },
      { id: "pdf", label: ltr("pdf_extract"), qty: 3, detail: "41 עמודים", cost: 0.072 },
      {
        id: "synth",
        label: `${ltr("opus-5.5")} · סינתזה`,
        qty: 2,
        detail: `${ltr("61.3k")} קלט · ${ltr("6.8k")} פלט`,
        cost: 1.43,
      },
      { id: "cite", label: `${ltr("haiku-5.5")} · בדיקת ציטוטים`, qty: 5, cost: 0.024 },
      {
        id: "docs",
        label: ltr("docs.create"),
        detail: `מזכר אגירה ${ltr("Q1")}`,
        cost: 0.004,
      },
    ],
    labels: {
      receiptAria: (id) => `קבלה עבור הרצה ${id}`,
      headerEyebrow: "קבלת הרצת סוכן",
      item: "פריט",
      amount: "סכום",
      lineItemsAria: "שורות חיוב",
      printing: "מדפיס…",
      subtotal: "סיכום ביניים",
      tokensIn: "טוקנים נכנסים",
      tokensOut: "טוקנים יוצאים",
      cacheTokens: (t) => `מטמון · ${ltr(t)} טוקנים`,
      cacheDiscount: "הנחת מטמון",
      duration: "משך זמן",
      total: "סה״כ",
      running: "רץ כעת",
      passed: "עבר בהצלחה",
      warnings: (n) => (n === 1 ? "אזהרה אחת" : `${n} אזהרות`),
      stampAria: (s) => `סטטוס הרצה: ${s}`,
      copied: "הועתק",
      copyRunId: "העתק מזהה הרצה",
      share: "שתף",
    },
  },
  ar: {
    task: `مقارنة دعم تخزين الشبكة في الاتحاد الأوروبي لمذكرة ${ltr("Q1")}`,
    date: `13 نوفمبر 2026 · ${ltr("14:32 UTC")}`,
    note: "شكرًا لتفويض المهمة",
    lines: [
      {
        id: "plan",
        label: `${ltr("sonnet-5.5")} · تخطيط`,
        detail: `${ltr("8.2k")} إدخال · ${ltr("1.4k")} إخراج`,
        cost: 0.046,
      },
      { id: "search", label: ltr("web_search"), qty: 14, cost: 0.14 },
      {
        id: "fetch",
        label: ltr("fetch_page"),
        qty: 22,
        detail: "9 من الذاكرة المؤقتة",
        cost: 0.088,
      },
      { id: "pdf", label: ltr("pdf_extract"), qty: 3, detail: "41 صفحة", cost: 0.072 },
      {
        id: "synth",
        label: `${ltr("opus-5.5")} · تلخيص ودمج`,
        qty: 2,
        detail: `${ltr("61.3k")} إدخال · ${ltr("6.8k")} إخراج`,
        cost: 1.43,
      },
      { id: "cite", label: `${ltr("haiku-5.5")} · تدقيق المراجع`, qty: 5, cost: 0.024 },
      {
        id: "docs",
        label: ltr("docs.create"),
        detail: `مذكرة التخزين ${ltr("Q1")}`,
        cost: 0.004,
      },
    ],
    labels: {
      receiptAria: (id) => `إيصال التشغيل ${id}`,
      headerEyebrow: "إيصال تشغيل الوكيل",
      item: "البند",
      amount: "المبلغ",
      lineItemsAria: "بنود التشغيل",
      printing: "جارٍ الطباعة…",
      subtotal: "المجموع الفرعي",
      tokensIn: "رموز الإدخال",
      tokensOut: "رموز الإخراج",
      cacheTokens: (t) => `التخزين المؤقت · ${ltr(t)} رمز`,
      cacheDiscount: "خصم التخزين المؤقت",
      duration: "المدة",
      total: "الإجمالي",
      running: "قيد التشغيل",
      passed: "ناجح",
      warnings: (n) => (n === 1 ? "تحذير واحد" : `${n} تحذيرات`),
      stampAria: (s) => `حالة التشغيل: ${s}`,
      copied: "تم النسخ",
      copyRunId: "نسخ معرّف التشغيل",
      share: "مشاركة",
    },
  },
};

type State = { count: number; status: RunReceiptStatus };

export default function RunReceiptDemo({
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
  // Each step prints as the agent finishes it, the total rolling along; then
  // the run completes and the summary, the stamp and the barcode print.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(500),
        ...t.lines.map((_, i) => ({
          delay: i === 0 ? 0 : i === 4 ? 900 : 380,
          apply: (s: State) => ({ ...s, count: i + 1 }),
        })),
        { delay: 700, apply: (s) => ({ ...s, status: "complete" as const }) },
      ]
    : [];
  const { state } = useMockRun<State>(
    autoplay
      ? { count: 0, status: "running" }
      : { count: t.lines.length, status: "complete" },
    steps,
    { autoplay },
  );

  return (
    <RunReceipt
      runId="run_01JD8K3Q7VX2"
      agent="research-agent"
      task={t.task}
      date={t.date}
      lines={thumbnail ? t.lines.slice(0, 5) : t.lines.slice(0, state.count)}
      tokensIn={184_212}
      tokensOut={12_840}
      cachedTokens={38_200}
      cachedDiscount={0.412}
      durationMs={252_000}
      status={thumbnail ? "complete" : state.status}
      note={t.note}
      labels={t.labels}
      intro={autoplay}
      onCopyRunId={thumbnail ? undefined : () => {}}
      onShare={thumbnail ? undefined : () => {}}
    />
  );
}
