"use client";

import type { DemoLocale } from "@/components/docs/demo";
import {
  RunReceipt,
  type ReceiptLine,
  type RunReceiptLabels,
} from "@/components/ui/run-receipt";
import BackgroundAgentsDemo from "@/registry/background-agents/demo";
import CheckpointTimelineDemo from "@/registry/checkpoint-timeline/demo";
import CodingAgentDemo from "@/registry/coding-agent/demo";
import ContextWindowMeterDemo from "@/registry/context-window-meter/demo";
import PlanEditorDemo from "@/registry/plan-editor/demo";
import ToolApprovalQueueDemo from "@/registry/tool-approval-queue/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import { KilnLanding, type KilnFeature, type KilnLandingLabels } from "./kiln-landing";

/** Keeps a Latin name in reading order inside RTL text. */
const ltr = (text: string) => `\u2066${text}\u2069`;

/** What one Kiln run paid for, printed line by line as it finishes. */
const LINES: ReceiptLine[] = [
  { id: "plan", label: "opus-5.5 · plan", detail: "19.2k in · 1.1k out", cost: 0.11 },
  { id: "grep", label: "repo.search", qty: 23, cost: 0.012 },
  { id: "edit", label: "sonnet-5.5 · edit", qty: 7, detail: "7 files", cost: 0.38 },
  { id: "sandbox", label: "sandbox · microvm", detail: "3m 48s", cost: 0.19 },
  { id: "tests", label: "pnpm test --changed", qty: 3, detail: "64 passed", cost: 0.06 },
  { id: "review", label: "opus-5.5 · self-review", detail: "8.4k in", cost: 0.088 },
];

const receiptCopy: Record<
  DemoLocale,
  { task: string; labels?: Partial<RunReceiptLabels> }
> = {
  en: { task: "ENG-4182 · Stripe webhooks to v2" },
  he: {
    task: `${ltr("ENG-4182")} · שדרוג ${ltr("Stripe webhooks")} ל־${ltr("v2")}`,
    labels: {
      headerEyebrow: "קבלת הרצה",
      item: "פריט",
      amount: "סכום",
      printing: "מדפיס…",
      subtotal: "סכום ביניים",
      tokensIn: "טוקנים נכנסים",
      tokensOut: "טוקנים יוצאים",
      cacheDiscount: "הנחת מטמון",
      duration: "משך",
      total: "סה״כ",
      running: "פועל",
      passed: "עבר",
      copied: "הועתק",
      copyRunId: "העתק מזהה הרצה",
      share: "שיתוף",
    },
  },
  ar: {
    task: `${ltr("ENG-4182")} · ترقية ${ltr("Stripe webhooks")} إلى ${ltr("v2")}`,
    labels: {
      headerEyebrow: "إيصال التشغيل",
      item: "العنصر",
      amount: "المبلغ",
      printing: "جارٍ الطباعة…",
      subtotal: "المجموع الفرعي",
      tokensIn: "الرموز الداخلة",
      tokensOut: "الرموز الخارجة",
      cacheDiscount: "خصم التخزين المؤقت",
      duration: "المدة",
      total: "الإجمالي",
      running: "قيد التشغيل",
      passed: "ناجح",
      copied: "تم النسخ",
      copyRunId: "نسخ معرّف التشغيل",
      share: "مشاركة",
    },
  },
};

function KilnReceipt({ locale }: { locale: DemoLocale }) {
  const { state } = useMockRun<{ count: number; done: boolean }>(
    { count: 0, done: false },
    [
      wait(400),
      ...LINES.map((_, i) => ({
        delay: i === 0 ? 0 : 420,
        apply: (s: { count: number; done: boolean }) => ({ ...s, count: i + 1 }),
      })),
      { delay: 600, apply: (s) => ({ ...s, done: true }) },
    ] satisfies MockStep<{ count: number; done: boolean }>[],
  );
  const rc = receiptCopy[locale];
  return (
    <RunReceipt
      runId="run_7f3a21c9"
      agent="kiln"
      task={rc.task}
      date="Nov 14, 2026 · 09:41 UTC"
      lines={LINES.slice(0, state.count)}
      tokensIn={96_400}
      tokensOut={7_920}
      cachedTokens={41_000}
      cachedDiscount={0.31}
      durationMs={252_000}
      status={state.done ? "complete" : "running"}
      stamp="PR #2291"
      labels={rc.labels}
      intro
    />
  );
}

