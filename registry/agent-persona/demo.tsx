"use client";

import {
  AddressBook,
  CalendarBlank,
  CreditCard,
  EnvelopeSimple,
  FileText,
  Globe,
  Table,
  TerminalWindow,
} from "@phosphor-icons/react";
import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  AgentPersona,
  PERSONA_GREETINGS,
  PERSONA_LOOKS,
  type AgentPersonaLabels,
  type AgentPersonaValue,
  type PersonaGreetings,
  type PersonaTool,
  type PersonaVoice,
} from "./agent-persona";

type Copy = {
  title: string;
  agentName: string;
  voices: PersonaVoice[];
  tools: PersonaTool[];
  greetings: PersonaGreetings;
  labels?: Partial<AgentPersonaLabels>;
};

const copy: Record<DemoLocale, Copy> = {
  en: {
    title: "New agent",
    agentName: "Mira",
    voices: [
      { id: "ember", label: "Ember", hint: "Warm · low · unhurried" },
      { id: "slate", label: "Slate", hint: "Even · mid · precise" },
      { id: "juniper", label: "Juniper", hint: "Bright · light · quick" },
      { id: "harbor", label: "Harbor", hint: "Calm · deep · steady" },
    ],
    tools: [
      { id: "web", label: "Web search", icon: Globe },
      { id: "calendar", label: "Calendar", icon: CalendarBlank },
      { id: "email", label: "Email", icon: EnvelopeSimple },
      { id: "files", label: "Files", icon: FileText },
      { id: "sheets", label: "Sheets", icon: Table },
      { id: "crm", label: "Contacts", icon: AddressBook },
      { id: "code", label: "Code runner", icon: TerminalWindow },
      { id: "payments", label: "Payments", icon: CreditCard },
    ],
    greetings: PERSONA_GREETINGS,
  },
  he: {
    title: "סוכן חדש",
    agentName: "מירה",
    voices: [
      { id: "ember", label: "גחלת", hint: "חם · נמוך · נינוח" },
      { id: "slate", label: "צפחה", hint: "מאוזן · בינוני · מדויק" },
      { id: "juniper", label: "ערער", hint: "בהיר · קליל · זריז" },
      { id: "harbor", label: "נמל", hint: "רגוע · עמוק · יציב" },
    ],
    tools: [
      { id: "web", label: "חיפוש ברשת", icon: Globe },
      { id: "calendar", label: "יומן", icon: CalendarBlank },
      { id: "email", label: "דוא״ל", icon: EnvelopeSimple },
      { id: "files", label: "קבצים", icon: FileText },
      { id: "sheets", label: "גיליונות", icon: Table },
      { id: "crm", label: "אנשי קשר", icon: AddressBook },
      { id: "code", label: "הרצת קוד", icon: TerminalWindow },
      { id: "payments", label: "תשלומים", icon: CreditCard },
    ],
    greetings: {
      formal: {
        brief: "בוקר טוב. אני {name}. במה אוכל לסייע היום?",
        balanced:
          "בוקר טוב. אני {name}, העוזרת האישית שלך. אוכל לנהל את היומן, לנסח תכתובות ולחקור שאלות. במה אוכל לסייע היום?",
        detailed:
          "בוקר טוב. אני {name}, ואלווה אותך היום. אוכל לארגן את היומן שלך, לנסח ולשלוח הודעות בשמך, ולבצע מחקר מעמיק עם מקורות מצורפים. מאיפה תרצה להתחיל?",
      },
      friendly: {
        brief: "היי, אני {name}. במה אפשר לעזור?",
        balanced:
          "היי, אני {name}! אני יכולה לסדר את היומן, לנסח מיילים ולאתר תשובות. על מה עובדים היום?",
        detailed:
          "היי, אני {name}! תחשוב עליי כזוג ידיים נוסף: אני יכולה לעשות סדר ביומן, לכתוב מיילים בסגנון שלך ולבדוק כל נושא שמסקרן אותך, עם קישורים כדי שתוכל לאמת. מה קודם?",
      },
      casual: {
        brief: "היי! כאן {name}. מה העניינים?",
        balanced: "היי, כאן {name}! בלאגן ביומן, מייל תקוע או שאלה מהירה — זרוק אליי.",
        detailed:
          "היי, כאן {name}! אני טובה בדברים ששואבים לך את היום: להזיז פגישות, לכתוב את המייל שדחית כל השבוע ולשלוף תשובות עם קישורים לבדיקה. אז מה על הפרק?",
      },
    },
    labels: {
      draft: "טיוטה",
      draftNamed: (name) => `טיוטה · ${name}`,
      unnamedAgent: "הסוכן שלך",
      unnamed: "ללא שם",
      avatarLookAria: (index, total) => `מראה אווטאר ${index} מתוך ${total}. החלף מראה`,
      nameLabel: "שם",
      namePlaceholder: "תן שם לסוכן",
      toneLabel: "טון",
      toneFormal: "רשמי",
      toneFriendly: "ידידותי",
      toneCasual: "קליל",
      lengthLabel: "אורך",
      lengthBrief: "קצר",
      lengthBalanced: "מאוזן",
      lengthDetailed: "מפורט",
      voiceLabel: "קול",
      toolsLabel: "כלים",
      ofMaxTools: (count, max) => (
        <>
          {count}&nbsp;מתוך {max}
        </>
      ),
      toolLimitTitle: (max) => `הגעת למגבלת ${max} כלים`,
      toolLimitReached: "הגעת למגבלה — כבה כלי אחד כדי להוסיף אחר.",
      preview: "תצוגה מקדימה",
      live: "חי",
      canUse: "יכול להשתמש ב",
      canUseAria: "כלים שהסוכן יכול להשתמש בהם",
      noTools: "ללא כלים — צ׳אט בלבד.",
      cancel: "ביטול",
      saveAgent: "שמור סוכן",
    },
  },
  ar: {
    title: "وكيل جديد",
    agentName: "ميرا",
    voices: [
      { id: "ember", label: "جمر", hint: "دافئ · منخفض · هادئ" },
      { id: "slate", label: "أردواز", hint: "متوازن · متوسط · دقيق" },
      { id: "juniper", label: "عرعر", hint: "مشرق · خفيف · سريع" },
      { id: "harbor", label: "ميناء", hint: "رزين · عميق · ثابت" },
    ],
    tools: [
      { id: "web", label: "بحث الويب", icon: Globe },
      { id: "calendar", label: "التقويم", icon: CalendarBlank },
      { id: "email", label: "البريد", icon: EnvelopeSimple },
      { id: "files", label: "الملفات", icon: FileText },
      { id: "sheets", label: "الجداول", icon: Table },
      { id: "crm", label: "جهات الاتصال", icon: AddressBook },
      { id: "code", label: "مشغّل الأكواد", icon: TerminalWindow },
      { id: "payments", label: "المدفوعات", icon: CreditCard },
    ],
    greetings: {
      formal: {
        brief: "صباح الخير. أنا {name}. كيف يمكنني مساعدتك اليوم؟",
        balanced:
          "صباح الخير. أنا {name}، مساعدتك الذكية. يمكنني تنظيم جدولك، وصياغة المراسلات، والبحث في الأسئلة. كيف أساعدك اليوم؟",
        detailed:
          "صباح الخير. أنا {name}، وسأرافقك اليوم. يمكنني ترتيب تقويمك، وصياغة الرسائل وإرسالها نيابةً عنك، وإجراء بحث معمّق مع توثيق المصادر. من أين تود أن نبدأ؟",
      },
      friendly: {
        brief: "أهلاً، أنا {name}. بماذا أساعدك؟",
        balanced:
          "أهلاً، أنا {name}! أستطيع ترتيب تقويمك، وكتابة رسائل البريد، والبحث عن الإجابات. على ماذا نعمل اليوم؟",
        detailed:
          "أهلاً، أنا {name}! اعتبرني يداً إضافية معك: أرتب لك التقويم، وأكتب الرسائل بأسلوبك، وأتحقق من أي موضوع يهمك مع روابط لتراجع المصدر بنفسك. بمَ نبدأ؟",
      },
      casual: {
        brief: "مرحباً! معك {name}. ما الجديد؟",
        balanced:
          "مرحباً، معك {name}! فوضى في التقويم، رسالة محيّرة، أو سؤال سريع — أرسله إليّ فوراً.",
        detailed:
          "مرحباً، معك {name}! أتقن المهام التي تستهلك يومك: إعادة جدولة الاجتماعات، وكتابة الرسالة التي تؤجلها، وإحضار الإجابات مع الروابط للتحقق. ما الذي على جدولك الآن؟",
      },
    },
    labels: {
      draft: "مسودة",
      draftNamed: (name) => `مسودة · ${name}`,
      unnamedAgent: "وكيلك",
      unnamed: "بلا اسم",
      avatarLookAria: (index, total) => `مظهر الصورة ${index} من ${total}. تغيير المظهر`,
      nameLabel: "الاسم",
      namePlaceholder: "سمِّ وكيلك",
      toneLabel: "النبرة",
      toneFormal: "رسمي",
      toneFriendly: "ودود",
      toneCasual: "عفوي",
      lengthLabel: "الطول",
      lengthBrief: "موجز",
      lengthBalanced: "متوازن",
      lengthDetailed: "مفصّل",
      voiceLabel: "الصوت",
      toolsLabel: "الأدوات",
      ofMaxTools: (count, max) => (
        <>
          {count}&nbsp;من {max}
        </>
      ),
      toolLimitTitle: (max) => `تم بلوغ الحد الأقصى (${max} أدوات)`,
      toolLimitReached: "تم بلوغ الحد الأقصى — أوقف أداة لإضافة أخرى.",
      preview: "معاينة",
      live: "مباشر",
      canUse: "يمكنه استخدام",
      canUseAria: "الأدوات التي يمكن لهذا الوكيل استخدامها",
      noTools: "بلا أدوات — محادثة فقط.",
      cancel: "إلغاء",
      saveAgent: "حفظ الوكيل",
    },
  },
};

