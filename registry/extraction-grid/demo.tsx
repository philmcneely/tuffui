"use client";

import { useState } from "react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  ExtractionGrid,
  type ExtractedCell,
  type ExtractionCellRef,
  type ExtractionDocument,
  type ExtractionField,
  type ExtractionGridLabels,
} from "./extraction-grid";

const ltr = (text: string) => `\u2066${text}\u2069`;

const FIELD_KEYS = [
  { key: "vendor", minWidth: 150 },
  { key: "amount", align: "right" as const, numeric: true, minWidth: 108 },
  { key: "due", numeric: true, minWidth: 108 },
  { key: "terms", minWidth: 112 },
] as const;

type FieldKey = (typeof FIELD_KEYS)[number]["key"];

type Row = {
  id: string;
  name: string;
  metaKind: "invoice" | "scanned";
  pages: number;
  cells: Record<string, ExtractedCell>;
};

const c = (
  value: string,
  confidence: number,
  text: string,
  page = 1,
  highlight?: string,
): ExtractedCell => ({ value, confidence, source: { text, page, highlight } });

/** What the agent reads out of the 8 files the user dropped in. */
const ROWS: Row[] = [
  {
    id: "northwind",
    name: "northwind-inv-2291.pdf",
    metaKind: "invoice",
    pages: 2,
    cells: {
      vendor: c(
        "Northwind Freight",
        0.98,
        "Bill from: Northwind Freight LLC, 410 Harbor Way, Oakland CA 94607",
      ),
      amount: c(
        "$12,480.00",
        0.97,
        "Line haul, 3 FTL loads … Total due $12,480.00 USD",
        2,
      ),
      due: c(
        "Dec 12, 2026",
        0.95,
        "Invoice date Nov 12, 2026 · Due date Dec 12, 2026",
        1,
        "Dec 12, 2026",
      ),
      terms: c(
        "Net 30",
        0.96,
        "Payment terms: Net 30. Late payments accrue 1.5% monthly.",
      ),
    },
  },
  {
    id: "halcyon",
    name: "halcyon-cloud-oct.pdf",
    metaKind: "invoice",
    pages: 4,
    cells: {
      vendor: c(
        "Halcyon Cloud",
        0.97,
        "Halcyon Cloud Services, Inc. — usage statement for October 2026",
        1,
        "Halcyon Cloud",
      ),
      amount: c(
        "$4,906.17",
        0.93,
        "Compute $3,812.40 · Storage $1,093.77 · Amount due $4,906.17",
        4,
      ),
      due: c("Nov 30, 2026", 0.91, "Charged to the card on file on Nov 30, 2026.", 4),
      terms: c(
        "Net 15",
        0.88,
        "Invoices are payable within 15 days (Net 15).",
        4,
        "Net 15",
      ),
    },
  },
  {
    id: "meridian",
    name: "Meridian-Legal-Q3.pdf",
    metaKind: "invoice",
    pages: 6,
    cells: {
      vendor: c(
        "Meridian Legal LLP",
        0.96,
        "Meridian Legal LLP — professional services rendered July–September",
      ),
      amount: c(
        "$18,900.00",
        0.94,
        "Fees $18,400.00 · Disbursements $500.00 · Balance $18,900.00",
        6,
      ),
      due: c(
        "Jan 9, 2027",
        0.62,
        "Invoice dated Nov 10, 2026. Payment is due within sixty (60) days of the invoice date.",
        6,
        "sixty (60) days of the invoice date",
      ),
      terms: c(
        "Net 60",
        0.84,
        "Payment is due within sixty (60) days of the invoice date.",
        6,
        "sixty (60) days",
      ),
    },
  },
  {
    id: "kessler",
    name: "scan_0042.pdf",
    metaKind: "scanned",
    pages: 1,
    cells: {
      vendor: c(
        "Kessler & Sons",
        0.81,
        "KESSLER & SONS HARDWARE · Est. 1962 · Counter sale",
        1,
        "KESSLER & SONS",
      ),
      amount: c(
        "$642.80",
        0.54,
        "SUBTOTAL 594.26  TAX 48.54  TOTAL DUE $642.80",
        1,
        "$642.80",
      ),
      due: c(
        "Nov 28, 2026",
        0.79,
        "Pay by 11/28/2026 — thank you for your business",
        1,
        "11/28/2026",
      ),
      terms: c("Due on receipt", 0.9, "Terms: DUE ON RECEIPT", 1, "DUE ON RECEIPT"),
    },
  },
  {
    id: "orbital",
    name: "orbital-data-1107.pdf",
    metaKind: "invoice",
    pages: 1,
    cells: {
      vendor: c(
        "Orbital Data",
        0.97,
        "Orbital Data Inc. · Annual seat true-up",
        1,
        "Orbital Data",
      ),
      amount: c("$7,350.00", 0.96, "42 seats × $175.00 = $7,350.00"),
      due: c("Dec 7, 2026", 0.93, "Due Dec 7, 2026", 1, "Dec 7, 2026"),
      terms: c(
        "Net 30",
        0.95,
        "Net 30 from the invoice date of Nov 7, 2026.",
        1,
        "Net 30",
      ),
    },
  },
  {
    id: "pinecrest",
    name: "Pinecrest-Catering.pdf",
    metaKind: "invoice",
    pages: 1,
    cells: {
      vendor: c(
        "Pinecrest Catering",
        0.95,
        "Pinecrest Catering Co. — offsite lunch for 64 guests",
        1,
        "Pinecrest Catering",
      ),
      amount: c(
        "$2,118.40",
        0.92,
        "Food $1,840.00 · Service 15% $276.00 · Total $2,118.40",
      ),
      due: c("Dec 21, 2026", 0.9, "Net amount due Dec 21, 2026", 1, "Dec 21, 2026"),
      terms: c(
        "Net 30",
        0.66,
        "Terms: 2% 10, Net 30 — take 2% off when paid within ten days.",
        1,
        "2% 10, Net 30",
      ),
    },
  },
  {
    id: "brightline",
    name: "INV_88412_Brightline.pdf",
    metaKind: "invoice",
    pages: 1,
    cells: {
      vendor: c(
        "Brightline Print",
        0.94,
        "Brightline Print Co. · Job 88412 · 2,000 trade-show brochures",
        1,
        "Brightline Print",
      ),
      amount: c("$1,275.50", 0.95, "Total $1,275.50 incl. delivery"),
      due: c("Dec 4, 2026", 0.89, "Please remit by Dec 4, 2026", 1, "Dec 4, 2026"),
      terms: c("Net 30", 0.93, "Standard terms Net 30", 1, "Net 30"),
    },
  },
  {
    id: "vantage",
    name: "vantage-media-inv.pdf",
    metaKind: "invoice",
    pages: 3,
    cells: {
      vendor: c(
        "Vantage Media",
        0.96,
        "Vantage Media Group GmbH · Q4 sponsored placements",
        1,
        "Vantage Media",
      ),
      amount: c(
        "€9,600.00",
        0.91,
        "Net €9,600.00 · reverse charge, no VAT",
        3,
        "€9,600.00",
      ),
      due: c("Dec 15, 2026", 0.87, "Fällig / due: 15.12.2026", 3, "15.12.2026"),
      terms: c("Net 45", 0.9, "Zahlungsziel 45 Tage (Net 45)", 3, "Net 45"),
    },
  },
];

