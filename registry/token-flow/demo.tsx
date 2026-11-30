"use client";

import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  TokenFlow,
  type TokenFlowLabels,
  type TokenFlowLink,
  type TokenFlowNode,
  type TokenFlowSuggestion,
  type TokenFlowUnit,
} from "./token-flow";

const ltr = (text: string) => `\u2066${text}\u2069`;

const NODES_BASE = [
  { id: "system", column: 0 },
  { id: "history", column: 0 },
  { id: "tools", column: 0 },
  { id: "files", column: 0 },
  { id: "planning", column: 1 },
  { id: "calls", column: 1 },
  { id: "answer", column: 1 },
  // $ per 1M tokens: cache reads are a tenth of fresh input; output costs most.
  { id: "output", column: 2, rate: 15 },
  { id: "cached", column: 2, rate: 0.3 },
  { id: "wasted", column: 2, rate: 3, tone: "waste" as const },
] as const;

type NodeId = (typeof NODES_BASE)[number]["id"];

const shared: TokenFlowLink[] = [
  { source: "system", target: "planning", tokens: 6_000 },
  { source: "system", target: "calls", tokens: 6_000 },
  { source: "system", target: "answer", tokens: 6_000 },
  { source: "history", target: "planning", tokens: 40_000 },
  { source: "history", target: "calls", tokens: 24_000 },
  { source: "history", target: "answer", tokens: 32_000 },
  { source: "files", target: "planning", tokens: 20_000 },
  { source: "files", target: "calls", tokens: 48_000 },
  { source: "files", target: "answer", tokens: 80_000 },
  { source: "planning", target: "output", tokens: 12_000 },
  { source: "planning", target: "cached", tokens: 44_000 },
  { source: "planning", target: "wasted", tokens: 10_000 },
];

/** Search returns whole pages; most of it never reaches the answer. */
const BEFORE: TokenFlowLink[] = [
  ...shared,
  { source: "tools", target: "calls", tokens: 260_000 },
  { source: "tools", target: "answer", tokens: 152_000 },
  { source: "calls", target: "output", tokens: 38_000 },
  { source: "calls", target: "cached", tokens: 62_000 },
  { source: "calls", target: "wasted", tokens: 238_000 },
  { source: "answer", target: "output", tokens: 96_000 },
  { source: "answer", target: "cached", tokens: 118_000 },
  { source: "answer", target: "wasted", tokens: 56_000 },
];

/** Rerun with search capped at the top 5 results, 2k tokens each. */
const AFTER: TokenFlowLink[] = [
  ...shared,
  { source: "tools", target: "calls", tokens: 96_000 },
  { source: "tools", target: "answer", tokens: 52_000 },
  { source: "calls", target: "output", tokens: 38_000 },
  { source: "calls", target: "cached", tokens: 62_000 },
  { source: "calls", target: "wasted", tokens: 74_000 },
  { source: "answer", target: "output", tokens: 82_000 },
  { source: "answer", target: "cached", tokens: 78_000 },
  { source: "answer", target: "wasted", tokens: 10_000 },
];