const START: AgentPersonaValue = {
  name: "",
  lookId: PERSONA_LOOKS[0].id,
  tone: 50,
  length: 50,
  voiceId: "slate",
  toolIds: ["web", "calendar"],
};

/** Glides a slider from one value to another in small steps, like a drag. */
function drag(
  key: "tone" | "length",
  from: number,
  to: number,
  { startDelay = 0, steps = 10 } = {},
): MockStep<AgentPersonaValue>[] {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    const eased = 1 - (1 - t) ** 3;
    return {
      delay: (i === 0 ? startDelay : 0) + 45,
      apply: (s) => ({ ...s, [key]: Math.round(from + (to - from) * eased) }),
    };
  });
}

const typeName = (name: string, startDelay: number): MockStep<AgentPersonaValue>[] =>
  Array.from(name, (_, i) => ({
    delay: (i === 0 ? startDelay : 0) + 120 + ((i * 37) % 3) * 30,
    apply: (s) => ({ ...s, name: name.slice(0, i + 1) }),
  }));

const look = (i: number, delay: number): MockStep<AgentPersonaValue> => ({
  delay,
  apply: (s) => ({ ...s, lookId: PERSONA_LOOKS[i].id }),
});

const toggle = (id: string, delay: number): MockStep<AgentPersonaValue> => ({
  delay,
  apply: (s) => ({
    ...s,
    toolIds: s.toolIds.includes(id)
      ? s.toolIds.filter((t) => t !== id)
      : [...s.toolIds, id],
  }),
});