type FeatureText = { tag: string; title: string; caption: string };

const featureCopy: Record<DemoLocale, Record<string, FeatureText>> = {
  en: {
    plan: {
      tag: "plan",
      title: "Edit the plan before a single file changes",
      caption:
        "Kiln proposes numbered steps with time and token estimates. Drag to reorder, switch steps off, mark anything risky Ask first — then press run.",
    },
    context: {
      tag: "context",
      title: "Knows what it's holding",
      caption:
        "See exactly which files, tools and instructions fill the window, and compact before it drifts.",
    },
    approvals: {
      tag: "approvals",
      title: "Risky commands wait for a human",
      caption:
        "Publishes, migrations and anything outside the sandbox queue up for review. Approve in bulk, deny with a reason.",
    },
    rewind: {
      tag: "checkpoints",
      title: "Rewind to any step",
      caption:
        "Every edit is a checkpoint with its diff stat. Roll back three steps and Kiln picks up from there.",
    },
    receipt: {
      tag: "receipts",
      title: "A receipt on every PR",
      caption: "Model calls, sandbox time and tests, itemised to the cent.",
    },
    parallel: {
      tag: "parallel",
      title: "Six runs at once, none in your way",
      caption:
        "Fire off chores in the background — dependency bumps, license audits, generated assets — and keep working. Kiln pings you when one needs a decision.",
    },
  },
  he: {
    plan: {
      tag: "תוכנית",
      title: "ערוך את התוכנית לפני שקובץ אחד משתנה",
      caption: `${ltr("Kiln")} מציע שלבים ממוספרים עם הערכת זמן וטוקנים. גרור לסידור מחדש, כבה שלבים, סמן פעולות רגישות כ״בקש אישור״ — ואז לחץ הפעל.`,
    },
    context: {
      tag: "הקשר",
      title: "יודע בדיוק מה הוא מחזיק",
      caption: "ראה אילו קבצים, כלים והנחיות ממלאים את חלון ההקשר, ודחוס לפני שהוא נסחף.",
    },
    approvals: {
      tag: "אישורים",
      title: "פקודות רגישות ממתינות לאדם",
      caption:
        "פרסומים, מיגרציות וכל פעולה מחוץ לסנדבוקס ממתינים לסקירה. אשר במרוכז או דחה עם נימוק.",
    },
    rewind: {
      tag: "נקודות שמירה",
      title: "חזור לכל שלב",
      caption: `כל עריכה היא נקודת שמירה עם סיכום השינויים. חזור שלושה צעדים אחורה ו־${ltr("Kiln")} ימשיך משם.`,
    },
    receipt: {
      tag: "קבלות",
      title: `קבלה על כל ${ltr("PR")}`,
      caption: "קריאות מודל, זמן סנדבוקס ובדיקות, מפורטות עד הסנט.",
    },
    parallel: {
      tag: "מקביליות",
      title: "שש הרצות במקביל, בלי להפריע",
      caption: `שלח משימות רקע — עדכוני תלויות, ביקורות רישיון, יצירת נכסים — והמשך לעבוד. ${ltr("Kiln")} מתריע רק כשנדרשת החלטה.`,
    },
  },
  ar: {
    plan: {
      tag: "الخطة",
      title: "عدّل الخطة قبل أن يتغير ملف واحد",
      caption: `يقترح ${ltr("Kiln")} خطوات مرقمة مع تقدير للوقت والرموز. اسحب لإعادة الترتيب، أو عطّل خطوات، أو حدّد الخطوات الحساسة لطلب الإذن أولاً — ثم اضغط تشغيل.`,
    },
    context: {
      tag: "السياق",
      title: "يعرف تماماً ما يحمله",
      caption:
        "شاهد بدقة الملفات والأدوات والتعليمات التي تملأ نافذة السياق، واضغطها قبل أن تتشتت.",
    },
    approvals: {
      tag: "الموافقات",
      title: "الأوامر الحساسة تنتظر الإنسان",
      caption:
        "عمليات النشر والترحيل وأي إجراء خارج البيئة المعزولة تصطف للمراجعة. وافق دفعة واحدة أو ارفض مع ذكر السبب.",
    },
    rewind: {
      tag: "نقاط الحفظ",
      title: "تراجع إلى أي خطوة",
      caption: `كل تعديل يشكّل نقطة حفظ مع ملخص الفروقات. تراجع ثلاث خطوات وسيواصل ${ltr("Kiln")} من هناك.`,
    },
    receipt: {
      tag: "الإيصالات",
      title: `إيصال على كل ${ltr("PR")}`,
      caption: "استدعاءات النماذج ووقت البيئة المعزولة والاختبارات، مفصّلة حتى السنت.",
    },
    parallel: {
      tag: "التوازي",
      title: "ست عمليات تشغيل معاً دون إزعاج",
      caption: `أطلق المهام الروتينية في الخلفية — تحديث الحزم، تدقيق التراخيص، توليد الأصول — وواصل عملك. ينبّهك ${ltr("Kiln")} فقط عند الحاجة لقرار.`,
    },
  },
};

