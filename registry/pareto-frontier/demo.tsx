"use client";

import type { DemoLocale } from "@/components/docs/demo";
import {
  ParetoFrontier,
  type ParetoFrontierLabels,
  type ParetoPoint,
} from "./pareto-frontier";

const ltr = (text: string) => `⁦${text}⁩`;

const MODELS_BASE = [
  {
    id: "flash-lite",
    label: "Flash Lite",
    tier: "fast",
    x: 0.45,
    y: 74.2,
    meta: "210ms",
  },
  { id: "haiku", label: "Haiku 4.5", tier: "fast", x: 1.1, y: 82.6, meta: "310ms" },
  { id: "mini", label: "GPT-5 Mini", tier: "balanced", x: 1.55, y: 80.1, meta: "380ms" },
  {
    id: "flash",
    label: "Gemini Flash",
    tier: "balanced",
    x: 1.8,
    y: 86.8,
    meta: "340ms",
  },
  { id: "sonnet", label: "Sonnet 4.6", tier: "flagship", x: 3.4, y: 92.4, meta: "620ms" },
  { id: "gpt5", label: "GPT-5", tier: "flagship", x: 4.6, y: 90.2, meta: "740ms" },
  { id: "pro", label: "Gemini Pro", tier: "flagship", x: 4.9, y: 94.1, meta: "790ms" },
  { id: "opus", label: "Opus 4.6", tier: "heavy", x: 7.2, y: 95.8, meta: "1.2s" },
] as const;

const PROMPTS: ParetoPoint[] = [
  { id: "zero", label: "Zero-shot", group: "v1", x: 340, y: 71.5, meta: "480 tok" },
  { id: "few", label: "3-shot", group: "v2", x: 520, y: 83.4, meta: "1.1k tok" },
  { id: "cot", label: "CoT + Rubric", group: "v3", x: 890, y: 90.8, meta: "1.8k tok" },
  { id: "rag", label: "RAG Naive", group: "v2", x: 1050, y: 85.2, meta: "2.4k tok" },
  {
    id: "rerank",
    label: "RAG + Rerank",
    group: "v4",
    x: 1280,
    y: 94.6,
    meta: "2.1k tok",
  },
  { id: "multi", label: "Multi-agent", group: "v5", x: 2100, y: 96.1, meta: "4.8k tok" },
];

type LocalePack = {
  modelsTitle: string;
  modelsSubtitle: string;
  modelsX: string;
  modelsY: string;
  promptsTitle: string;
  promptsSubtitle: string;
  promptsX: string;
  promptsY: string;
  tiers: Record<"fast" | "balanced" | "flagship" | "heavy", string>;
  labels?: Partial<ParetoFrontierLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    modelsTitle: "Model Pareto frontier",
    modelsSubtitle: "Cost per 1k agent runs vs. SWE-bench pass rate",
    modelsX: "Cost / 1k runs",
    modelsY: "Eval score",
    promptsTitle: "Prompt Pareto frontier",
    promptsSubtitle: "Latency vs. accuracy across 240 support tickets",
    promptsX: "Median latency",
    promptsY: "Accuracy",
    tiers: { fast: "Fast", balanced: "Balanced", flagship: "Flagship", heavy: "Heavy" },
  },
  he: {
    modelsTitle: "גבול פארטו של מודלים",
    modelsSubtitle: `עלות ל־1,000 ריצות מול ציון ${ltr("SWE-bench")}`,
    modelsX: "עלות / 1k ריצות",
    modelsY: "ציון הערכה",
    promptsTitle: "גבול פארטו של פרומפטים",
    promptsSubtitle: "זמן תגובה מול דיוק על 240 פניות תמיכה",
    promptsX: "חציון שיהוי",
    promptsY: "דיוק",
    tiers: { fast: "מהיר", balanced: "מאוזן", flagship: "דגל", heavy: "כבד" },
    labels: {
      noneUnderCap: "אין מתחת לתקרה",
      frontier: "בחזית",
      dominated: "נחות",
      dragHint: (xLabel) => `גרור את קו התקרה לסינון לפי ${xLabel}`,
      eligibleOf: (a, b) => `${a} מתוך ${b} עומדים בתקרה`,
    },
  },
  ar: {
    modelsTitle: "حد باريتو للنماذج",
    modelsSubtitle: `التكلفة لكل 1,000 تشغيل مقابل معدل نجاح ${ltr("SWE-bench")}`,
    modelsX: "التكلفة / 1k",
    modelsY: "نتيجة التقييم",
    promptsTitle: "حد باريتو للأوامر",
    promptsSubtitle: "الكمون مقابل الدقة عبر 240 تذكرة دعم",
    promptsX: "متوسط الكمون",
    promptsY: "الدقة",
    tiers: { fast: "سريع", balanced: "متوازن", flagship: "رائد", heavy: "ثقيل" },
    labels: {
      noneUnderCap: "لا شيء ضمن السقف",
      frontier: "على الحد",
      dominated: "مُتفوَّق عليه",
      dragHint: (xLabel) => `اسحب شريط السقف للتصفية حسب ${xLabel}`,
      eligibleOf: (a, b) => `${a} من ${b} ضمن السقف`,
    },
  },
};

export default function ParetoFrontierDemo({
  variant = "Models",
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];

  if (variant === "Prompts") {
    return (
      <ParetoFrontier
        points={PROMPTS}
        title={t.promptsTitle}
        subtitle={t.promptsSubtitle}
        xLabel={t.promptsX}
        yLabel={t.promptsY}
        formatX={(v) => `${Math.round(v)}ms`}
        formatY={(v) => `${v.toFixed(1)}%`}
        defaultCap={1400}
        labels={t.labels}
      />
    );
  }

  const models: ParetoPoint[] = MODELS_BASE.map((m) => ({
    id: m.id,
    label: m.label,
    group: t.tiers[m.tier],
    x: m.x,
    y: m.y,
    meta: m.meta,
  }));

  return (
    <ParetoFrontier
      points={models}
      title={t.modelsTitle}
      subtitle={t.modelsSubtitle}
      xLabel={t.modelsX}
      yLabel={t.modelsY}
      formatX={(v) => `$${v.toFixed(2)}`}
      formatY={(v) => `${v.toFixed(1)}%`}
      defaultCap={5.2}
      labels={t.labels}
    />
  );
}
