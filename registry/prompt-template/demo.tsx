"use client";

import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  PromptTemplate,
  type PromptTemplateLabels,
  type PromptValues,
  type PromptVariable,
} from "./prompt-template";

/** Keeps a Latin name in reading order inside RTL text. */
const ltr = (text: string) => `\u2066${text}\u2069`;

type Copy = {
  title: string;
  subtitle: string;
  template: string;
  variables: PromptVariable[];
  filled: PromptValues;
  labels?: Partial<PromptTemplateLabels>;
};

const copy: Record<DemoLocale, Copy> = {
  en: {
    title: "Demo follow-up",
    subtitle: "Saved prompt · Sales · used 48 times",
    template:
      "Write a follow-up to {{contact}} at {{company}} after yesterday's demo. Answer the two SSO questions from the call using {{attachment}}, keep the tone {{tone}}, stay under {{length}} words, and close by offering a {{meeting}} with our solutions engineer.",
    variables: [
      { name: "contact", type: "text", placeholder: "contact" },
      { name: "company", type: "text", placeholder: "company" },
      {
        name: "attachment",
        type: "file",
        placeholder: "notes file",
        files: [
          { name: "northwind-call-notes.md", tokens: 1_240 },
          { name: "sso-setup-guide.pdf", tokens: 3_860 },
          { name: "pricing-q4-2026.pdf", tokens: 2_115 },
        ],
      },
      {
        name: "tone",
        type: "select",
        placeholder: "tone",
        options: [
          { value: "warm", label: "warm", hint: "friendly, personal" },
          { value: "direct", label: "direct", hint: "short sentences" },
          { value: "formal", label: "formal", hint: "for procurement" },
        ],
      },
      { name: "length", type: "number", min: 50, max: 400, step: 10, defaultNumber: 150 },
      {
        name: "meeting",
        type: "select",
        placeholder: "next step",
        options: [
          { value: "15-minute call", hint: "fastest yes" },
          { value: "30-minute call", hint: "room for a demo" },
          { value: "security review" },
        ],
      },
    ],
    filled: {
      contact: "Priya Raman",
      company: "Northwind Freight",
      attachment: "northwind-call-notes.md",
      tone: "warm",
      length: "120",
      meeting: "30-minute call",
    },
  },
  he: {
    title: "מייל המשך לאחר הדגמה",
    subtitle: "פרומפט שמור · מכירות · בשימוש 48 פעמים",
    template: `כתוב הודעת המשך אל {{contact}} ב־{{company}} לאחר ההדגמה של אתמול. ענה על שתי שאלות ה־${ltr("SSO")} מהשיחה על בסיס {{attachment}}, שמור על טון {{tone}}, אל תחרוג מ־{{length}} מילים, וסיים בהצעה ל{{meeting}} עם מהנדס הפתרונות שלנו.`,
    variables: [
      { name: "contact", type: "text", placeholder: "איש קשר" },
      { name: "company", type: "text", placeholder: "חברה" },
      {
        name: "attachment",
        type: "file",
        placeholder: "קובץ סיכום",
        files: [
          { name: "northwind-call-notes.md", tokens: 1_240 },
          { name: "sso-setup-guide.pdf", tokens: 3_860 },
          { name: "pricing-q4-2026.pdf", tokens: 2_115 },
        ],
      },
      {
        name: "tone",
        type: "select",
        placeholder: "טון",
        options: [
          { value: "warm", label: "חם", hint: "ידידותי ואישי" },
          { value: "direct", label: "ישיר", hint: "משפטים קצרים" },
          { value: "formal", label: "רשמי", hint: "למחלקת רכש" },
        ],
      },
      { name: "length", type: "number", min: 50, max: 400, step: 10, defaultNumber: 150 },
      {
        name: "meeting",
        type: "select",
        placeholder: "הצעד הבא",
        options: [
          { value: "שיחה של 15 דקות", hint: "האישור המהיר ביותר" },
          { value: "שיחה של 30 דקות", hint: "מקום להדגמה" },
          { value: "סקירת אבטחה" },
        ],
      },
    ],
    filled: {
      contact: "פרייה רמאן",
      company: "Northwind Freight",
      attachment: "northwind-call-notes.md",
      tone: "warm",
      length: "120",
      meeting: "שיחה של 30 דקות",
    },
    labels: {
      ready: "מוכן",
      toFill: (count) => <>{count} למילוי</>,
      ofTotal: (filled, total) => (
        <>
          {filled} מתוך {total}
        </>
      ),
      tokens: (count) => <>≈ {count} טוקנים</>,
      nextEmpty: "לשדה הריק הבא",
      saveAsNewTemplate: "שמור כתבנית חדשה",
      saveAsNew: "שמור כחדש",
      send: "שליחה",
      readyStatus: "כל המשתנים מולאו. מוכן לשליחה.",
      remainingStatus: (remaining, total) =>
        `נותרו ${remaining} מתוך ${total} משתנים למילוי.`,
      empty: "ריק",
      more: (label) => `הגדל ${label}`,
      less: (label) => `הקטן ${label}`,
      fileTokens: (count) => `${count.toLocaleString("he-IL")} טוקנים`,
      uploadFile: "העלאת קובץ…",
    },
  },
  ar: {
    title: "متابعة بعد العرض التوضيحي",
    subtitle: "قالب محفوظ · المبيعات · استُخدم 48 مرة",
    template: `اكتب رسالة متابعة إلى {{contact}} في {{company}} بعد العرض التوضيحي أمس. أجب عن سؤالي ${ltr("SSO")} من المكالمة بالاستناد إلى {{attachment}}، وحافظ على نبرة {{tone}}، ولا تتجاوز {{length}} كلمة، واختم باقتراح {{meeting}} مع مهندس الحلول لدينا.`,
    variables: [
      { name: "contact", type: "text", placeholder: "جهة الاتصال" },
      { name: "company", type: "text", placeholder: "الشركة" },
      {
        name: "attachment",
        type: "file",
        placeholder: "ملف الملاحظات",
        files: [
          { name: "northwind-call-notes.md", tokens: 1_240 },
          { name: "sso-setup-guide.pdf", tokens: 3_860 },
          { name: "pricing-q4-2026.pdf", tokens: 2_115 },
        ],
      },
      {
        name: "tone",
        type: "select",
        placeholder: "النبرة",
        options: [
          { value: "warm", label: "ودودة", hint: "شخصية وقريبة" },
          { value: "direct", label: "مباشرة", hint: "جمل قصيرة" },
          { value: "formal", label: "رسمية", hint: "لفريق المشتريات" },
        ],
      },
      { name: "length", type: "number", min: 50, max: 400, step: 10, defaultNumber: 150 },
      {
        name: "meeting",
        type: "select",
        placeholder: "الخطوة التالية",
        options: [
          { value: "مكالمة لمدة 15 دقيقة", hint: "أسرع موافقة" },
          { value: "مكالمة لمدة 30 دقيقة", hint: "مساحة لعرض عملي" },
          { value: "مراجعة أمنية" },
        ],
      },
    ],
    filled: {
      contact: "بريا رامان",
      company: "Northwind Freight",
      attachment: "northwind-call-notes.md",
      tone: "warm",
      length: "120",
      meeting: "مكالمة لمدة 30 دقيقة",
    },
    labels: {
      ready: "جاهز",
      toFill: (count) => <>بقي {count} للتعبئة</>,
      ofTotal: (filled, total) => (
        <>
          {filled} من {total}
        </>
      ),
      tokens: (count) => <>≈ {count} رمز</>,
      nextEmpty: "للحقل الفارغ التالي",
      saveAsNewTemplate: "حفظ كقالب جديد",
      saveAsNew: "حفظ كجديد",
      send: "إرسال",
      readyStatus: "تم ملء جميع المتغيرات. جاهز للإرسال.",
      remainingStatus: (remaining, total) =>
        `بقي ${remaining} من ${total} متغيرات للتعبئة.`,
      empty: "فارغ",
      more: (label) => `زيادة ${label}`,
      less: (label) => `تقليل ${label}`,
      fileTokens: (count) => `${count.toLocaleString("ar")} رمز`,
      uploadFile: "رفع ملف…",
    },
  },
};

