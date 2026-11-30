"use client";

import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  ContextPicker,
  type ContextItem,
  type ContextItemType,
  type ContextMode,
  type ContextPickerLabels,
} from "./context-picker";

const ltr = (text: string) => `\u2066${text}\u2069`;

type LocalePack = {
  title: string;
  reservedLabel: string;
  typeLabels?: Partial<Record<ContextItemType, string>>;
  items: ContextItem[];
  labels?: Partial<ContextPickerLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Add context",
    reservedLabel: "System + chat",
    items: [
      {
        id: "incident",
        name: "October dispute spike: incident review",
        type: "doc",
        detail: "Wiki · edited 3 d ago",
        tokens: 12_600,
      },
      {
        id: "policy",
        name: "Chargeback policy v3",
        type: "doc",
        detail: "Policy wiki · 38 pages",
        tokens: 18_400,
        excerpt: { tokens: 3_200, note: "§4 Win-back window, §7 Evidence rules" },
      },
      {
        id: "sync",
        name: "Payments sync · Oct 14",
        type: "chat",
        detail: "Past chat · 86 messages",
        tokens: 9_200,
        excerpt: { tokens: 2_400, note: "6 messages about the 3DS rollout" },
      },
      {
        id: "webhooks",
        name: "Processor webhooks reference",
        type: "doc",
        detail: "API docs · 112 pages",
        tokens: 41_200,
        excerpt: { tokens: 5_600, note: "dispute.created and dispute.updated events" },
      },
      {
        id: "export",
        name: "disputes_oct.csv",
        type: "file",
        detail: "Export · 18,240 rows",
        tokens: 96_800,
      },
      {
        id: "handler",
        name: "refunds/dispute_handler.ts",
        type: "file",
        detail: "payments-api · 412 lines",
        tokens: 6_800,
        excerpt: { tokens: 2_100, note: "evaluateDispute() and the retry window" },
      },
      {
        id: "escalations",
        name: "Support escalations: refunds",
        type: "chat",
        detail: "Past chat · 214 messages",
        tokens: 15_300,
        excerpt: { tokens: 3_900, note: "11 tickets that mention double charges" },
      },
      {
        id: "rules",
        name: "refunds/rules.yaml",
        type: "file",
        detail: "payments-api · 96 lines",
        tokens: 3_100,
      },
    ],
  },
  he: {
    title: "הוספת הקשר",
    reservedLabel: "מערכת + צ׳אט",
    typeLabels: {
      file: "קבצים",
      doc: "מסמכים",
      chat: "שיחות",
    },
    items: [
      {
        id: "incident",
        name: "זינוק במחלוקות אוקטובר: סקירת תקלה",
        type: "doc",
        detail: `${ltr("Wiki")} · נערך לפני 3 ימים`,
        tokens: 12_600,
      },
      {
        id: "policy",
        name: `מדיניות הכחשות עסקה ${ltr("v3")}`,
        type: "doc",
        detail: "ויקי מדיניות · 38 עמודים",
        tokens: 18_400,
        excerpt: {
          tokens: 3_200,
          note: `${ltr("§4")} חלון השבה, ${ltr("§7")} כללי ראיות`,
        },
      },
      {
        id: "sync",
        name: "סנכרון תשלומים · 14 באוק׳",
        type: "chat",
        detail: "שיחה קודמת · 86 הודעות",
        tokens: 9_200,
        excerpt: { tokens: 2_400, note: `6 הודעות על פריסת ${ltr("3DS")}` },
      },
      {
        id: "webhooks",
        name: `מדריך ${ltr("Webhooks")} של הסולק`,
        type: "doc",
        detail: `תיעוד ${ltr("API")} · 112 עמודים`,
        tokens: 41_200,
        excerpt: {
          tokens: 5_600,
          note: `אירועי ${ltr("dispute.created")} ו־${ltr("dispute.updated")}`,
        },
      },
      {
        id: "export",
        name: "disputes_oct.csv",
        type: "file",
        detail: `ייצוא · ${ltr("18,240")} שורות`,
        tokens: 96_800,
      },
      {
        id: "handler",
        name: "refunds/dispute_handler.ts",
        type: "file",
        detail: `${ltr("payments-api")} · 412 שורות`,
        tokens: 6_800,
        excerpt: {
          tokens: 2_100,
          note: `${ltr("evaluateDispute()")} וחלון הניסיון החוזר`,
        },
      },
      {
        id: "escalations",
        name: "הסלמות תמיכה: החזרים",
        type: "chat",
        detail: "שיחה קודמת · 214 הודעות",
        tokens: 15_300,
        excerpt: { tokens: 3_900, note: "11 פניות שמזכירות חיובים כפולים" },
      },
      {
        id: "rules",
        name: "refunds/rules.yaml",
        type: "file",
        detail: `${ltr("payments-api")} · 96 שורות`,
        tokens: 3_100,
      },
    ],
    labels: {
      subtitle: (n, lim) =>
        `${n === 1 ? "מקור אחד" : `${n} מקורות`} · חלון של ${ltr(lim)} טוקנים`,
      ofLimitTokens: (lim) => `/ ${ltr(lim)} טוקנים`,
      meterAria: "חלון הקשר",
      meterValueText: (u, l, p) => `${u} מתוך ${l} טוקנים (${p}%)`,
      overWindow: (over) => `חורג מהחלון ב־${ltr(over)} טוקנים`,
      leftForAnswer: (left) => <>נותרו {left} לתשובה</>,
      searchPlaceholder: "חיפוש קבצים, מסמכים, שיחות",
      searchAria: "חיפוש מקורות",
      sourceTypeAria: "סוג מקור",
      all: "הכול",
      sourcesAria: "מקורות",
      relevantExcerpts: "קטעים רלוונטיים",
      includeModeAria: (name) => `איך לכלול את ${name}`,
      full: "מלא",
      excerpts: "קטעים",
      tokensAria: (c) => `${c} טוקנים`,
      noMatches: (q) => <>אין תוצאות עבור &ldquo;{q}&rdquo;</>,
      selectedSummary: (count, tokens) => (
        <>
          {count} נבחרו · {tokens} טוקנים
        </>
      ),
      clear: "נקה",
      attach: "צרף",
    },
  },
  ar: {
    title: "إضافة سياق",
    reservedLabel: "النظام + المحادثة",
    typeLabels: {
      file: "ملفات",
      doc: "مستندات",
      chat: "محادثات",
    },
    items: [
      {
        id: "incident",
        name: "ارتفاع نزاعات أكتوبر: مراجعة الحادث",
        type: "doc",
        detail: `${ltr("Wiki")} · عُدّل قبل 3 أيام`,
        tokens: 12_600,
      },
      {
        id: "policy",
        name: `سياسة رد المبالغ ${ltr("v3")}`,
        type: "doc",
        detail: "موسوعة السياسات · 38 صفحة",
        tokens: 18_400,
        excerpt: {
          tokens: 3_200,
          note: `${ltr("§4")} نافذة الاسترداد، ${ltr("§7")} قواعد الأدلة`,
        },
      },
      {
        id: "sync",
        name: "مزامنة المدفوعات · 14 أكتوبر",
        type: "chat",
        detail: "محادثة سابقة · 86 رسالة",
        tokens: 9_200,
        excerpt: { tokens: 2_400, note: `6 رسائل حول إطلاق ${ltr("3DS")}` },
      },
      {
        id: "webhooks",
        name: `مرجع ${ltr("Webhooks")} لمعالج الدفع`,
        type: "doc",
        detail: `توثيق ${ltr("API")} · 112 صفحة`,
        tokens: 41_200,
        excerpt: {
          tokens: 5_600,
          note: `أحداث ${ltr("dispute.created")} و${ltr("dispute.updated")}`,
        },
      },
      {
        id: "export",
        name: "disputes_oct.csv",
        type: "file",
        detail: `تصدير · ${ltr("18,240")} صفًا`,
        tokens: 96_800,
      },
      {
        id: "handler",
        name: "refunds/dispute_handler.ts",
        type: "file",
        detail: `${ltr("payments-api")} · 412 سطرًا`,
        tokens: 6_800,
        excerpt: {
          tokens: 2_100,
          note: `${ltr("evaluateDispute()")} ونافذة إعادة المحاولة`,
        },
      },
      {
        id: "escalations",
        name: "تصعيدات الدعم: الاستردادات",
        type: "chat",
        detail: "محادثة سابقة · 214 رسالة",
        tokens: 15_300,
        excerpt: { tokens: 3_900, note: "11 تذكرة تذكر خصمًا مزدوجًا" },
      },
      {
        id: "rules",
        name: "refunds/rules.yaml",
        type: "file",
        detail: `${ltr("payments-api")} · 96 سطرًا`,
        tokens: 3_100,
      },
    ],
    labels: {
      subtitle: (n, lim) =>
        `${n === 1 ? "مصدر واحد" : `${n} مصادر`} · نافذة ${ltr(lim)} رمز`,
      ofLimitTokens: (lim) => `/ ${ltr(lim)} رمز`,
      meterAria: "نافذة السياق",
      meterValueText: (u, l, p) => `${u} من ${l} رمز (${p}%)`,
      overWindow: (over) => `يتجاوز النافذة بمقدار ${ltr(over)} رمز`,
      leftForAnswer: (left) => <>متبقي {left} للإجابة</>,
      searchPlaceholder: "ابحث في الملفات والمستندات والمحادثات",
      searchAria: "البحث في المصادر",
      sourceTypeAria: "نوع المصدر",
      all: "الكل",
      sourcesAria: "المصادر",
      relevantExcerpts: "مقتطفات ذات صلة",
      includeModeAria: (name) => `طريقة تضمين ${name}`,
      full: "كامل",
      excerpts: "مقتطفات",
      tokensAria: (c) => `${c} رمز`,
      noMatches: (q) => <>لا توجد نتائج تطابق «{q}»</>,
      selectedSummary: (count, tokens) => (
        <>
          {count} مختارة · {tokens} رمز
        </>
      ),
      clear: "مسح",
      attach: "إرفاق",
    },
  },
};