type LocalePack = {
  title: string;
  subtitle: string;
  documentLabel: string;
  fieldLabels: Record<FieldKey, string>;
  meta: (kind: "invoice" | "scanned", pages: number) => string;
  labels?: Partial<ExtractionGridLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Invoice extraction",
    subtitle: "8 invoices · 4 fields",
    documentLabel: "Document",
    fieldLabels: {
      vendor: "Vendor",
      amount: "Amount",
      due: "Due date",
      terms: "Terms",
    },
    meta: (kind, pages) =>
      `${kind === "scanned" ? "Scanned" : "Invoice"} · ${pages} ${pages === 1 ? "p" : "pp"}`,
  },
  he: {
    title: "חילוץ חשבוניות",
    subtitle: "8 חשבוניות · 4 שדות",
    documentLabel: "מסמך",
    fieldLabels: {
      vendor: "ספק",
      amount: "סכום",
      due: "תאריך פירעון",
      terms: "תנאי תשלום",
    },
    meta: (kind, pages) =>
      `${kind === "scanned" ? "סרוק" : "חשבונית"} · ${pages === 1 ? "עמ׳ 1" : `${pages} עמ׳`}`,
    labels: {
      readUnit: "נקראו",
      valuesUnit: "ערכים",
      gridLabel: "ערכים שחולצו",
      review: "לבדיקה",
      edited: "נערך",
      checked: "אושר",
      everyValueChecked: "כל הערכים נבדקו",
      reviewNext: "בדוק הבא",
      exportCsv: `ייצוא ${ltr("CSV")}`,
      close: "סגור",
      noSource: "אין קטע מקור.",
      yourValue: "הערך שלך",
      extracted: "חולץ",
      edit: "עריכה",
      confirm: "אישור",
      kbdConfirm: "אישור",
      kbdEdit: "עריכה",
      kbdClose: "סגירה",
      subtitle: (docs, flds) => `${docs} מסמכים · ${flds} שדות`,
      extractingFields: (flds) => `מחלץ ${flds} שדות…`,
      needsReviewSuffix: (n) => (n === 1 ? "תא דורש בדיקה" : "תאים דורשים בדיקה"),
      confidencePct: (pct) => `${pct}% ביטחון`,
      pageShort: (page) => `עמ׳ ${page}`,
      summaryExtracting: (s) =>
        `קורא ${s.documents} מסמכים… ${s.filled} מתוך ${s.total} ערכים עד כה.`,
      summaryChecked: (s) => `כל ${s.total} הערכים נבדקו. הגיליון מוכן לייצוא.`,
      summaryReview: (s, thresholdPct) =>
        `חולצו ${s.filled} ערכים מ־${s.documents} מסמכים. ${s.review} מתחת ל־${thresholdPct}% ביטחון עדיין דורשים מבט — פתח תא כדי להשוות למקור.`,
    },
  },
  ar: {
    title: "استخراج الفواتير",
    subtitle: "8 فواتير · 4 حقول",
    documentLabel: "المستند",
    fieldLabels: {
      vendor: "المورّد",
      amount: "المبلغ",
      due: "تاريخ الاستحقاق",
      terms: "الشروط",
    },
    meta: (kind, pages) =>
      `${kind === "scanned" ? "ممسوح" : "فاتورة"} · ${pages === 1 ? "صفحة" : `${pages} صفحات`}`,
    labels: {
      readUnit: "مقروءة",
      valuesUnit: "قيم",
      gridLabel: "القيم المستخرجة",
      review: "مراجعة",
      edited: "مُعدَّل",
      checked: "مُؤكَّد",
      everyValueChecked: "تمت مراجعة جميع القيم",
      reviewNext: "مراجعة التالي",
      exportCsv: `تصدير ${ltr("CSV")}`,
      close: "إغلاق",
      noSource: "لا يوجد مقتطف مصدر.",
      yourValue: "قيمتك",
      extracted: "مستخرج",
      edit: "تعديل",
      confirm: "تأكيد",
      kbdConfirm: "تأكيد",
      kbdEdit: "تعديل",
      kbdClose: "إغلاق",
      subtitle: (docs, flds) => `${docs} مستندات · ${flds} حقول`,
      extractingFields: (flds) => `جارٍ استخراج ${flds} حقول…`,
      needsReviewSuffix: (n) => (n === 1 ? "خلية تحتاج مراجعة" : "خلايا تحتاج مراجعة"),
      confidencePct: (pct) => `ثقة ${pct}%`,
      pageShort: (page) => `ص ${page}`,
      summaryExtracting: (s) =>
        `جارٍ قراءة ${s.documents} مستندات… ${s.filled} من ${s.total} قيمة حتى الآن.`,
      summaryChecked: (s) => `تم التحقق من جميع القيم (${s.total}). الجدول جاهز للتصدير.`,
      summaryReview: (s, thresholdPct) =>
        `تم استخراج ${s.filled} قيمة من ${s.documents} مستندات. ${s.review} دون ثقة ${thresholdPct}% ما زالت بحاجة إلى مراجعة — افتح خلية للتحقق من المصدر.`,
    },
  },
};