type State = { values: PromptValues; active: string | null };

/** One step per character, with an uneven cadence so it reads like typing. */
function type(name: string, text: string): MockStep<State>[] {
  return Array.from(text, (_, i) => ({
    delay: 48 + ((i * 37) % 5) * 14,
    apply: (s: State) => ({
      ...s,
      values: { ...s.values, [name]: text.slice(0, i + 1) },
    }),
  }));
}
const open = (name: string): MockStep<State> => ({
  delay: 0,
  apply: (s) => ({ ...s, active: name }),
});
const set = (name: string, value: string, delay: number): MockStep<State> => ({
  delay,
  apply: (s) => ({ ...s, values: { ...s.values, [name]: value } }),
});
const close = (delay: number): MockStep<State> => ({
  delay,
  apply: (s) => ({ ...s, active: null }),
});

function PromptTemplateDemoInner({
  autoplay,
  locale,
}: {
  autoplay: boolean;
  locale: DemoLocale;
}) {
  const text = copy[locale];
  const filled = text.filled;

  // The agent fills the slots in order: types two names, attaches the call
  // notes, picks a tone, steps the length down and chooses the next step.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(1100),
        open("contact"),
        wait(260),
        ...type("contact", filled.contact),
        wait(380),
        open("company"),
        wait(260),
        ...type("company", filled.company),
        wait(420),
        open("attachment"),
        set("attachment", filled.attachment, 900),
        close(60),
        wait(420),
        open("tone"),
        set("tone", filled.tone, 1000),
        close(60),
        wait(420),
        open("length"),
        set("length", "140", 520),
        set("length", "130", 260),
        set("length", "120", 260),
        close(520),
        wait(360),
        open("meeting"),
        set("meeting", filled.meeting, 1000),
        close(60),
      ]
    : [];
  const { state, setState } = useMockRun<State>(
    autoplay ? { values: {}, active: null } : { values: filled, active: null },
    steps,
    { autoplay },
  );
  // Once someone opens a slot, the script stops steering which one is open.
  const [active, setActive] = useState<string | null | undefined>(undefined);

  return (
    <PromptTemplate
      title={text.title}
      subtitle={text.subtitle}
      template={text.template}
      variables={text.variables}
      values={state.values}
      onValuesChange={(values) => setState((s) => ({ ...s, values }))}
      activeName={active !== undefined ? active : state.active}
      onActiveChange={setActive}
      onSend={() => {}}
      onSaveAsNew={() => {}}
      onUploadFile={() => {}}
      labels={text.labels}
    />
  );
}

export default function PromptTemplateDemo({
  autoplay = true,
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  thumbnail?: boolean;
  locale?: DemoLocale;
}) {
  return <PromptTemplateDemoInner key={locale} autoplay={autoplay} locale={locale} />;
}
