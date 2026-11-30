"use client";

import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  ApiKeyCard,
  type ApiKey,
  type ApiKeyCardLabels,
  type ApiKeyDraft,
  type ApiKeyLifetime,
  type ApiKeyScope,
} from "./api-key-card";

const ltr = (text: string) => `\u2066${text}\u2069`;

const NAME = "triage-agent · Linear";

/** Requests per hour over the last day, as the agent starts using the key. */
const USAGE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 18, 41, 63];
const USAGE_LATER = [
  12, 9, 4, 2, 1, 1, 3, 8, 21, 46, 58, 62, 49, 55, 71, 64, 52, 38, 44, 61, 77, 58, 41, 63,
];

type LocalePack = {
  scopes: ApiKeyScope[];
  lifetimes: ApiKeyLifetime[];
  expires: string;
  justNow: string;
  twoMinAgo: string;
  reason: React.ReactNode;
  labels?: Partial<ApiKeyCardLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    scopes: [
      { value: "read", label: "read", description: "Issues, projects and comments." },
      {
        value: "write",
        label: "write",
        description: "Create and edit issues, post comments.",
      },
      {
        value: "admin",
        label: "admin",
        description: "Manage members, webhooks and delete projects.",
        elevated: true,
      },
    ],
    lifetimes: [
      { value: "7d", label: "7 days", hint: "Until Nov 20, 2026" },
      { value: "30d", label: "30 days", hint: "Until Dec 13, 2026" },
      { value: "never", label: "Never", hint: "Until revoked" },
    ],
    expires: "Expires Dec 13, 2026",
    justNow: "just now",
    twoMinAgo: "2 min ago",
    reason: (
      <>
        <span className="font-medium">triage-agent</span> wants to file the 6 bugs it
        found in the checkout logs and link them to the incident.
      </>
    ),
  },
  he: {
    scopes: [
      { value: "read", label: "read", description: "משימות, פרויקטים ותגובות." },
      {
        value: "write",
        label: "write",
        description: "יצירה ועריכה של משימות, פרסום תגובות.",
      },
      {
        value: "admin",
        label: "admin",
        description: `ניהול חברים, ${ltr("webhooks")} ומחיקת פרויקטים.`,
        elevated: true,
      },
    ],
    lifetimes: [
      { value: "7d", label: "7 ימים", hint: "עד 20 בנוב׳ 2026" },
      { value: "30d", label: "30 ימים", hint: "עד 13 בדצמ׳ 2026" },
      { value: "never", label: "ללא הגבלה", hint: "עד לביטול" },
    ],
    expires: "בתוקף עד 13 בדצמ׳ 2026",
    justNow: "הרגע",
    twoMinAgo: "לפני 2 דק׳",
    reason: (
      <>
        <span className="font-medium">{ltr("triage-agent")}</span> מבקש לפתוח 6 באגים
        שזיהה בלוגים של התשלום ולקשר אותם לתקלה.
      </>
    ),
    labels: {
      needsAccess: "נדרשת גישה",
      shownOnce: "מוצג פעם אחת",
      revoked: "בוטל",
      active: "פעיל",
      apiKeyTitle: (service) => `מפתח ${ltr("API")} של ${ltr(service)}`,
      requestedBy: (requester) => `התבקש על ידי ${ltr(requester)}`,
      newKey: "מפתח חדש",
      shownOnceHint: "המפתח מוצג פעם אחת בלבד לאחר היצירה.",
      createKey: "צור מפתח",
      storedAsHashHint: "נשמר כגיבוב, לא יוצג שוב.",
      done: "סיום",
      neverExpires: "ללא תאריך תפוגה",
      rotate: "החלף מפתח",
      revokedHint: `קריאות עם המפתח הזה נכשלות כעת עם ${ltr("401")}.`,
      nameField: "שם",
      scopesField: "הרשאות",
      pickOneScope: "בחר לפחות הרשאה אחת.",
      expiresField: "תוקף",
      keyLifetimeAria: "תוקף המפתח",
      copyWarning: "העתק עכשיו. לא ניתן יהיה לראות את המפתח שוב.",
      copyKey: "העתק מפתח",
      copied: "הועתק",
      keyEndingIn: (last4) => `מפתח המסתיים ב-${ltr(last4)}`,
      lastUsed: (when) => `שימוש אחרון: ${when}`,
      usageLabel: "בקשות · 24 שעות",
      holdToRevoke: "החזק לביטול",
      revokeAria: "ביטול מפתח: לחץ והחזק",
    },
  },
  ar: {
    scopes: [
      { value: "read", label: "read", description: "المهام والمشاريع والتعليقات." },
      {
        value: "write",
        label: "write",
        description: "إنشاء المهام وتعديلها ونشر التعليقات.",
      },
      {
        value: "admin",
        label: "admin",
        description: `إدارة الأعضاء و${ltr("webhooks")} وحذف المشاريع.`,
        elevated: true,
      },
    ],
    lifetimes: [
      { value: "7d", label: "7 أيام", hint: "حتى 20 نوفمبر 2026" },
      { value: "30d", label: "30 يوماً", hint: "حتى 13 ديسمبر 2026" },
      { value: "never", label: "بلا انتهاء", hint: "حتى الإلغاء" },
    ],
    expires: "ينتهي في 13 ديسمبر 2026",
    justNow: "الآن",
    twoMinAgo: "منذ دقيقتين",
    reason: (
      <>
        يريد <span className="font-medium">{ltr("triage-agent")}</span> فتح 6 بلاغات أخطاء
        عثر عليها في سجلات الدفع وربطها بالحادث.
      </>
    ),
    labels: {
      needsAccess: "يطلب صلاحية",
      shownOnce: "يُعرض مرة واحدة",
      revoked: "مُلغى",
      active: "نشط",
      apiKeyTitle: (service) => `مفتاح ${ltr("API")} لـ ${ltr(service)}`,
      requestedBy: (requester) => `بطلب من ${ltr(requester)}`,
      newKey: "مفتاح جديد",
      shownOnceHint: "يُعرض المفتاح مرة واحدة فقط بعد إنشائه.",
      createKey: "إنشاء مفتاح",
      storedAsHashHint: "يُحفظ كقيمة مجزأة ولن يُعرض مجدداً.",
      done: "تم",
      neverExpires: "لا تنتهي صلاحيته",
      rotate: "تدوير",
      revokedHint: `الطلبات بهذا المفتاح تفشل الآن برمز ${ltr("401")}.`,
      nameField: "الاسم",
      scopesField: "الصلاحيات",
      pickOneScope: "اختر صلاحية واحدة على الأقل.",
      expiresField: "الصلاحية الزمنية",
      keyLifetimeAria: "مدة صلاحية المفتاح",
      copyWarning: "انسخه الآن. لن تتمكن من رؤية هذا المفتاح مجدداً.",
      copyKey: "نسخ المفتاح",
      copied: "تم النسخ",
      keyEndingIn: (last4) => `مفتاح ينتهي بـ ${ltr(last4)}`,
      lastUsed: (when) => `آخر استخدام: ${when}`,
      usageLabel: "طلب · 24 ساعة",
      holdToRevoke: "اضغط مطولاً للإلغاء",
      revokeAria: "إلغاء المفتاح: اضغط مع الاستمرار",
    },
  },
};

