"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { RollingNumber } from "@/components/ui/rolling-number";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  CoEditDoc,
  type CoEditDecision,
  type CoEditDocLabels,
  type CoEditSection,
  type CoEditSegment,
} from "./co-edit-doc";

const ltr = (text: string) => `\u2066${text}\u2069`;

type Edit = { delete: string; insert: string; comment: string };
type Id = "price" | "credits" | "date";
type Progress = { marked: boolean; typed: number; noted: boolean };

type LocalePack = {
  title: string;
  agentName: string;
  userName: string;
  userAvatarName: string;
  edits: Record<Id, Edit>;
  buildSections: (seg: (id: Id) => CoEditSegment) => CoEditSection[];
  labels?: Partial<CoEditDocLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Pricing page brief",
    agentName: "Agent",
    userName: "You",
    userAvatarName: "Maya Chen",
    edits: {
      price: {
        delete: "$24",
        insert: "$20",
        comment:
          "Finance approved $20 for annual billing in Tuesday's pricing review. $24 stays as the monthly price.",
      },
      credits: {
        delete: "Every plan includes unlimited AI credits.",
        insert:
          "Every plan includes 2,000 AI credits a month; Team can add more at $10 per 1,000.",
        comment:
          "“Unlimited” clashes with the fair-use cap legal added to the terms. 2,000 covers 94% of Team workspaces today.",
      },
      date: {
        delete: "Monday, Nov 24",
        insert: "Tuesday, Nov 25",
        comment:
          "The billing migration freezes deploys on Nov 24. Tuesday is the first clear day.",
      },
    },
    buildSections: (seg) => [
      {
        id: "goal",
        label: "§1",
        title: "Goal",
        paragraphs: [
          [
            "Ship the new pricing page before the Q4 sales kickoff, so reps can link to it in outbound from day one.",
          ],
        ],
      },
      {
        id: "plans",
        label: "§2",
        title: "Plans",
        paragraphs: [
          [
            "Three plans: Starter, Team and Enterprise. Team costs ",
            seg("price"),
            " per seat a month, billed annually. ",
            seg("credits"),
          ],
          ["Enterprise adds SSO, audit logs and a named support contact."],
        ],
      },
      {
        id: "launch",
        label: "§3",
        title: "Launch",
        paragraphs: [
          [
            "Go live on ",
            seg("date"),
            ", with the announcement email going out the same morning at 9:00 PT.",
          ],
        ],
      },
    ],
  },
  he: {
    title: "תקציר עמוד תמחור",
    agentName: "סוכן",
    userName: "את/ה",
    userAvatarName: "מאיה חן",
    edits: {
      price: {
        delete: ltr("$24"),
        insert: ltr("$20"),
        comment: `הכספים אישרו ${ltr("$20")} לחיוב שנתי בסקירת התמחור ביום שלישי. ${ltr("$24")} נשאר המחיר החודשי.`,
      },
      credits: {
        delete: "כל תוכנית כוללת קרדיטים של AI ללא הגבלה.",
        insert: `כל תוכנית כוללת ${ltr("2,000")} קרדיטים של ${ltr("AI")} בחודש; ב־${ltr("Team")} ניתן להוסיף ב־${ltr("$10")} לכל ${ltr("1,000")}.`,
        comment: `״ללא הגבלה״ מתנגש עם תקרת השימוש ההוגן שהמחלקה המשפטית הוסיפה לתנאים. ${ltr("2,000")} מכסים ${ltr("94%")} מסביבות ${ltr("Team")} כיום.`,
      },
      date: {
        delete: "יום שני, 24 בנוב׳",
        insert: "יום שלישי, 25 בנוב׳",
        comment:
          "מיגרציית החיוב מקפיאה פריסות ב־24 בנוב׳. יום שלישי הוא היום הפנוי הראשון.",
      },
    },
    buildSections: (seg) => [
      {
        id: "goal",
        label: "§1",
        title: "מטרה",
        paragraphs: [
          [
            `להשיק את עמוד התמחור החדש לפני אירוע פתיחת המכירות של ${ltr("Q4")}, כדי שהנציגים יוכלו לקשר אליו כבר מהיום הראשון.`,
          ],
        ],
      },
      {
        id: "plans",
        label: "§2",
        title: "תוכניות",
        paragraphs: [
          [
            `שלוש תוכניות: ${ltr("Starter")}, ${ltr("Team")} ו־${ltr("Enterprise")}. תוכנית ${ltr("Team")} עולה `,
            seg("price"),
            " למושב בחודש, בחיוב שנתי. ",
            seg("credits"),
          ],
          [
            `${ltr("Enterprise")} מוסיפה ${ltr("SSO")}, יומני ביקורת ואיש קשר ייעודי לתמיכה.`,
          ],
        ],
      },
      {
        id: "launch",
        label: "§3",
        title: "השקה",
        paragraphs: [
          [
            "עלייה לאוויר ב־",
            seg("date"),
            `, כשמייל ההכרזה נשלח באותו בוקר בשעה ${ltr("9:00 PT")}.`,
          ],
        ],
      },
    ],
    labels: {
      editing: (agentName, target) => (
        <>
          <span className="text-brand">{agentName}</span> עורך את{" "}
          <span dir="ltr">{target}</span>
        </>
      ),
      idle: (agentName) => `${agentName} במצב המתנה`,
      suggestionsBadge: (n) => (
        <>
          <RollingNumber value={n} />
          <span className="@max-sm:hidden">{n === 1 ? " הצעה" : " הצעות"}</span>
        </>
      ),
      openSuggestions: (n) => (n === 1 ? "הצעה פתוחה אחת" : `${n} הצעות פתוחות`),
      resolvedCount: (n) => (n === 1 ? "אחת טופלה" : `${n} טופלו`),
      resolved: "טופל",
      suggestionsAsideAria: "הצעות",
      rejectAll: "דחה הכול",
      acceptAll: "אשר הכול",
      allResolved: "כל ההצעות טופלו",
      deletedSr: "נמחק: ",
      insertedSr: "נוסף: ",
      noteAria: (agentName, target) => `${agentName} לגבי ${target}`,
      accept: "אשר",
      reject: "דחה",
    },
  },
  ar: {
    title: "موجز صفحة الأسعار",
    agentName: "الوكيل",
    userName: "أنت",
    userAvatarName: "مايا تشن",
    edits: {
      price: {
        delete: ltr("$24"),
        insert: ltr("$20"),
        comment: `وافق قسم المالية على ${ltr("$20")} للفوترة السنوية في مراجعة الثلاثاء. يظل ${ltr("$24")} هو السعر الشهري.`,
      },
      credits: {
        delete: "تشمل كل خطة رصيد ذكاء اصطناعي غير محدود.",
        insert: `تشمل كل خطة ${ltr("2,000")} رصيد شهريًا؛ ويمكن لخطة ${ltr("Team")} إضافة المزيد مقابل ${ltr("$10")} لكل ${ltr("1,000")}.`,
        comment: `يتعارض وصف «غير محدود» مع حد الاستخدام العادل الذي أضافه القسم القانوني. يغطي ${ltr("2,000")} نسبة ${ltr("94%")} من مساحات ${ltr("Team")} اليوم.`,
      },
      date: {
        delete: "الاثنين، 24 نوفمبر",
        insert: "الثلاثاء، 25 نوفمبر",
        comment: "ترحيل نظام الفوترة يجمّد النشر في 24 نوفمبر. الثلاثاء هو أول يوم متاح.",
      },
    },
    buildSections: (seg) => [
      {
        id: "goal",
        label: "§1",
        title: "الهدف",
        paragraphs: [
          [
            `إطلاق صفحة الأسعار الجديدة قبل انطلاق مبيعات ${ltr("Q4")}، حتى يتمكن فريق المبيعات من إرسال رابطها منذ اليوم الأول.`,
          ],
        ],
      },
      {
        id: "plans",
        label: "§2",
        title: "الخطط",
        paragraphs: [
          [
            `ثلاث خطط: ${ltr("Starter")} و${ltr("Team")} و${ltr("Enterprise")}. تبلغ تكلفة ${ltr("Team")} `,
            seg("price"),
            " لكل مقعد شهريًا عند الفوترة السنوية. ",
            seg("credits"),
          ],
          [
            `تضيف خطة ${ltr("Enterprise")} تسجيل الدخول الموحد ${ltr("SSO")} وسجلات التدقيق ومدير دعم مخصصًا.`,
          ],
        ],
      },
      {
        id: "launch",
        label: "§3",
        title: "الإطلاق",
        paragraphs: [
          [
            "النشر المباشر يوم ",
            seg("date"),
            `، مع إرسال بريد الإعلان في الصباح نفسه الساعة ${ltr("9:00 PT")}.`,
          ],
        ],
      },
    ],
    labels: {
      editing: (agentName, target) => (
        <>
          <span className="text-brand">{agentName}</span> يحرر{" "}
          <span dir="ltr">{target}</span>
        </>
      ),
      idle: (agentName) => `${agentName} في وضع الانتظار`,
      suggestionsBadge: (n) => (
        <>
          <RollingNumber value={n} />
          <span className="@max-sm:hidden">{n === 1 ? " اقتراح" : " اقتراحات"}</span>
        </>
      ),
      openSuggestions: (n) => (n === 1 ? "اقتراح مفتوح واحد" : `${n} اقتراحات مفتوحة`),
      resolvedCount: (n) => (n === 1 ? "تم حل واحد" : `تم حل ${n}`),
      resolved: "تم الحل",
      suggestionsAsideAria: "الاقتراحات",
      rejectAll: "رفض الكل",
      acceptAll: "قبول الكل",
      allResolved: "تمت معالجة جميع الاقتراحات",
      deletedSr: "محذوف: ",
      insertedSr: "مُضاف: ",
      noteAria: (agentName, target) => `${agentName} حول ${target}`,
      accept: "قبول",
      reject: "رفض",
    },
  },
};