function AgentPersonaDemoInner({
  autoplay,
  locale,
}: {
  autoplay: boolean;
  locale: DemoLocale;
}) {
  const text = copy[locale];
  const settled: AgentPersonaValue = {
    name: text.agentName,
    lookId: PERSONA_LOOKS[3].id,
    tone: 80,
    length: 76,
    voiceId: "juniper",
    toolIds: ["calendar", "email", "files", "crm", "sheets"],
  };

  // A name is typed, the avatar cycled to a look, the tone pushed casual and
  // the length pulled brief — the greeting rewrites each time — tools are
  // swapped until the cap is hit, and the length opens up to detailed.
  const steps: MockStep<AgentPersonaValue>[] = autoplay
    ? [
        ...typeName(text.agentName, 900),
        look(1, 700),
        look(2, 420),
        look(3, 420),
        ...drag("tone", 50, 80, { startDelay: 700 }),
        ...drag("length", 50, 22, { startDelay: 1300 }),
        { delay: 1300, apply: (s) => ({ ...s, voiceId: "juniper" }) },
        toggle("email", 1000),
        toggle("web", 450),
        toggle("files", 450),
        toggle("crm", 450),
        toggle("sheets", 450),
        ...drag("length", 22, 76, { startDelay: 1200 }),
        wait(800),
      ]
    : [];
  const { state } = useMockRun<AgentPersonaValue>(autoplay ? START : settled, steps, {
    autoplay,
  });

  // Once someone edits the card, their value wins over the script.
  const [mine, setMine] = useState<AgentPersonaValue | null>(null);

  return (
    <AgentPersona
      title={text.title}
      voices={text.voices}
      tools={text.tools}
      greetings={text.greetings}
      labels={text.labels}
      maxTools={5}
      value={mine ?? state}
      onValueChange={setMine}
      onSave={() => {}}
      onCancel={() => {}}
    />
  );
}

export default function AgentPersonaDemo({
  autoplay = true,
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  thumbnail?: boolean;
  locale?: DemoLocale;
}) {
  return <AgentPersonaDemoInner key={locale} autoplay={autoplay} locale={locale} />;
}