type State = {
  draft: ApiKeyDraft;
  creating: boolean;
  key: ApiKey | null;
  copied: boolean;
  rotating: boolean;
};

type DemoProps = {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
};

export default function ApiKeyCardDemo(props: DemoProps) {
  return <ApiKeyCardDemoInner key={props.locale ?? "en"} {...props} />;
}

function ApiKeyCardDemoInner({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: DemoProps) {
  const t = copy[locale];

  const firstKey: ApiKey = {
    id: "key_1",
    name: NAME,
    prefix: "sk-lin-",
    secret: "sk-lin-7Rq2VkXm9TfWc4HbNp8sLz3YdJe6GuQa91f",
    last4: "a91f",
    scopes: ["read", "write"],
    expires: t.expires,
    lastUsed: t.justNow,
  };

  const rotatedKey: ApiKey = {
    ...firstKey,
    id: "key_2",
    secret: "sk-lin-Mz4pXc8QwT2nRb6YkHs9VdLf3JgEu7Ta0c2e",
    last4: "0c2e",
    lastUsed: undefined,
    usage: undefined,
  };

  const start: State = {
    draft: { name: NAME, scopes: [], lifetime: "7d" },
    creating: false,
    key: null,
    copied: false,
    rotating: false,
  };

  const settled: State = {
    ...start,
    draft: { name: NAME, scopes: ["read", "write"], lifetime: "30d" },
    key: { ...firstKey, secret: undefined, usage: USAGE_LATER, lastUsed: t.twoMinAgo },
  };

  // Scopes are picked and a lifetime chosen, the key is created and revealed,
  // copied and masked; the agent starts calling with it, then it is rotated.
  const set = (patch: Partial<State>) => (s: State) => ({ ...s, ...patch });
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(900),
        { delay: 0, apply: (s) => ({ ...s, draft: { ...s.draft, scopes: ["read"] } }) },
        {
          delay: 450,
          apply: (s) => ({ ...s, draft: { ...s.draft, scopes: ["read", "write"] } }),
        },
        { delay: 650, apply: (s) => ({ ...s, draft: { ...s.draft, lifetime: "30d" } }) },
        { delay: 900, apply: set({ creating: true }) },
        { delay: 800, apply: set({ creating: false, key: firstKey }) },
        { delay: 1700, apply: set({ copied: true }) },
        // Masked after the copy; the agent's first calls land.
        {
          delay: 2200,
          apply: (s) => ({
            ...s,
            key: { ...s.key!, usage: USAGE, lastUsed: t.justNow },
          }),
        },
        {
          delay: 1400,
          apply: (s) => ({
            ...s,
            key: { ...s.key!, usage: USAGE_LATER, lastUsed: t.twoMinAgo },
          }),
        },
        { delay: 2000, apply: set({ rotating: true }) },
        { delay: 800, apply: set({ rotating: false, copied: false, key: rotatedKey }) },
      ]
    : [];
  const { state } = useMockRun<State>(autoplay ? start : settled, steps, { autoplay });

  // Once someone edits the form, the script stops steering it.
  const [draft, setDraft] = useState<ApiKeyDraft | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const key = thumbnail ? settled.key : state.key;

  return (
    <ApiKeyCard
      service="Linear"
      requester="triage-agent"
      reason={t.reason}
      scopes={t.scopes}
      lifetimes={t.lifetimes}
      draft={draft ?? state.draft}
      onDraftChange={setDraft}
      apiKey={key}
      creating={state.creating}
      rotating={state.rotating}
      copied={state.copied || (!!key && copiedId === key.id)}
      onCopy={() => setCopiedId(key?.id ?? null)}
      onCreate={() => {}}
      onRotate={() => {}}
      onRevoke={() => {}}
      labels={t.labels}
    />
  );
}
