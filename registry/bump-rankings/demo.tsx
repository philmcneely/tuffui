"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { BumpRankings, type BumpRankingsLabels, type BumpSeries } from "./bump-rankings";

const BENCHMARK_SERIES: BumpSeries[] = [
  { id: "sonnet", label: "Sonnet 4.6", values: [94.2, 89.6, 95.1, 87.4, 91.8] },
  { id: "pro", label: "Gemini Pro", values: [91.0, 93.8, 91.4, 94.5, 95.2] },
  { id: "gpt5", label: "GPT-5", values: [92.6, 92.1, 89.8, 91.2, 88.9] },
  { id: "r2", label: "DeepSeek R2", values: [88.4, 91.5, 84.2, 92.8, 86.1] },
  { id: "flash", label: "Gemini Flash", values: [86.5, 85.9, 88.7, 84.9, 90.4] },
];

type LocalePack = {
  benchTitle: string;
  benchSubtitle: string;
  benchCols: string[];
  weeklyTitle: string;
  weeklySubtitle: string;
  weeklyCols: string[];
  weeklyLabels: Record<"code" | "search" | "support" | "sql", string>;
  labels?: Partial<BumpRankingsLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    benchTitle: "Model bump rankings",
    benchSubtitle: "How frontier models trade rank across 5 capability suites",
    benchCols: ["Coding", "Reasoning", "Tool use", "Math", "Long ctx"],
    weeklyTitle: "Agent eval rankings",
    weeklySubtitle: "Weekly pass-rate rank across production agents",
    weeklyCols: ["W1", "W2", "W3", "W4", "W5"],
    weeklyLabels: {
      code: "Code agent",
      search: "Research",
      support: "Support",
      sql: "Data SQL",
    },
  },
  he: {
    benchTitle: "דירוג מודלים לאורך מבחנים",
    benchSubtitle: "איך מודלים מובילים מחליפים מקומות ב־5 תחומי יכולת",
    benchCols: ["קוד", "היגיון", "כלים", "מתמטיקה", "הקשר ארוך"],
    weeklyTitle: "דירוג הערכות סוכנים",
    weeklySubtitle: "שיעור הצלחה שבועי בין סוכנים בייצור",
    weeklyCols: ["ש1", "ש2", "ש3", "ש4", "ש5"],
    weeklyLabels: {
      code: "סוכן קוד",
      search: "מחקר",
      support: "תמיכה",
      sql: "נתוני SQL",
    },
    labels: {
      rank: "דירוג",
      score: "ציון",
      strongestIn: "חזק ביותר ב־",
      avg: "ממוצע",
      upRanks: (n) => (n === 1 ? "↑ מקום אחד" : `↑ ${n} מקומות`),
      downRanks: (n) => (n === 1 ? "↓ מקום אחד" : `↓ ${n} מקומות`),
      heldRank: "שמר על מיקום",
    },
  },
  ar: {
    benchTitle: "ترتيب النماذج عبر الاختبارات",
    benchSubtitle: "كيف تتبادل النماذج الرائدة المراكز عبر 5 معايير قدرات",
    benchCols: ["البرمجة", "الاستدلال", "الأدوات", "الرياضيات", "سياق طويل"],
    weeklyTitle: "ترتيب تقييمات الوكلاء",
    weeklySubtitle: "معدل النجاح الأسبوعي بين الوكلاء في الإنتاج",
    weeklyCols: ["أ1", "أ2", "أ3", "أ4", "أ5"],
    weeklyLabels: {
      code: "وكيل الكود",
      search: "البحث",
      support: "الدعم",
      sql: "بيانات SQL",
    },
    labels: {
      rank: "الترتيب",
      score: "النتيجة",
      strongestIn: "الأقوى في",
      avg: "المتوسط",
      upRanks: (n) => (n === 1 ? "↑ مركز واحد" : `↑ ${n} مراكز`),
      downRanks: (n) => (n === 1 ? "↓ مركز واحد" : `↓ ${n} مراكز`),
      heldRank: "حافظ على مركزه",
    },
  },
};

export default function BumpRankingsDemo({
  variant = "Benchmarks",
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];

  if (variant === "Weekly") {
    const weeklySeries: BumpSeries[] = [
      { id: "code", label: t.weeklyLabels.code, values: [78.4, 83.2, 86.0, 91.4, 93.8] },
      {
        id: "search",
        label: t.weeklyLabels.search,
        values: [89.1, 88.4, 87.9, 89.0, 90.2],
      },
      {
        id: "support",
        label: t.weeklyLabels.support,
        values: [84.0, 86.5, 88.8, 87.2, 88.5],
      },
      { id: "sql", label: t.weeklyLabels.sql, values: [72.5, 76.1, 81.4, 84.9, 86.3] },
    ];
    return (
      <BumpRankings
        columns={t.weeklyCols}
        series={weeklySeries}
        title={t.weeklyTitle}
        subtitle={t.weeklySubtitle}
        formatValue={(v) => `${v.toFixed(1)}%`}
        labels={t.labels}
      />
    );
  }

  return (
    <BumpRankings
      columns={t.benchCols}
      series={BENCHMARK_SERIES}
      title={t.benchTitle}
      subtitle={t.benchSubtitle}
      formatValue={(v) => v.toFixed(1)}
      labels={t.labels}
    />
  );
}
