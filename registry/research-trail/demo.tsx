"use client";

import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  ResearchTrail,
  type ResearchPage,
  type ResearchQuery,
  type ResearchTrailLabels,
} from "./research-trail";

const ltr = (text: string) => `\u2066${text}\u2069`;

type Final = Omit<ResearchPage, "status"> & { status: "used" | "skipped" };
type Plan = { id: string; query: string; pages: Final[] };

const used = (id: string, domain: string, title: string, facts: number): Final => ({
  id,
  domain,
  title,
  status: "used",
  facts,
});
const skipped = (id: string, domain: string, title: string, reason: string): Final => ({
  id,
  domain,
  title,
  status: "skipped",
  reason,
});

/** "Is a cold-climate heat pump worth it for a 1970s house in Minnesota?" */
const PLAN_EN: Plan[] = [
  {
    id: "q1",
    query: "cold climate heat pump COP at -15°F field data",
    pages: [
      used(
        "p1",
        "nrel.gov",
        "Field performance of cold-climate air-source heat pumps",
        4,
      ),
      skipped(
        "p2",
        "hvac-talk.net",
        "Anyone running a heat pump in -20°F?",
        "Forum anecdote, no measurements",
      ),
      used("p3", "energy.gov", "Cold Climate Heat Pump Challenge: results", 2),
      skipped(
        "p4",
        "thermalreview.net",
        "Rated COP of 12 models compared",
        "Lab ratings only, not field data",
      ),
      skipped(
        "p5",
        "coldhomes.blog",
        "Our first winter on a heat pump",
        "Duplicate of the nrel.gov study",
      ),
    ],
  },
  {
    id: "q2",
    query: "Minnesota heat pump rebate 2026",
    pages: [
      used("p6", "mn.gov", "Residential heat pump rebates, 2026 program", 3),
      skipped(
        "p7",
        "rebatefinder.co",
        "Every heat pump rebate by state",
        "Out of date: lists the 2024 amounts",
      ),
      used("p8", "northstar.coop", "Cold-climate heat pump rebate up to $2,400", 2),
      skipped(
        "p9",
        "homeprojects.news",
        "How to stack federal and utility credits",
        "Paywalled",
      ),
      skipped(
        "p10",
        "greenhomeguide.org",
        "Heat pump tax credit explained",
        "Covers the federal credit only",
      ),
    ],
  },
  {
    id: "q3",
    query: "air sealing 1970s house before heat pump install",
    pages: [
      skipped(
        "p11",
        "buildingscience.info",
        "Air leakage in 1970s split-levels",
        "Older than 2015",
      ),
      used(
        "p12",
        "mncee.org",
        "Weatherize first: sizing heat pumps after air sealing",
        3,
      ),
      skipped(
        "p13",
        "diyretrofit.com",
        "Spray foam vs. caulk: a weekend guide",
        "DIY guide, off topic",
      ),
      skipped(
        "p14",
        "energystar.gov",
        "Seal and insulate with Energy Star",
        "General advice, no sizing data",
      ),
    ],
  },
  {
    id: "q4",
    query: "dual fuel vs all-electric heat pump operating cost Midwest",
    pages: [
      used("p15", "aceee.org", "Dual-fuel systems in cold climates: cost model", 4),
      skipped(
        "p16",
        "furnacepros.com",
        "Why gas backup still wins",
        "Installer marketing",
      ),
      skipped(
        "p17",
        "climatecalc.io",
        "Heat pump savings calculator",
        "Calculator, no sources",
      ),
      skipped(
        "p18",
        "eia.gov",
        "Residential natural gas prices by state",
        "Used a newer table from aceee.org",
      ),
      skipped(
        "p19",
        "midwestenergy.news",
        "Gas prices and the heat pump debate",
        "Opinion piece",
      ),
    ],
  },
  {
    id: "q5",
    query: "ducted vs ductless heat pump retrofit cost 2026",
    pages: [
      skipped(
        "p20",
        "homecostguide.com",
        "Heat pump installation cost in 2026",
        "No regional breakdown",
      ),
      used("p21", "rmi.org", "What a whole-home heat pump retrofit costs", 3),
      skipped(
        "p22",
        "minisplitforum.org",
        "Quotes thread: ductless in the Twin Cities",
        "Forum quotes, unverified",
      ),
      skipped(
        "p23",
        "energysage.news",
        "Ducted or ductless? A buyer's guide",
        "Duplicate of rmi.org figures",
      ),
    ],
  },
];