const landingLabels: Record<DemoLocale, Partial<KilnLandingLabels> | undefined> = {
  en: undefined,
  he: {
    homeAria: `דף הבית של ${ltr("Kiln")}`,
    navAria: "ניווט ראשי",
    navProduct: "מוצר",
    navHow: "איך זה עובד",
    navPricing: "תמחור",
    navFaq: "שאלות נפוצות",
    navDocs: "תיעוד",
    signIn: "התחברות",
    startFree: "התחל בחינם",
    openMenu: "פתח תפריט",
    closeMenu: "סגור תפריט",
    badgeText: "שלבי אישור מראש ותקציבי עלות",
    headlineTop: "טיקטים נכנסים.",
    headlineAccent: `${ltr("PR")} ירוקים`,
    headlineEnd: "יוצאים.",
    heroBody: `${ltr("Kiln")} הוא סוכן קוד שמתכנן את השינוי, עורך את הריפו בסנדבוקס, מריץ את בדיקות המערכת ופותח ${ltr("PR")} רק כשה־${ltr("CI")} עובר. אתם סוקרים דיפים, לא טיוטות.`,
    readDocs: "קרא את התיעוד",
    heroNote: "300 דקות סוכן בחינם · ללא כרטיס אשראי",
    specTag: "שורש הריפו",
    live: "חי",
    copied: "הועתק",
    copyInstall: "העתק פקודת התקנה",
    logoStrip: "ממזג בקשות משיכה עבור יותר מ־2,400 צוותי הנדסה",
    productLabel: "מוצר",
    productTitle: "כל שלב הוא דיף שניתן לקרוא.",
    productTitleMuted: "שום דבר לא עולה לאוויר על תחושת בטן.",
    productLede: `${ltr("Kiln")} עובד בשקיפות מלאה: התוכנית לפני שמתחילים, כל קריאת כלי בזמן אמת, וקבלה בסיום. עצור, חזור אחורה או קח שליטה בכל רגע.`,
    howLabel: "איך זה עובד",
    howTitle: "מטיקט למיזוג בשלושה שלבים.",
    howLede: `אותו מחזור עבודה של מהנדס קפדן, בלי מעברי הקשר. אתם נשארים בסקירה; ${ltr("Kiln")} עושה את ההקלדה.`,
    stepPrefix: "שלב",
    steps: [
      {
        title: "תכנון",
        body: `כוון את ${ltr("Kiln")} לטיקט. הוא קורא את הקוד הרלוונטי ומציע שלבים ממוספרים עם הערכת טוקנים וזמן לכל שלב. סדר מחדש, הסר או סמן שלבים לאישור מראש.`,
      },
      {
        title: "עריכה ובדיקה",
        body: `העריכות מתבצעות ב־${ltr("microVM")} מבודד עם כלי הבנייה שלך. ${ltr("Kiln")} מריץ את הבדיקות המושפעות אחרי כל שינוי ומתקן שגיאות לפני שממשיך.`,
      },
      {
        title: "בקשת משיכה",
        body: `כשהבדיקות ירוקות, ${ltr("Kiln")} דוחף ענף ופותח ${ltr("PR")} עם התוכנית, סיכום הדיף וקבלת עלות. הערות סקירה חוזרות ישירות לסוכן.`,
      },
    ],
    statsAria: `${ltr("Kiln")} במספרים`,
    stats: [
      { label: "בקשות משיכה שמוזגו", note: "מאז ההשקה, מרץ 2026" },
      { label: `עוברות ${ltr("CI")} בדחיפה ראשונה`, note: "30 הימים האחרונים" },
      { label: `חציון מטיקט אל ${ltr("PR")}`, note: `${ltr("p50")}, כל התוכניות` },
      { label: "פחות סבבי סקירה", note: `לעומת ${ltr("PR")} אנושיים בלבד` },
    ],
    pricingLabel: "תמחור",
    pricingTitle: "שלם על דקות שהסוכן עובד, לא על מושבים שממתינים.",
    pricingLede: `דקות סוכן מודדות זמן ריצה בסנדבוקס בזמן ש־${ltr("Kiln")} פועל. תכנון, המתנה לאישור וסקירה הם בחינם.`,
    billingAria: "מחזור חיוב",
    monthly: "חודשי",
    yearly: "שנתי",
    mostTeams: "הכי פופולרי",
    plans: [
      {
        name: "solo",
        blurb: `לפרויקטי צד והתנסות ב־${ltr("Kiln")} על ריפו אמיתי.`,
        unit: "לצמיתות",
        cta: "התחל בחינם",
        features: [
          "300 דקות סוכן / חודש",
          "ריפו פרטי אחד",
          "הרצה אחת במקביל",
          "מאגר סנדבוקס משותף",
        ],
      },
      {
        name: "team",
        blurb: `לצוותים שממזגים ${ltr("PR")} של ${ltr("Kiln")} מדי יום.`,
        unit: "למושב / חודש",
        cta: "התחל 14 ימי ניסיון",
        features: [
          "4,000 דקות סוכן משותפות / מושב",
          "ריפואים וענפים ללא הגבלה",
          "6 הרצות במקביל",
          "חוקי אישור מראש ובקרה",
          `קבלות עלות לכל ${ltr("PR")}`,
        ],
      },
      {
        name: "scale",
        blurb: `לארגונים עם דרישות ציות, ${ltr("VPC")} וביקורת.`,
        unit: "למושב / חודש",
        cta: "דברו איתנו",
        features: [
          "דקות סוכן ללא הגבלה, שימוש הוגן",
          "סנדבוקסים בענן הפרטי שלך",
          `${ltr("SSO")}, ${ltr("SCIM")} וייצוא יומן ביקורת`,
          "אפס שמירת נתונים",
          `${ltr("SLA")} זמינות של 99.9%`,
        ],
      },
    ],
    testimonialsAria: "מה צוותים אומרים",
    quotes: [
      {
        quote: `כיוונו את ${ltr("Kiln")} ל־212 טיקטים ישנים של לינט והסרת קוד מיושן ביום שישי. עד יום שני 187 מוזגו, כל אחד עם תוכנית והרצה ירוקה. הסקירה לקחה למהנדס אחד חצי יום.`,
        name: "פרייה רמאן",
        role: `מהנדסת בכירה, ${ltr("Ferrous")}`,
        metricLabel: "טיקטים שמוזגו בסוף שבוע אחד",
      },
      {
        quote:
          "שלבי האישור מראש הם הפיצ׳ר המנצח. הוא מבצע מיגרציית סכמה, ואז עוצר ומחכה לפני שהוא נוגע במילוי נתונים.",
        name: "תומאס איליץ׳",
        role: `ראש צוות פלטפורמה, ${ltr("Orbit Freight")}`,
      },
      {
        quote: `קבלות עלות על כל ${ltr("PR")} סיימו את ישיבות ״כמה זה עולה לנו״. החציון הוא $0.61 ל־${ltr("PR")}.`,
        name: "חנה אוקפור",
        role: `סמנכ״לית הנדסה, ${ltr("Quillstack")}`,
      },
    ],
    faqLabel: "שאלות נפוצות",
    faqTitle: "שאלות שמהנדסים שואלים קודם.",
    faqLede: `בעיצומה של סקירת אבטחה? מפרט הסנדבוקס והטיפול בנתונים נמצא בתיעוד, ודוח ${ltr("SOC 2 Type II")} זמין לפי בקשה.`,
    faqItems: [
      {
        q: `האם ${ltr("Kiln")} מתאמן על הקוד שלנו?`,
        a: `לא. תוכן הריפו משמש אך ורק להשלמת ההרצה שקראה אותו. בתוכנית ${ltr("Scale")}, מדיניות אפס שמירת נתונים מוחקת פרומפטים ודיסקי סנדבוקס בסיום ההרצה.`,
      },
      {
        q: "איפה הקוד רץ בפועל?",
        a: `כל הרצה מקבלת ${ltr("microVM")} נקי עם ה־${ltr("devcontainer")} או כלי הבנייה שלך, ללא גישה יוצאת לרשת כברירת מחדל, ועם סודות המוגבלים לאותה הרצה. ב־${ltr("Scale")} ניתן להריץ בענן הפרטי שלך.`,
      },
      {
        q: `האם הוא יכול לדחוף ל־${ltr("main")}?`,
        a: `לא, אלא אם אישרת זאת. כברירת מחדל ${ltr("Kiln")} דוחף רק לענפי ${ltr("kiln/*")} ופותח ${ltr("PR")}. הגנות ענף, סקירות חובה ו־${ltr("CODEOWNERS")} חלים עליו בדיוק כמו על מפתחים.`,
      },
      {
        q: "איך מחושבות דקות סוכן?",
        a: "זמן שעון בזמן שהסנדבוקס מריץ עריכות, בנייה ובדיקות. תכנון, המתנה לאישור וזמן סרק בין הערות סקירה לא נספרים.",
      },
      {
        q: "אילו שפות ומסגרות נתמכות?",
        a: `כל מה שנבנה בקונטיינר ${ltr("Linux")}. ${ltr("Kiln")} מותאם למונוריפוז של ${ltr("TypeScript")}, ${ltr("Python")}, ${ltr("Go")}, ${ltr("Rust")}, ${ltr("Java")} ו־${ltr("Ruby")}, וקורא את ${ltr("AGENTS.md")} והגדרות ה־${ltr("CI")} שלך.`,
      },
      {
        q: "באילו מודלים הוא משתמש?",
        a: `${ltr("Kiln")} מנתב בין מודלים גדולים ומהירים לפי שלב: מודל גדול לתכנון וסקירה, ומודלים מהירים לחיפוש ועריכה. ב־${ltr("Scale")} ניתן לקבע מודלים או להביא מפתחות משלך.`,
      },
    ],
    finalTitle: `תן ל־${ltr("Kiln")} את הבקלוג. שמור לעצמך את העבודה המעניינת.`,
    finalSubtitle: "300 דקות סוכן בחינם בכל חודש. ללא כרטיס, ללא שיחת מכירה.",
    footerBlurb:
      "סוכן הקוד שמתכנן, עורך, בודק ופותח בקשת משיכה. בנוי לסקירת קוד, לא לניחושים.",
    allSystemsNormal: "כל המערכות תקינות",
    footerColumns: [
      {
        title: "מוצר",
        links: ["סוכן", "סנדבוקסים", "אישורים", "קבלות", "יומן שינויים"],
      },
      {
        title: "מפתחים",
        links: ["תיעוד", `מדריך ${ltr("CLI")}`, "kiln.toml", "API", "סטטוס"],
      },
      { title: "חברה", links: ["אודות", "אבטחה", "קריירה", "צור קשר"] },
    ],
    copyright: `© 2026 ${ltr("Kiln Systems, Inc.")} · מוצר להדגמה`,
    privacy: "פרטיות",
    terms: "תנאים",
    dpa: "DPA",
  },
  ar: {
    homeAria: `الصفحة الرئيسية لـ ${ltr("Kiln")}`,
    navAria: "التنقل الرئيسي",
    navProduct: "المنتج",
    navHow: "كيف يعمل",
    navPricing: "الأسعار",
    navFaq: "الأسئلة الشائعة",
    navDocs: "التوثيق",
    signIn: "تسجيل الدخول",
    startFree: "ابدأ مجاناً",
    openMenu: "فتح القائمة",
    closeMenu: "إغلاق القائمة",
    badgeText: "خطوات تتطلب إذناً وميزانيات للتكلفة",
    headlineTop: "التذاكر تدخل.",
    headlineAccent: `${ltr("PR")} خضراء`,
    headlineEnd: "تخرج.",
    heroBody: `${ltr("Kiln")} وكيل برمجة يخطط للتغيير، ويعدّل مستودعك داخل بيئة معزولة، ويشغّل اختباراتك، ولا يفتح ${ltr("PR")} إلا عند نجاح ${ltr("CI")}. أنت تراجع الفروقات لا المسودات.`,
    readDocs: "اقرأ التوثيق",
    heroNote: "300 دقيقة وكيل مجانية · دون بطاقة",
    specTag: "جذر المستودع",
    live: "مباشر",
    copied: "تم النسخ",
    copyInstall: "نسخ أمر التثبيت",
    logoStrip: "يدمج طلبات السحب لأكثر من 2,400 فريق هندسي",
    productLabel: "المنتج",
    productTitle: "كل خطوة فرق برمجي يمكنك قراءته.",
    productTitleMuted: "لا شيء يُشحن بالتخمين.",
    productLede: `يعمل ${ltr("Kiln")} بشفافية كاملة: الخطة قبل البدء، وكل استدعاء أداة أثناء التنفيذ، وإيصال عند الانتهاء. أوقفه أو تراجع أو تولَّ الزمام في أي لحظة.`,
    howLabel: "كيف يعمل",
    howTitle: "من التذكرة إلى الدمج في ثلاث مراحل.",
    howLede: `نفس الدورة التي يتبعها المهندس الدقيق دون تبديل السياق. أنت تبقى في المراجعة؛ و${ltr("Kiln")} يتولى الكتابة.`,
    stepPrefix: "خطوة",
    steps: [
      {
        title: "التخطيط",
        body: `وجّه ${ltr("Kiln")} إلى تذكرة. يقرأ الشيفرة المهمة ثم يقترح خطوات مرقمة مع تقدير للرموز والوقت لكل خطوة. أعد الترتيب أو احذف أو حدّد خطوات لطلب الإذن.`,
      },
      {
        title: "التعديل والاختبار",
        body: `تُطبَّق التعديلات داخل ${ltr("microVM")} معزول بأدواتك نفسها. يشغّل ${ltr("Kiln")} الاختبارات المتأثرة بعد كل تغيير ويصلح ما تعطل قبل المتابعة.`,
      },
      {
        title: "طلب السحب",
        body: `عند نجاح الاختبارات، يدفع ${ltr("Kiln")} فرعاً ويفتح ${ltr("PR")} يضم الخطة وملخص الفروقات وإيصال التكلفة. تعود ملاحظات المراجعة مباشرة إلى الوكيل.`,
      },
    ],
    statsAria: `${ltr("Kiln")} بالأرقام`,
    stats: [
      { label: "طلب سحب مدمج", note: "منذ الإطلاق، مارس 2026" },
      { label: `تنجح في ${ltr("CI")} من أول دفع`, note: "آخر 30 يوماً" },
      { label: `الوسيط من تذكرة إلى ${ltr("PR")}`, note: `${ltr("p50")}، جميع الخطط` },
      { label: "جولات مراجعة أقل", note: `مقارنة بـ ${ltr("PR")} البشرية فقط` },
    ],
    pricingLabel: "الأسعار",
    pricingTitle: "ادفع مقابل دقائق عمل الوكيل، لا مقابل مقاعد خامدة.",
    pricingLede: `تُحتسب دقائق الوكيل بوقت تشغيل البيئة المعزولة أثناء عمل ${ltr("Kiln")}. التخطيط وانتظار موافقتك والمراجعة مجانية.`,
    billingAria: "فترة الفوترة",
    monthly: "شهري",
    yearly: "سنوي",
    mostTeams: "الأكثر شيوعاً",
    plans: [
      {
        name: "solo",
        blurb: `للمشاريع الجانبية وتجربة ${ltr("Kiln")} على مستودع حقيقي.`,
        unit: "للأبد",
        cta: "ابدأ مجاناً",
        features: [
          "300 دقيقة وكيل / شهرياً",
          "مستودع خاص واحد",
          "تشغيل واحد في كل مرة",
          "مجمع بيئات معزولة مشترك",
        ],
      },
      {
        name: "team",
        blurb: `للفرق التي تشحن طلبات ${ltr("Kiln")} يومياً.`,
        unit: "لكل مقعد / شهرياً",
        cta: "ابدأ تجربة 14 يوماً",
        features: [
          "4,000 دقيقة وكيل مجمعة / مقعد",
          "مستودعات وفروع غير محدودة",
          "6 عمليات تشغيل متوازية",
          "قواعد طلب الإذن والموافقات",
          `إيصالات تكلفة لكل ${ltr("PR")}`,
        ],
      },
      {
        name: "scale",
        blurb: `للمؤسسات ذات متطلبات الامتثال و${ltr("VPC")} والتدقيق.`,
        unit: "لكل مقعد / شهرياً",
        cta: "تواصل معنا",
        features: [
          "دقائق وكيل غير محدودة، استخدام عادل",
          "بيئات معزولة في سحابتك الخاصة",
          `${ltr("SSO")} و${ltr("SCIM")} وتصدير سجل التدقيق`,
          "عدم الاحتفاظ بالبيانات مطلقاً",
          `اتفاقية توفر ${ltr("SLA")} بنسبة 99.9%`,
        ],
      },
    ],
    testimonialsAria: "ما تقوله الفرق",
    quotes: [
      {
        quote: `وجّهنا ${ltr("Kiln")} إلى 212 تذكرة قديمة للتنسيق وإزالة الشيفرات المهجورة يوم الجمعة. بحلول الاثنين دُمجت 187 تذكرة، كل واحدة بخطة واختبارات ناجحة. استغرقت المراجعة نصف يوم لمهندس واحد.`,
        name: "بريا رامان",
        role: `مهندسة رئيسية، ${ltr("Ferrous")}`,
        metricLabel: "تذكرة دُمجت خلال عطلة نهاية أسبوع",
      },
      {
        quote:
          "خطوات طلب الإذن أولاً هي الميزة الأهم. يقوم بترحيل المخطط ثم يتوقف وينتظر قبل لمس تعبئة البيانات.",
        name: "توماس إيليتش",
        role: `قائد المنصة، ${ltr("Orbit Freight")}`,
      },
      {
        quote: `إيصالات التكلفة على كل ${ltr("PR")} أنهت اجتماعات «كم يكلفنا هذا». الوسيط هو $0.61 لكل ${ltr("PR")}.`,
        name: "هانا أوكافور",
        role: `نائبة رئيس الهندسة، ${ltr("Quillstack")}`,
      },
    ],
    faqLabel: "الأسئلة الشائعة",
    faqTitle: "الأسئلة التي يطرحها المهندسون أولاً.",
    faqLede: `في منتصف مراجعة أمنية؟ المواصفات الكاملة للبيئة المعزولة ومعالجة البيانات متوفرة في التوثيق، وتقرير ${ltr("SOC 2 Type II")} متاح عند الطلب.`,
    faqItems: [
      {
        q: `هل يتدرب ${ltr("Kiln")} على شيفرتنا؟`,
        a: `لا. تُستخدم محتويات المستودع فقط لإتمام عملية التشغيل التي قرأتها. في خطة ${ltr("Scale")}، يحذف خيار عدم الاحتفاظ بالبيانات الأوامر وأقراص البيئة فور انتهاء التشغيل.`,
      },
      {
        q: "أين تعمل الشيفرة فعلياً؟",
        a: `تحصل كل عملية تشغيل على ${ltr("microVM")} جديد ببيئة ${ltr("devcontainer")} أو أدواتك المكتشفة، دون اتصال خارجي افتراضياً وبأسرار محصورة في تلك العملية. تدعم خطة ${ltr("Scale")} التشغيل في سحابتك الخاصة.`,
      },
      {
        q: `هل يمكنه الدفع إلى ${ltr("main")}؟`,
        a: `ليس إلا إذا سمحت بذلك. افتراضياً يدفع ${ltr("Kiln")} فقط إلى فروع ${ltr("kiln/*")} ويفتح ${ltr("PR")}. تنطبق حماية الفروع والمراجعات الإلزامية و${ltr("CODEOWNERS")} عليه كما على البشر.`,
      },
      {
        q: "كيف تُحتسب دقائق الوكيل؟",
        a: "الوقت الفعلي أثناء تنفيذ البيئة المعزولة للتعديلات والبناء والاختبارات. لا يُحتسب التخطيط أو انتظار الموافقة أو وقت الخمول بين التعليقات.",
      },
      {
        q: "ما اللغات والأطر المدعومة؟",
        a: `أي مشروع يُبنى داخل حاوية ${ltr("Linux")}. تم ضبط ${ltr("Kiln")} لمستودعات ${ltr("TypeScript")} و${ltr("Python")} و${ltr("Go")} و${ltr("Rust")} و${ltr("Java")} و${ltr("Ruby")}، ويقرأ ${ltr("AGENTS.md")} وإعدادات ${ltr("CI")} لديك.`,
      },
      {
        q: "ما النماذج التي يستخدمها؟",
        a: `يوزّع ${ltr("Kiln")} المهام بين النماذج الكبرى والسريعة حسب الخطوة: نموذج كبير للتخطيط والمراجعة، ونماذج أسرع للبحث والتعديل. يمكن لخطة ${ltr("Scale")} تثبيت نماذج معينة أو استخدام مفاتيحك الخاصة.`,
      },
    ],
    finalTitle: `سلّم ${ltr("Kiln")} قائمة المهام المتراكمة. واحتفظ بالعمل الممتع.`,
    finalSubtitle: "300 دقيقة وكيل مجانية شهرياً. دون بطاقة أو مكالمة مبيعات.",
    footerBlurb:
      "وكيل البرمجة الذي يخطط ويعدّل ويختبر ويفتح طلب السحب. صُمّم للمراجعة لا للتخمين.",
    allSystemsNormal: "جميع الأنظمة تعمل بشكل طبيعي",
    footerColumns: [
      {
        title: "المنتج",
        links: ["الوكيل", "البيئات المعزولة", "الموافقات", "الإيصالات", "سجل التغييرات"],
      },
      {
        title: "المطورون",
        links: ["التوثيق", `مرجع ${ltr("CLI")}`, "kiln.toml", "API", "الحالة"],
      },
      { title: "الشركة", links: ["عن الشركة", "الأمان", "الوظائف", "اتصل بنا"] },
    ],
    copyright: `© 2026 ${ltr("Kiln Systems, Inc.")} · منتج تجريبي`,
    privacy: "الخصوصية",
    terms: "الشروط",
    dpa: "DPA",
  },
};

export default function KilnLandingDemo({
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  thumbnail?: boolean;
  locale?: DemoLocale;
}) {
  const fc = featureCopy[locale];
  const features: KilnFeature[] = [
    {
      id: "plan",
      ...fc.plan,
      preview: <PlanEditorDemo locale={locale} />,
      span: 4,
    },
    {
      id: "context",
      ...fc.context,
      preview: <ContextWindowMeterDemo locale={locale} />,
      span: 2,
    },
    {
      id: "approvals",
      ...fc.approvals,
      preview: <ToolApprovalQueueDemo locale={locale} />,
      span: 3,
    },
    {
      id: "rewind",
      ...fc.rewind,
      preview: <CheckpointTimelineDemo locale={locale} />,
      span: 3,
    },
    {
      id: "receipt",
      ...fc.receipt,
      preview: <KilnReceipt locale={locale} />,
      span: 2,
    },
    {
      id: "parallel",
      ...fc.parallel,
      preview: <BackgroundAgentsDemo locale={locale} />,
      span: 4,
    },
  ];

  return (
    <KilnLanding
      product={<CodingAgentDemo locale={locale} />}
      features={features}
      labels={landingLabels[locale]}
    />
  );
}