type LocalePack = {
  title: string;
  columns: [string, string, string];
  nodeLabels: Record<NodeId, string>;
  subtitle: (applied: boolean) => string;
  summary: (applied: boolean) => string;
  suggestionTitle: string;
  suggestionDetail: string;
  suggestionSaving: string;
  appliedText: string;
  labels?: Partial<TokenFlowLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Token flow",
    columns: ["Inputs", "Stages", "Outcomes"],
    nodeLabels: {
      system: "System prompt",
      history: "Chat history",
      tools: "Tool results",
      files: "Files",
      planning: "Planning",
      calls: "Tool calls",
      answer: "Answer",
      output: "Output",
      cached: "Cached",
      wasted: "Discarded",
    },
    subtitle: (applied) =>
      `research-agent · run 8f2c · ${applied ? "rerun" : "14 steps"}`,
    summary: (applied) =>
      applied
        ? "Rerun with capped search: 410k tokens, down from 674k. Discarded context fell from 304k to 94k."
        : "This run used 674k tokens. Most of it is search output that is fetched, then dropped before the answer.",
    suggestionTitle: "Tool results are 61% of this run — truncate search output",
    suggestionDetail:
      "web_search returns full pages and most of it is discarded. Keep the top 5 results at 2k tokens each.",
    suggestionSaving: "−264k tokens · −$0.79 a run",
    appliedText: "Search output capped at 5 × 2k tokens",
  },
  he: {
    title: "זרימת טוקנים",
    columns: ["קלטים", "שלבים", "תוצאות"],
    nodeLabels: {
      system: "פרומפט מערכת",
      history: "היסטוריית שיחה",
      tools: "תוצאות כלים",
      files: "קבצים",
      planning: "תכנון",
      calls: "קריאות לכלים",
      answer: "תשובה",
      output: "פלט",
      cached: "במטמון",
      wasted: "נזרק",
    },
    subtitle: (applied) =>
      `${ltr("research-agent")} · ריצה ${ltr("8f2c")} · ${applied ? "ריצה חוזרת" : "14 שלבים"}`,
    summary: (applied) =>
      applied
        ? `ריצה חוזרת עם חיפוש מוגבל: ${ltr("410k")} טוקנים במקום ${ltr("674k")}. ההקשר שנזרק ירד מ־${ltr("304k")} ל־${ltr("94k")}.`
        : `הריצה צרכה ${ltr("674k")} טוקנים. רובם פלט חיפוש שנשלף ואז נזרק לפני ניסוח התשובה.`,
    suggestionTitle: "תוצאות כלים הן 61% מהריצה — קצר את פלט החיפוש",
    suggestionDetail: `${ltr("web_search")} מחזיר עמודים שלמים ורובם נזרקים. שמור את 5 התוצאות הראשונות עד ${ltr("2k")} טוקנים כל אחת.`,
    suggestionSaving: `${ltr("−264k")} טוקנים · ${ltr("−$0.79")} לריצה`,
    appliedText: `פלט החיפוש הוגבל ל־${ltr("5 × 2k")} טוקנים`,
    labels: {
      unitLabel: "מדידת זרימה לפי",
      tokensTab: "טוקנים",
      costTab: "$",
      suggestionApplied: "ההצעה הוחלה",
      dismiss: "התעלם",
      applySuggestion: "החל הצעה",
      thisRun: "הריצה הזו",
      cached: "במטמון",
      ofTokens: "מהטוקנים",
      subtitle: (tokens, cost) => `${tokens} טוקנים · ${cost}`,
      ofRun: (p) => `${p} מהריצה`,
    },
  },
  ar: {
    title: "تدفق الرموز",
    columns: ["المدخلات", "المراحل", "المخرجات"],
    nodeLabels: {
      system: "أمر النظام",
      history: "سجل المحادثة",
      tools: "نتائج الأدوات",
      files: "الملفات",
      planning: "التخطيط",
      calls: "استدعاءات الأدوات",
      answer: "الإجابة",
      output: "الناتج",
      cached: "مخزّن مؤقتًا",
      wasted: "مُهمل",
    },
    subtitle: (applied) =>
      `${ltr("research-agent")} · تشغيل ${ltr("8f2c")} · ${applied ? "إعادة تشغيل" : "14 خطوة"}`,
    summary: (applied) =>
      applied
        ? `إعادة تشغيل مع تقييد البحث: ${ltr("410k")} رمز بدلًا من ${ltr("674k")}. انخفض السياق المُهمل من ${ltr("304k")} إلى ${ltr("94k")}.`
        : `استهلك هذا التشغيل ${ltr("674k")} رمز. معظمها مخرجات بحث تُجلب ثم تُهمَل قبل صياغة الإجابة.`,
    suggestionTitle: "تمثّل نتائج الأدوات 61% من التشغيل — اختصر مخرجات البحث",
    suggestionDetail: `تُعيد ${ltr("web_search")} صفحات كاملة ويُهمَل معظمها. احتفظ بأفضل 5 نتائج بحد ${ltr("2k")} رمز لكل نتيجة.`,
    suggestionSaving: `${ltr("−264k")} رمز · ${ltr("−$0.79")} لكل تشغيل`,
    appliedText: `تم تقييد مخرجات البحث إلى ${ltr("5 × 2k")} رمز`,
    labels: {
      unitLabel: "قياس التدفق بوحدة",
      tokensTab: "رموز",
      costTab: "$",
      suggestionApplied: "تم تطبيق الاقتراح",
      dismiss: "تجاهل",
      applySuggestion: "تطبيق الاقتراح",
      thisRun: "هذا التشغيل",
      cached: "مخزّن مؤقتًا",
      ofTokens: "من الرموز",
      subtitle: (tokens, cost) => `${tokens} رمز · ${cost}`,
      ofRun: (p) => `${p} من التشغيل`,
    },
  },
};

type State = {
  hint: boolean;
  unit: TokenFlowUnit;
  applying: boolean;
  applied: boolean;
};

const SETTLED: State = { hint: true, unit: "tokens", applying: false, applied: false };

export default function TokenFlowDemo({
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
  // Flows sweep in, the agent points at tool results, the view switches to
  // dollars, then the fix is applied and the flows thin out.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(1500),
        { delay: 0, apply: (s) => ({ ...s, hint: true }) },
        { delay: 2400, apply: (s) => ({ ...s, unit: "cost" }) },
        { delay: 2200, apply: (s) => ({ ...s, applying: true }) },
        { delay: 900, apply: (s) => ({ ...s, applying: false, applied: true }) },
      ]
    : [];
  const { state, setState } = useMockRun<State>(
    autoplay ? { hint: false, unit: "tokens", applying: false, applied: false } : SETTLED,
    steps,
    { autoplay },
  );
  // Once someone picks a unit, the script stops steering it.
  const [unit, setUnit] = useState<TokenFlowUnit | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const nodes: TokenFlowNode[] = NODES_BASE.map((n) => ({
    ...n,
    label: t.nodeLabels[n.id],
  }));

  const suggestion: TokenFlowSuggestion = {
    nodeId: "tools",
    title: t.suggestionTitle,
    detail: t.suggestionDetail,
    saving: t.suggestionSaving,
    applied: state.applied,
    appliedText: t.appliedText,
  };

  return (
    <TokenFlow
      nodes={nodes}
      links={state.applied ? AFTER : BEFORE}
      title={t.title}
      columns={t.columns}
      subtitle={t.subtitle(state.applied)}
      summary={t.summary(state.applied)}
      unit={unit ?? state.unit}
      onUnitChange={setUnit}
      suggestion={state.hint && !dismissed ? suggestion : null}
      applying={state.applying}
      onApply={() => {
        setState((s) => ({ ...s, applying: true }));
        setTimeout(
          () => setState((s) => ({ ...s, applying: false, applied: true })),
          900,
        );
      }}
      onDismiss={() => setDismissed(true)}
      stats={!thumbnail}
      labels={t.labels}
      intro={autoplay}
    />
  );
}