type State = {
  selected: string[];
  modes: Record<string, ContextMode>;
  pointed: string | null;
};

const SETTLED: State = {
  selected: ["incident", "policy", "sync", "webhooks", "handler"],
  modes: { webhooks: "excerpts" },
  pointed: null,
};

const add =
  (id: string): MockStep<State>["apply"] =>
  (s) => ({
    ...s,
    selected: [...s.selected, id],
  });

export default function ContextPickerDemo({
  autoplay = true,
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  // Sources get picked and the bar fills, the API reference drops to its
  // suggested excerpts, the CSV export overflows the window and comes back out.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(900),
        { delay: 0, apply: add("incident") },
        { delay: 650, apply: add("policy") },
        { delay: 650, apply: add("sync") },
        { delay: 650, apply: add("webhooks") },
        { delay: 1300, apply: (s) => ({ ...s, pointed: "webhooks" }) },
        {
          delay: 700,
          apply: (s) => ({ ...s, modes: { ...s.modes, webhooks: "excerpts" } }),
        },
        { delay: 1400, apply: (s) => ({ ...add("export")(s), pointed: "export" }) },
        {
          delay: 2200,
          apply: (s) => ({
            ...s,
            selected: s.selected.filter((id) => id !== "export"),
            pointed: null,
          }),
        },
        { delay: 900, apply: add("handler") },
      ]
    : [];
  const { state } = useMockRun<State>(
    autoplay ? { selected: [], modes: {}, pointed: null } : SETTLED,
    steps,
    { autoplay },
  );
  // Once someone picks or switches a source, the script stops steering.
  const [selected, setSelected] = useState<string[] | null>(null);
  const [modes, setModes] = useState<Record<string, ContextMode> | null>(null);
  const touched = selected !== null || modes !== null;

  return (
    <ContextPicker
      title={t.title}
      items={t.items}
      limit={128_000}
      reserved={{ label: t.reservedLabel, tokens: 11_400 }}
      typeLabels={t.typeLabels}
      labels={t.labels}
      selectedIds={selected ?? state.selected}
      onSelectedChange={(ids) => {
        setSelected(ids);
        setModes((m) => m ?? state.modes);
      }}
      modes={modes ?? state.modes}
      onModesChange={(m) => {
        setModes(m);
        setSelected((s) => s ?? state.selected);
      }}
      highlightedId={touched ? null : state.pointed}
      onAttach={() => {}}
    />
  );
}