type State = {
  edits: Record<Id, Progress>;
  caret: Id | null;
  typing: boolean;
  active: Id | null;
  decisions: Record<string, CoEditDecision>;
};

const blank: Progress = { marked: false, typed: 0, noted: false };
const done: Progress = { marked: true, typed: 999, noted: true };

const SETTLED: State = {
  edits: { price: done, credits: done, date: done },
  caret: "date",
  typing: false,
  active: null,
  decisions: { price: "accepted" },
};

const set = (s: State, id: Id, p: Partial<Progress>): State => ({
  ...s,
  edits: { ...s.edits, [id]: { ...s.edits[id], ...p } },
});

function buildScript(edits: Record<Id, Edit>): MockStep<State>[] {
  const edit = (id: Id, first = false): MockStep<State>[] => {
    const text = edits[id].insert;
    return [
      {
        delay: first ? 0 : 650,
        apply: (s) => ({ ...set(s, id, { marked: true }), caret: id, typing: false }),
      },
      { delay: 520, apply: (s) => ({ ...s, typing: true }) },
      ...Array.from(text, (_, i) => ({
        delay: 24 + ((i * 31) % 4) * 9,
        apply: (s: State) => set(s, id, { typed: i + 1 }),
      })),
      { delay: 260, apply: (s) => ({ ...set(s, id, { noted: true }), typing: false }) },
    ];
  };

  return [
    wait(700),
    ...edit("price", true),
    ...edit("credits"),
    ...edit("date"),
    { delay: 900, apply: (s) => ({ ...s, active: "price" }) },
    {
      delay: 1100,
      apply: (s) => ({
        ...s,
        active: null,
        decisions: { ...s.decisions, price: "accepted" },
      }),
    },
  ];
}