const PLAN_HE: Plan[] = [
  {
    id: "q1",
    query: `נתוני שטח של משאבת חום לאקלים קר (${ltr("COP")} ב־${ltr("-26°C")})`,
    pages: [
      used("p1", "nrel.gov", "ביצועי שטח של משאבות חום אוויר־אוויר באקלים קר", 4),
      skipped(
        "p2",
        "hvac-talk.net",
        `מישהו מפעיל משאבת חום ב־${ltr("-29°C")}?`,
        "אנקדוטה מפורום, ללא מדידות",
      ),
      used("p3", "energy.gov", "אתגר משאבות החום לאקלים קר: תוצאות", 2),
      skipped(
        "p4",
        "thermalreview.net",
        `השוואת דירוג ${ltr("COP")} של 12 דגמים`,
        "דירוגי מעבדה בלבד, לא נתוני שטח",
      ),
      skipped(
        "p5",
        "coldhomes.blog",
        "החורף הראשון שלנו עם משאבת חום",
        `כפילות של המחקר מ־${ltr("nrel.gov")}`,
      ),
    ],
  },
  {
    id: "q2",
    query: "מענקי משאבות חום במינסוטה 2026",
    pages: [
      used("p6", "mn.gov", "תוכנית מענקי משאבות חום לבתי מגורים 2026", 3),
      skipped(
        "p7",
        "rebatefinder.co",
        "כל מענקי משאבות החום לפי מדינה",
        "לא מעודכן: מציג סכומים מ־2024",
      ),
      used("p8", "northstar.coop", `מענק משאבת חום לאקלים קר עד ${ltr("$2,400")}`, 2),
      skipped(
        "p9",
        "homeprojects.news",
        "איך לשלב הטבות פדרליות ומענקי חברת חשמל",
        "מאחורי חומת תשלום",
      ),
      skipped(
        "p10",
        "greenhomeguide.org",
        "מדריך זיכוי המס למשאבות חום",
        "מכסה זיכוי פדרלי בלבד",
      ),
    ],
  },
  {
    id: "q3",
    query: "איטום אוויר לבית משנות ה־70 לפני התקנת משאבת חום",
    pages: [
      skipped(
        "p11",
        "buildingscience.info",
        "דליפות אוויר בבתים דו־מפלסיים משנות ה־70",
        "ישן מ־2015",
      ),
      used("p12", "mncee.org", "קודם איטום: התאמת הספק משאבת חום לאחר איטום", 3),
      skipped(
        "p13",
        "diyretrofit.com",
        "קצף התזה מול סיליקון: מדריך לסוף שבוע",
        "מדריך עשה־זאת־בעצמך, לא רלוונטי",
      ),
      skipped(
        "p14",
        "energystar.gov",
        `איטום ובידוד עם ${ltr("Energy Star")}`,
        "עצות כלליות ללא נתוני תכנון",
      ),
    ],
  },
  {
    id: "q4",
    query: "עלות תפעול משאבת חום דו־דלקית מול חשמלית מלאה במערב התיכון",
    pages: [
      used("p15", "aceee.org", "מערכות דו־דלקיות באקלים קר: מודל עלויות", 4),
      skipped(
        "p16",
        "furnacepros.com",
        "למה גיבוי גז עדיין מנצח",
        "תוכן שיווקי של מתקין",
      ),
      skipped(
        "p17",
        "climatecalc.io",
        "מחשבון חיסכון למשאבת חום",
        "מחשבון בלבד, ללא מקורות",
      ),
      skipped(
        "p18",
        "eia.gov",
        "מחירי גז טבעי למגורים לפי מדינה",
        `השתמשנו בטבלה עדכנית יותר מ־${ltr("aceee.org")}`,
      ),
      skipped(
        "p19",
        "midwestenergy.news",
        "מחירי הגז והוויכוח על משאבות החום",
        "מאמר דעה",
      ),
    ],
  },
  {
    id: "q5",
    query: "עלות שדרוג למשאבת חום מתועלת מול מפוצלת 2026",
    pages: [
      skipped(
        "p20",
        "homecostguide.com",
        "עלות התקנת משאבת חום ב־2026",
        "ללא פילוח אזורי",
      ),
      used("p21", "rmi.org", "כמה עולה הסבת בית שלם למשאבת חום", 3),
      skipped(
        "p22",
        "minisplitforum.org",
        "שרשור הצעות מחיר: מערכת מפוצלת במיניאפוליס",
        "הצעות מפורום, לא מאומתות",
      ),
      skipped(
        "p23",
        "energysage.news",
        "מתועלת או מפוצלת? מדריך לקונה",
        `כפילות של נתוני ${ltr("rmi.org")}`,
      ),
    ],
  },
];

