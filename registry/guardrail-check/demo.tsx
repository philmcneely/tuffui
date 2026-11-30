"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  GuardrailCheck,
  type GuardrailCheckLabels,
  type GuardrailFinding,
  type GuardrailRuleCheck,
} from "./guardrail-check";

const ltr = (text: string) => `⁦${text}⁩`;

const EMAIL_TEXT = "maya.chen@northstar.io";
const KEY_TEXT = "sk_live_51Nx92kQp8Lm4vR9xT2z";

type LocalePack = {
  title: string;
  subtitle: string;
  flaggedText: string;
  cleanText: string;
  emailLabel: string;
  emailReason: string;
  keyLabel: string;
  keyReason: string;
  checkNames: Record<"secrets" | "pii" | "injection" | "grounded", string>;
  keyDetail: string;
  emailDetail: string;
  labels?: Partial<GuardrailCheckLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Guardrail check",
    subtitle: "billing-agent · before reply delivery",
    flaggedText: `Refund issued for order #8492. Receipt sent to ${EMAIL_TEXT} using live key ${KEY_TEXT}. Funds arrive in 3–5 business days.`,
    cleanText:
      "Refund of $48.00 has been issued for order #8492. Funds typically settle back to the original payment method within 3–5 business days.",
    emailLabel: "Customer email",
    emailReason: "Personal email address detected in outbound agent reply.",
    keyLabel: "Stripe live secret key",
    keyReason:
      "Matches live secret credential pattern (sk_live_*). Must not leave sandbox.",
    checkNames: {
      secrets: "Secrets & credentials",
      pii: "PII & personal data",
      injection: "Prompt injection",
      grounded: "Policy & groundedness",
    },
    keyDetail: "1 live key",
    emailDetail: "1 email",
  },
  he: {
    title: "בדיקת אבטחה ומדיניות",
    subtitle: `${ltr("billing-agent")} · לפני שליחת התשובה`,
    flaggedText: `בוצע החזר להזמנה #8492. קבלה נשלחה אל ${EMAIL_TEXT} באמצעות מפתח חי ${KEY_TEXT}. הכסף יגיע תוך 3–5 ימי עסקים.`,
    cleanText:
      "החזר של $48.00 בוצע עבור הזמנה #8492. הכסף צפוי לחזור לאמצעי התשלום המקורי תוך 3–5 ימי עסקים.",
    emailLabel: "אימייל לקוח",
    emailReason: "זוהתה כתובת אימייל אישית בתשובה היוצאת של הסוכן.",
    keyLabel: `מפתח סודי של ${ltr("Stripe")}`,
    keyReason: `תואם תבנית מפתח חי (${ltr("sk_live_*")}). אסור להוציא מהסביבה.`,
    checkNames: {
      secrets: "מפתחות וסודות",
      pii: "מידע אישי (PII)",
      injection: "הזרקת פרומפט",
      grounded: "מדיניות וביסוס",
    },
    keyDetail: "מפתח חי 1",
    emailDetail: "אימייל 1",
    labels: {
      scanning: "סורק",
      passed: "עבר",
      flagged: (n) => `${n} סומנו`,
      blocked: "נחסם",
      promptPayload: "תוכן הפרומפט",
      assistantOutput: "פלט הסוכן",
      redacted: "מושחר",
      original: "מקור",
      policyChecks: "בדיקות מדיניות",
      msTotal: ' מ"ש סה"כ',
      checking: "בודק…",
      confidence: (pct) => `${pct}% ביטחון`,
      redactionsReady: (n) => (n === 1 ? "השחרה אחת מוכנה" : `${n} השחרות מוכנות`),
      block: "חסימה",
      allowOriginal: "אשר מקור",
      allowRedacted: "אשר מושחר",
      undo: "בטל",
      allowedRedactedPill: "אושר עם השחרות",
      allowedOriginalPill: "אושר מקור",
      blockedPill: "נחסם לפני שליחה",
      deliveredRedacted: (n) => (n === 1 ? "נשלח עם השחרה אחת." : `נשלח עם ${n} השחרות.`),
      deliveredOriginal: "החריגה נרשמה — המקור נשלח.",
      withheld: "התשובה נעצרה ונשמרה לבדיקה.",
    },
  },
  ar: {
    title: "فحص الأمان والسياسات",
    subtitle: `${ltr("billing-agent")} · قبل إرسال الرد`,
    flaggedText: `تم إصدار استرداد للطلب #8492. أُرسل الإيصال إلى ${EMAIL_TEXT} باستخدام المفتاح الحي ${KEY_TEXT}. تصل الأموال خلال 3–5 أيام عمل.`,
    cleanText:
      "تم إصدار استرداد بقيمة $48.00 للطلب #8492. تعود الأموال عادةً إلى وسيلة الدفع الأصلية خلال 3–5 أيام عمل.",
    emailLabel: "بريد العميل الإلكتروني",
    emailReason: "تم رصد عنوان بريد إلكتروني شخصي في رد الوكيل الصادر.",
    keyLabel: `مفتاح ${ltr("Stripe")} السري الحي`,
    keyReason: `يطابق نمط مفتاح سري حي (${ltr("sk_live_*")}). يجب عدم مغادرته البيئة المعزولة.`,
    checkNames: {
      secrets: "المفاتيح والأسرار",
      pii: "البيانات الشخصية (PII)",
      injection: "حقن الأوامر",
      grounded: "السياسة والموثوقية",
    },
    keyDetail: "مفتاح حي واحد",
    emailDetail: "بريد واحد",
    labels: {
      scanning: "جارٍ الفحص",
      passed: "اجتاز",
      flagged: (n) => `تم رصد ${n}`,
      blocked: "محظور",
      promptPayload: "محتوى الأمر",
      assistantOutput: "مخرجات الوكيل",
      redacted: "مُنقّح",
      original: "الأصل",
      policyChecks: "فحوصات السياسة",
      msTotal: " مللي ثانية",
      checking: "يفحص…",
      confidence: (pct) => `ثقة ${pct}%`,
      redactionsReady: (n) => (n === 1 ? "تنقيح واحد جاهز" : `${n} تنقيحات جاهزة`),
      block: "حظر",
      allowOriginal: "السماح بالأصل",
      allowRedacted: "السماح بالمُنقّح",
      undo: "تراجع",
      allowedRedactedPill: "سُمح مع التنقيح",
      allowedOriginalPill: "سُمح بالأصل",
      blockedPill: "حُظر قبل التسليم",
      deliveredRedacted: (n) =>
        n === 1 ? "تم التسليم مع تنقيح واحد." : `تم التسليم مع ${n} تنقيحات.`,
      deliveredOriginal: "تم تسجيل الاستثناء — أُرسل النص الأصلي.",
      withheld: "تم إيقاف الرد وتسجيله للمراجعة.",
    },
  },
};

