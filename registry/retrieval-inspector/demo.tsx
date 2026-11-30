"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { RollingNumber } from "@/components/ui/rolling-number";
import {
  RetrievalInspector,
  type RetrievalChunk,
  type RetrievalInspectorLabels,
} from "./retrieval-inspector";

type LocalePack = {
  title: string;
  query: string;
  chunks: RetrievalChunk[];
  labels?: Partial<RetrievalInspectorLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Retrieval inspector",
    query: "prorated refund policy for annual plans",
    chunks: [
      {
        id: "c1",
        source: "refund-policy.md",
        section: "§3.2 Partial refunds",
        excerpt:
          "Annual plans canceled within 14 days of renewal qualify for a prorated refund minus any metered overage charges billed in the current cycle.",
        vectorScore: 0.94,
        keywordScore: 0.89,
        tokens: 340,
        highlights: ["prorated refund", "Annual plans", "14 days"],
      },
      {
        id: "c2",
        source: "billing-runbook.pdf",
        section: "p. 11",
        excerpt:
          "Before issuing a manual credit in Stripe, verify whether the workspace has an active annual commitment or enterprise addendum on file.",
        vectorScore: 0.86,
        keywordScore: 0.74,
        tokens: 410,
        highlights: ["manual credit", "annual commitment"],
      },
      {
        id: "c3",
        source: "pricing-faq.mdx",
        section: "Downgrades",
        excerpt:
          "Switching from Annual to Monthly takes effect at the end of the billing period; unused seat credits carry over automatically.",
        vectorScore: 0.79,
        keywordScore: 0.82,
        tokens: 260,
        highlights: ["Annual", "unused seat credits"],
      },
      {
        id: "c4",
        source: "support-macros.json",
        section: "refund_annual",
        excerpt:
          "Standard reply template for annual refund requests: confirm invoice ID, state the 3–5 business day settlement window, and attach the credit note.",
        vectorScore: 0.76,
        keywordScore: 0.68,
        tokens: 290,
        highlights: ["annual refund", "credit note"],
      },
      {
        id: "c5",
        source: "enterprise-msa.pdf",
        section: "§8.4 Termination",
        excerpt:
          "Enterprise agreements require 30 days written notice prior to the renewal date; fees already paid are non-refundable except for material breach.",
        vectorScore: 0.64,
        keywordScore: 0.71,
        tokens: 380,
        highlights: ["renewal date", "non-refundable"],
      },
      {
        id: "c6",
        source: "changelog-2026.md",
        section: "Oct 2026",
        excerpt:
          "Added self-serve invoice downloads and automatic VAT validation for EU workspaces on Pro and Team plans.",
        vectorScore: 0.42,
        keywordScore: 0.35,
        tokens: 190,
        highlights: ["invoice"],
      },
    ],
  },
  he: {
    title: "מפקח אחזור (RAG)",
    query: "מדיניות החזר יחסי לתוכניות שנתיות",
    chunks: [
      {
        id: "c1",
        source: "refund-policy.md",
        section: "§3.2 החזרים חלקיים",
        excerpt:
          "תוכניות שנתיות המבוטלות תוך 14 ימים מהחידוש זכאיות להחזר יחסי בניכוי חיובי חריגה שנמדדו במחזור הנוכחי.",
        vectorScore: 0.94,
        keywordScore: 0.89,
        tokens: 340,
        highlights: ["להחזר יחסי", "תוכניות שנתיות", "14 ימים"],
      },
      {
        id: "c2",
        source: "billing-runbook.pdf",
        section: "עמ׳ 11",
        excerpt:
          "לפני הנפקת זיכוי ידני ב־Stripe, יש לוודא אם לחשבון יש התחייבות שנתית פעילה או נספח ארגוני.",
        vectorScore: 0.86,
        keywordScore: 0.74,
        tokens: 410,
        highlights: ["זיכוי ידני", "התחייבות שנתית"],
      },
      {
        id: "c3",
        source: "pricing-faq.mdx",
        section: "שינמוך תוכנית",
        excerpt:
          "מעבר מתוכנית שנתית לחודשית נכנס לתוקף בסוף תקופת החיוב; יתרת מושבים שלא נוצלה עוברת אוטומטית.",
        vectorScore: 0.79,
        keywordScore: 0.82,
        tokens: 260,
        highlights: ["שנתית", "יתרת מושבים"],
      },
      {
        id: "c4",
        source: "support-macros.json",
        section: "refund_annual",
        excerpt:
          "תבנית מענה לבקשת החזר שנתי: אשר מספר חשבונית, ציין חלון זיכוי של 3–5 ימי עסקים וצרף הודעת זיכוי.",
        vectorScore: 0.76,
        keywordScore: 0.68,
        tokens: 290,
        highlights: ["החזר שנתי", "הודעת זיכוי"],
      },
      {
        id: "c5",
        source: "enterprise-msa.pdf",
        section: "§8.4 סיום הסכם",
        excerpt:
          "הסכמי ארגון דורשים הודעה מראש של 30 יום לפני מועד החידוש; תשלומים שבוצעו אינם ניתנים להחזר.",
        vectorScore: 0.64,
        keywordScore: 0.71,
        tokens: 380,
        highlights: ["מועד החידוש", "אינם ניתנים להחזר"],
      },
      {
        id: "c6",
        source: "changelog-2026.md",
        section: "אוק׳ 2026",
        excerpt:
          "נוספה הורדת חשבוניות בשירות עצמי ואימות מע״מ אוטומטי לסביבות עבודה באיחוד האירופי.",
        vectorScore: 0.42,
        keywordScore: 0.35,
        tokens: 190,
        highlights: ["חשבוניות"],
      },
    ],
    labels: {
      keptOf: (kept, total) => (
        <>
          <RollingNumber value={kept} /> מתוך {total} נבחרו
        </>
      ),
      tok: "טוקנים",
      cutoff: "סף",
      hybrid: "היברידי",
      vector: "וקטורי",
      keyword: "מילות מפתח",
      similarityCutoff: "סף דמיון",
      dragToFilter: "גרור לסינון קטעים",
      pinned: "נעוץ",
      excluded: "מוחרג",
      includeChunk: (s) => `כלול את ${s}`,
      excludeChunk: (s) => `החרג את ${s}`,
      resetOverrides: (n) => (n === 1 ? "אפס שינוי אחד" : `אפס ${n} שינויים`),
      exceedsBudget: (b) => `חורג מתקציב של ${b} טוקנים`,
      appliesNextTurn: "הסף יחול בתור הבא",
      contextUpdated: "ההקשר עודכן",
      useChunks: (n) => (n === 1 ? "השתמש בקטע אחד" : `השתמש ב־${n} קטעים`),
    },
  },
  ar: {
    title: "فاحص الاسترجاع (RAG)",
    query: "سياسة الاسترداد النسبي للخطط السنوية",
    chunks: [
      {
        id: "c1",
        source: "refund-policy.md",
        section: "§3.2 الاسترداد الجزئي",
        excerpt:
          "تؤهّل الخطط السنوية الملغاة خلال 14 يومًا من التجديد لاسترداد نسبي بعد خصم أي رسوم استخدام إضافي في الدورة الحالية.",
        vectorScore: 0.94,
        keywordScore: 0.89,
        tokens: 340,
        highlights: ["لاسترداد نسبي", "الخطط السنوية", "14 يومًا"],
      },
      {
        id: "c2",
        source: "billing-runbook.pdf",
        section: "ص 11",
        excerpt:
          "قبل إصدار رصيد يدوي في Stripe، تحقق مما إذا كانت مساحة العمل مرتبطة بالتزام سنوي نشط أو ملحق مؤسسي.",
        vectorScore: 0.86,
        keywordScore: 0.74,
        tokens: 410,
        highlights: ["رصيد يدوي", "التزام سنوي"],
      },
      {
        id: "c3",
        source: "pricing-faq.mdx",
        section: "تخفيض الخطة",
        excerpt:
          "يسري التحويل من الخطة السنوية إلى الشهرية في نهاية دورة الفوترة؛ وتُرحَّل أرصدة المقاعد غير المستخدمة تلقائيًا.",
        vectorScore: 0.79,
        keywordScore: 0.82,
        tokens: 260,
        highlights: ["السنوية", "أرصدة المقاعد"],
      },
      {
        id: "c4",
        source: "support-macros.json",
        section: "refund_annual",
        excerpt:
          "قالب الرد القياسي لطلبات الاسترداد السنوي: أكّد رقم الفاتورة، واذكر مهلة التسوية (3–5 أيام عمل)، وأرفق إشعار الدائن.",
        vectorScore: 0.76,
        keywordScore: 0.68,
        tokens: 290,
        highlights: ["الاسترداد السنوي", "إشعار الدائن"],
      },
      {
        id: "c5",
        source: "enterprise-msa.pdf",
        section: "§8.4 الإنهاء",
        excerpt:
          "تتطلب الاتفاقيات المؤسسية إشعارًا خطيًا قبل 30 يومًا من تاريخ التجديد؛ والرسوم المدفوعة غير قابلة للاسترداد.",
        vectorScore: 0.64,
        keywordScore: 0.71,
        tokens: 380,
        highlights: ["تاريخ التجديد", "غير قابلة للاسترداد"],
      },
      {
        id: "c6",
        source: "changelog-2026.md",
        section: "أكتوبر 2026",
        excerpt:
          "تمت إضافة تنزيل الفواتير ذاتيًا والتحقق التلقائي من ضريبة القيمة المضافة لمساحات العمل في الاتحاد الأوروبي.",
        vectorScore: 0.42,
        keywordScore: 0.35,
        tokens: 190,
        highlights: ["الفواتير"],
      },
    ],
    labels: {
      keptOf: (kept, total) => (
        <>
          <RollingNumber value={kept} /> من {total} مختارة
        </>
      ),
      tok: "رمز",
      cutoff: "الحد",
      hybrid: "هجين",
      vector: "متجهي",
      keyword: "كلمات",
      similarityCutoff: "حد التشابه",
      dragToFilter: "اسحب لتصفية المقاطع",
      pinned: "مثبّت",
      excluded: "مستبعد",
      includeChunk: (s) => `تضمين ${s}`,
      excludeChunk: (s) => `استبعاد ${s}`,
      resetOverrides: (n) =>
        n === 1 ? "إعادة ضبط تعديل واحد" : `إعادة ضبط ${n} تعديلات`,
      exceedsBudget: (b) => `يتجاوز ميزانية ${b} رمز`,
      appliesNextTurn: "يُطبَّق الحد في الدورة التالية",
      contextUpdated: "تم تحديث السياق",
      useChunks: (n) => (n === 1 ? "استخدام مقطع واحد" : `استخدام ${n} مقاطع`),
    },
  },
};

export default function RetrievalInspectorDemo({
  variant = "Hybrid",
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  return (
    <RetrievalInspector
      title={t.title}
      query={t.query}
      chunks={t.chunks}
      defaultMode={variant === "Vector" ? "vector" : "hybrid"}
      defaultThreshold={variant === "Vector" ? 0.75 : 0.72}
      tokenBudget={1500}
      labels={t.labels}
      onApply={() => {}}
    />
  );
}