const PLAN_AR: Plan[] = [
  {
    id: "q1",
    query: `بيانات ميدانية لمضخات الحرارة في المناخ البارد (${ltr("COP")} عند ${ltr("-26°C")})`,
    pages: [
      used(
        "p1",
        "nrel.gov",
        "الأداء الميداني لمضخات الحرارة الهوائية في المناخ البارد",
        4,
      ),
      skipped(
        "p2",
        "hvac-talk.net",
        `هل يشغّل أحد مضخة حرارة عند ${ltr("-29°C")}؟`,
        "تجربة شخصية في منتدى بلا قياسات",
      ),
      used("p3", "energy.gov", "تحدي مضخات الحرارة للمناخ البارد: النتائج", 2),
      skipped(
        "p4",
        "thermalreview.net",
        `مقارنة معامل الأداء ${ltr("COP")} لـ 12 طرازًا`,
        "قياسات مخبرية فقط وليست ميدانية",
      ),
      skipped(
        "p5",
        "coldhomes.blog",
        "شتاؤنا الأول مع مضخة الحرارة",
        `مكرر لدراسة ${ltr("nrel.gov")}`,
      ),
    ],
  },
  {
    id: "q2",
    query: "حوافز مضخات الحرارة في مينيسوتا 2026",
    pages: [
      used("p6", "mn.gov", "برنامج حوافز مضخات الحرارة السكنية لعام 2026", 3),
      skipped(
        "p7",
        "rebatefinder.co",
        "جميع حوافز مضخات الحرارة حسب الولاية",
        "قديم: يعرض مبالغ 2024",
      ),
      used(
        "p8",
        "northstar.coop",
        `دعم مضخة حرارة للمناخ البارد حتى ${ltr("$2,400")}`,
        2,
      ),
      skipped(
        "p9",
        "homeprojects.news",
        "كيفية الجمع بين الإعفاءات الفيدرالية ودعم المرافق",
        "خلف جدار دفع",
      ),
      skipped(
        "p10",
        "greenhomeguide.org",
        "شرح الإعفاء الضريبي لمضخات الحرارة",
        "يغطي الإعفاء الفيدرالي فقط",
      ),
    ],
  },
  {
    id: "q3",
    query: "عزل تسرب الهواء لمنزل من السبعينيات قبل تركيب مضخة حرارة",
    pages: [
      skipped(
        "p11",
        "buildingscience.info",
        "تسرب الهواء في منازل السبعينيات متعددة المستويات",
        "أقدم من 2015",
      ),
      used(
        "p12",
        "mncee.org",
        "العزل أولًا: تحديد قدرة مضخة الحرارة بعد إحكام الهواء",
        3,
      ),
      skipped(
        "p13",
        "diyretrofit.com",
        "رغوة الرش مقابل المعجون: دليل نهاية الأسبوع",
        "دليل منزلي خارج الموضوع",
      ),
      skipped(
        "p14",
        "energystar.gov",
        `الإحكام والعزل مع ${ltr("Energy Star")}`,
        "نصائح عامة دون بيانات تحجيم",
      ),
    ],
  },
  {
    id: "q4",
    query:
      "تكلفة تشغيل مضخة الحرارة ثنائية الوقود مقابل الكهربائية بالكامل في الغرب الأوسط",
    pages: [
      used(
        "p15",
        "aceee.org",
        "الأنظمة ثنائية الوقود في المناخ البارد: نموذج التكلفة",
        4,
      ),
      skipped(
        "p16",
        "furnacepros.com",
        "لماذا لا يزال الغاز الاحتياطي يتفوق",
        "محتوى تسويقي لشركة تركيب",
      ),
      skipped("p17", "climatecalc.io", "حاسبة التوفير لمضخات الحرارة", "حاسبة بلا مصادر"),
      skipped(
        "p18",
        "eia.gov",
        "أسعار الغاز الطبيعي السكني حسب الولاية",
        `اعتمدنا جدولًا أحدث من ${ltr("aceee.org")}`,
      ),
      skipped(
        "p19",
        "midwestenergy.news",
        "أسعار الغاز والجدل حول مضخات الحرارة",
        "مقال رأي",
      ),
    ],
  },
  {
    id: "q5",
    query: "تكلفة التحويل إلى مضخة حرارة بمسالك هواء مقابل بدون مسالك 2026",
    pages: [
      skipped(
        "p20",
        "homecostguide.com",
        "تكلفة تركيب مضخة حرارة في 2026",
        "بلا تفصيل إقليمي",
      ),
      used("p21", "rmi.org", "كم تكلف ترقية منزل كامل بمضخة حرارة", 3),
      skipped(
        "p22",
        "minisplitforum.org",
        "عروض الأسعار: أنظمة بدون مسالك في مينيابوليس",
        "عروض منتدى غير موثّقة",
      ),
      skipped(
        "p23",
        "energysage.news",
        "بمسالك أم بدون؟ دليل المشتري",
        `مكرر لأرقام ${ltr("rmi.org")}`,
      ),
    ],
  },
];