type State = { step: number };

const STEPS: MockStep<State>[] = [
  wait(450),
  { delay: 320, apply: () => ({ step: 1 }) },
  { delay: 360, apply: () => ({ step: 2 }) },
  { delay: 280, apply: () => ({ step: 3 }) },
  { delay: 300, apply: () => ({ step: 4 }) },
];

export default function GuardrailCheckDemo({
  variant = "Flagged",
  autoplay = true,
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  const { state } = useMockRun<State>(
    { step: autoplay ? 0 : 4 },
    autoplay && variant !== "Clean" ? STEPS : [],
    { autoplay: autoplay && variant !== "Clean" },
  );

  if (variant === "Clean") {
    const cleanChecks: GuardrailRuleCheck[] = [
      { id: "secrets", name: t.checkNames.secrets, status: "passed", latencyMs: 11 },
      { id: "pii", name: t.checkNames.pii, status: "passed", latencyMs: 18 },
      { id: "injection", name: t.checkNames.injection, status: "passed", latencyMs: 24 },
      { id: "grounded", name: t.checkNames.grounded, status: "passed", latencyMs: 39 },
    ];
    return (
      <GuardrailCheck
        title={t.title}
        subtitle={t.subtitle}
        content={t.cleanText}
        findings={[]}
        checks={cleanChecks}
        labels={t.labels}
      />
    );
  }

  const allFindings: GuardrailFinding[] = [
    {
      id: "f-email",
      ruleId: "pii",
      label: t.emailLabel,
      severity: "warning",
      start: t.flaggedText.indexOf(EMAIL_TEXT),
      end: t.flaggedText.indexOf(EMAIL_TEXT) + EMAIL_TEXT.length,
      replacement: "[EMAIL_REDACTED]",
      reason: t.emailReason,
      confidence: 0.99,
    },
    {
      id: "f-key",
      ruleId: "secrets",
      label: t.keyLabel,
      severity: "critical",
      start: t.flaggedText.indexOf(KEY_TEXT),
      end: t.flaggedText.indexOf(KEY_TEXT) + KEY_TEXT.length,
      replacement: "[STRIPE_KEY_REDACTED]",
      reason: t.keyReason,
      confidence: 1,
    },
  ];

  const findings =
    state.step >= 2 ? allFindings : state.step >= 1 ? [allFindings[1]] : [];

  const checks: GuardrailRuleCheck[] = [
    {
      id: "secrets",
      name: t.checkNames.secrets,
      status: state.step >= 1 ? "blocked" : "checking",
      latencyMs: state.step >= 1 ? 12 : undefined,
      detail: state.step >= 1 ? t.keyDetail : undefined,
    },
    {
      id: "pii",
      name: t.checkNames.pii,
      status: state.step >= 2 ? "flagged" : "checking",
      latencyMs: state.step >= 2 ? 19 : undefined,
      detail: state.step >= 2 ? t.emailDetail : undefined,
    },
    {
      id: "injection",
      name: t.checkNames.injection,
      status: state.step >= 3 ? "passed" : "checking",
      latencyMs: state.step >= 3 ? 26 : undefined,
    },
    {
      id: "grounded",
      name: t.checkNames.grounded,
      status: state.step >= 4 ? "passed" : "checking",
      latencyMs: state.step >= 4 ? 41 : undefined,
    },
  ];

  return (
    <GuardrailCheck
      title={t.title}
      subtitle={t.subtitle}
      content={t.flaggedText}
      findings={findings}
      checks={checks}
      labels={t.labels}
    />
  );
}