const ORDER = ROWS.flatMap((row, r) =>
  FIELD_KEYS.map((f, ci) => ({ r, ci, id: row.id, key: f.key })),
)
  // A diagonal wave: top-left first, bottom-right last.
  .sort((a, b) => a.r + a.ci - (b.r + b.ci) || a.r - b.r);

type State = {
  extracting: boolean;
  /** Ids of cells the agent has filled, as "docId/field". */
  filled: string[];
  confirmed: string[];
  edits: Record<string, string>;
  open: ExtractionCellRef | null;
};

const k = (docId: string, field: string) => `${docId}/${field}`;
const ALL = ORDER.map((o) => k(o.id, o.key));

const SETTLED: State = {
  extracting: false,
  filled: ALL,
  confirmed: ["kessler/amount"],
  edits: { "pinecrest/terms": "2/10 Net 30" },
  open: { docId: "meridian", field: "due" },
};

export default function ExtractionGridDemo({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
}) {
  const t = copy[locale];
  const fields: ExtractionField[] = FIELD_KEYS.map((f) => ({
    ...f,
    label: t.fieldLabels[f.key],
  }));

  // Files land as rows, values fill in a wave, then the agent walks the
  // flagged cells: one confirmed, one corrected, one left for you.
  const steps: MockStep<State>[] = autoplay
    ? [
        wait(900),
        ...ORDER.map((o, i) => ({
          delay: i === 0 ? 0 : 70,
          apply: (s: State) => ({ ...s, filled: [...s.filled, k(o.id, o.key)] }),
        })),
        { delay: 350, apply: (s) => ({ ...s, extracting: false }) },
        // The blurry scan first: the total checks out, so it's confirmed.
        {
          delay: 1300,
          apply: (s) => ({ ...s, open: { docId: "kessler", field: "amount" } }),
        },
        {
          delay: 2200,
          apply: (s) => ({
            ...s,
            open: null,
            confirmed: [...s.confirmed, "kessler/amount"],
          }),
        },
        // The discount was dropped from the terms, so it's corrected.
        {
          delay: 900,
          apply: (s) => ({ ...s, open: { docId: "pinecrest", field: "terms" } }),
        },
        {
          delay: 2200,
          apply: (s) => ({
            ...s,
            open: null,
            edits: { ...s.edits, "pinecrest/terms": "2/10 Net 30" },
          }),
        },
        // The due date was worked out from "sixty days", left open to check.
        {
          delay: 1100,
          apply: (s) => ({ ...s, open: { docId: "meridian", field: "due" } }),
        },
      ]
    : [];
  const { state } = useMockRun<State>(
    autoplay
      ? { extracting: true, filled: [], confirmed: [], edits: {}, open: null }
      : SETTLED,
    steps,
    { autoplay },
  );

  // Once someone touches the grid, their changes win over the script.
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<ExtractionCellRef | null | undefined>(undefined);

  const allConfirmed = [...state.confirmed, ...confirmed];
  const allEdits = { ...state.edits, ...edits };
  const filled = new Set(state.filled);

  const documents: ExtractionDocument[] = ROWS.map((row) => ({
    id: row.id,
    name: row.name,
    meta: t.meta(row.metaKind, row.pages),
    cells: Object.fromEntries(
      FIELD_KEYS.filter((f) => filled.has(k(row.id, f.key))).map((f) => {
        const id = k(row.id, f.key);
        const base = row.cells[f.key];
        const edit = allEdits[id];
        return [
          f.key,
          {
            ...base,
            value: edit ?? base.value,
            edited: edit !== undefined,
            confirmed: allConfirmed.includes(id),
          },
        ];
      }),
    ),
  }));

  return (
    <ExtractionGrid
      documents={documents}
      fields={fields}
      status={state.extracting ? "extracting" : "done"}
      title={t.title}
      subtitle={t.subtitle}
      documentLabel={t.documentLabel}
      labels={t.labels}
      openCell={thumbnail ? null : open === undefined ? state.open : open}
      onOpenCellChange={setOpen}
      onCellConfirm={(ref) => setConfirmed((x) => [...x, k(ref.docId, ref.field)])}
      onCellEdit={(ref, value) =>
        setEdits((x) => ({ ...x, [k(ref.docId, ref.field)]: value }))
      }
      onExport={() => {}}
      intro={autoplay}
    />
  );
}