type LocalePack = {
  title: string;
  subtitle: string;
  plan: Plan[];
  labels?: Partial<ResearchTrailLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Deep research",
    subtitle: "Is a cold-climate heat pump worth it for a 1970s house in Minnesota?",
    plan: PLAN_EN,
  },
  he: {
    title: "מחקר מעמיק",
    subtitle: "האם משאבת חום לאקלים קר משתלמת לבית משנות ה־70 במינסוטה?",
    plan: PLAN_HE,
    labels: {
      done: "הושלם",
      researching: "חוקר",
      collapseLabel: "כווץ מסלול מחקר",
      queries: "שאילתות",
      pages: "עמודים",
      cited: "צוטטו",
      trailLabel: "מסלול מחקר",
      searching: "מחפש…",
      reading: "קורא",
      used: "שימש",
      skipped: "דולג",
      researchedPages: (n) => `נחקרו ${n} עמודים`,
      citedCount: (n) => `צוטטו ${n}`,
      pageCount: (n) => (n === 1 ? "עמוד אחד" : `${n} עמודים`),
      usedOfTotal: (u, total) => `${u} מתוך ${total} שימשו`,
      facts: (n) => (n === 1 ? "+עובדה" : `+${n} עובדות`),
      pagesForQuery: (q) => `עמודים עבור "${q}"`,
      doneAnnouncement: (pages, cited) =>
        `המחקר הושלם: נקראו ${pages} עמודים, צוטטו ${cited}.`,
    },
  },
  ar: {
    title: "بحث معمّق",
    subtitle:
      "هل تستحق مضخة الحرارة للمناخ البارد تكلفتها لمنزل من السبعينيات في مينيسوتا؟",
    plan: PLAN_AR,
    labels: {
      done: "مكتمل",
      researching: "جارٍ البحث",
      collapseLabel: "طي مسار البحث",
      queries: "الاستعلامات",
      pages: "الصفحات",
      cited: "المستشهد بها",
      trailLabel: "مسار البحث",
      searching: "يبحث…",
      reading: "يقرأ",
      used: "مستخدم",
      skipped: "تم التخطي",
      researchedPages: (n) => `تمت مراجعة ${n} صفحة`,
      citedCount: (n) => `استُشهد بـ ${n}`,
      pageCount: (n) => (n === 1 ? "صفحة واحدة" : `${n} صفحات`),
      usedOfTotal: (u, total) => `استُخدم ${u} من ${total}`,
      facts: (n) => (n === 1 ? "+حقيقة" : `+${n} حقائق`),
      pagesForQuery: (q) => `صفحات "${q}"`,
      doneAnnouncement: (pages, cited) =>
        `اكتمل البحث: تمت قراءة ${pages} صفحة والاستشهاد بـ ${cited}.`,
    },
  },
};