function CoEditDocDemoInner({
  autoplay,
  thumbnail,
  pack,
}: {
  autoplay: boolean;
  thumbnail: boolean;
  pack: LocalePack;
}) {
  const { state, setState } = useMockRun<State>(
    autoplay
      ? {
          edits: { price: blank, credits: blank, date: blank },
          caret: null,
          typing: false,
          active: null,
          decisions: {},
        }
      : SETTLED,
    autoplay ? buildScript(pack.edits) : [],
    { autoplay },
  );

  const seg = (id: Id): CoEditSegment => {
    const e = pack.edits[id];
    const p = state.edits[id];
    if (!p.marked) return e.delete;
    return {
      id,
      delete: e.delete,
      insert: e.insert.slice(0, p.typed) || undefined,
      comment: p.noted ? e.comment : undefined,
    };
  };

  return (
    <CoEditDoc
      title={pack.title}
      agentName={pack.agentName}
      userName={pack.userName}
      userAvatar={{ name: pack.userAvatarName }}
      sections={pack.buildSections(seg)}
      decisions={state.decisions}
      onDecide={(id, d) =>
        setState((s) => ({ ...s, decisions: { ...s.decisions, [id]: d } }))
      }
      agentCaret={state.caret}
      agentTyping={state.typing}
      activeId={state.active}
      comments={!thumbnail}
      labels={pack.labels}
    />
  );
}

export default function CoEditDocDemo({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  return (
    <CoEditDocDemoInner
      key={locale}
      autoplay={autoplay}
      thumbnail={thumbnail}
      pack={copy[locale]}
    />
  );
}