type State = {
  /** Queries shown so far. */
  shown: number;
  searching: Record<string, boolean>;
  /** Pages per query that have appeared. */
  opened: Record<string, number>;
  /** Pages per query that have resolved to used or skipped. */
  resolved: Record<string, number>;
  done: boolean;
};

const START: State = { shown: 0, searching: {}, opened: {}, resolved: {}, done: false };
const SETTLED: State = {
  shown: PLAN_EN.length,
  searching: {},
  opened: Object.fromEntries(PLAN_EN.map((q) => [q.id, q.pages.length])),
  resolved: Object.fromEntries(PLAN_EN.map((q) => [q.id, q.pages.length])),
  done: false,
};

/** One query: it searches, its pages open one by one, then each is read through. */
function queryBeats(q: Plan, i: number): MockStep<State>[] {
  return [
    {
      delay: i === 0 ? 0 : 450,
      apply: (s) => ({ ...s, shown: i + 1, searching: { ...s.searching, [q.id]: true } }),
    },
    {
      delay: 750,
      apply: (s) => ({ ...s, searching: { ...s.searching, [q.id]: false } }),
    },
    ...q.pages.map((_, n) => ({
      delay: n === 0 ? 120 : 140,
      apply: (s: State) => ({ ...s, opened: { ...s.opened, [q.id]: n + 1 } }),
    })),
    ...q.pages.map((_, n) => ({
      delay: n === 0 ? 650 : 380,
      apply: (s: State) => ({ ...s, resolved: { ...s.resolved, [q.id]: n + 1 } }),
    })),
  ];
}

export default function ResearchTrailDemo({
  autoplay = true,
  locale = "en",
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  // Queries stream in, each opens its pages and reads them through to used or
  // skipped, and once the last one settles the trail folds into its chip.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(700),
        ...PLAN_EN.flatMap(queryBeats),
        { delay: 1400, apply: (s) => ({ ...s, done: true }) },
      ]
    : [];
  const { state } = useMockRun<State>(autoplay ? START : SETTLED, steps, { autoplay });

  const queries: ResearchQuery[] = t.plan.slice(0, state.shown).map((q) => ({
    id: q.id,
    query: q.query,
    status: state.searching[q.id] ? "searching" : "done",
    pages: q.pages
      .slice(0, state.opened[q.id] ?? 0)
      .map((p, n) => (n < (state.resolved[q.id] ?? 0) ? p : { ...p, status: "reading" })),
  }));

  return (
    <ResearchTrail
      queries={queries}
      status={state.done ? "done" : "running"}
      title={t.title}
      subtitle={t.subtitle}
      labels={t.labels}
    />
  );
}
