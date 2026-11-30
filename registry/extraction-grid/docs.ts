import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { ExtractionGrid } from "@/components/ui/extraction-grid";

// Rendered by the agent after the user drops a stack of invoices into the chat.
export function InvoiceExtraction({ files, results, running }: Props) {
  return (
    <ExtractionGrid
      status={running ? "extracting" : "done"}
      fields={[
        { key: "vendor", label: "Vendor" },
        { key: "amount", label: "Amount", align: "right", numeric: true },
        { key: "due", label: "Due date", numeric: true },
        { key: "terms", label: "Terms" },
      ]}
      documents={files.map((file) => ({
        id: file.id,
        name: file.name, // "northwind-inv-2291.pdf"
        meta: \`Invoice · \${file.pages} pp\`,
        // Keys appear as the model streams them; missing ones show as placeholders.
        cells: results[file.id] ?? {},
      }))}
      onCellConfirm={(cell) => markReviewed(cell)}
      onCellEdit={(cell, value) => saveCorrection(cell, value)}
      onExport={(csv) => download("invoices.csv", csv)}
    />
  );
}`,
  props: [
    {
      name: "documents",
      type: "ExtractionDocument[]",
      required: true,
      description:
        "One row per file. `cells` maps a field key to its extracted value; keys that are missing are still being read.",
    },
    {
      name: "fields",
      type: "ExtractionField[]",
      required: true,
      description:
        "The columns. `numeric` sets amounts and dates in tabular figures, `align` right-aligns them, `minWidth` is how narrow a column gets before the grid scrolls sideways.",
    },
    {
      name: "status",
      type: '"extracting" | "done"',
      default: '"done"',
      description:
        "Extracting shows unread cells as pulsing placeholders, counts values read in the header and holds the export.",
    },
    {
      name: "reviewThreshold",
      type: "number",
      default: "0.7",
      description:
        'Confidence under which a cell is tinted and labelled "Review" until someone confirms or edits it.',
    },
    {
      name: "openCell",
      type: "ExtractionCellRef | null",
      description:
        "Controlled cell whose source popover is open. Omit to let clicks and Enter open it.",
    },
    {
      name: "onOpenCellChange",
      type: "(cell: ExtractionCellRef | null) => void",
      description:
        "Called when a cell's popover opens, moves with the arrow keys or closes.",
    },
    {
      name: "onCellConfirm",
      type: "(cell: ExtractionCellRef) => void",
      description:
        "Shows Confirm in the popover. Enter on an open flagged cell confirms too. Set `confirmed` on the cell in response.",
    },
    {
      name: "onCellEdit",
      type: "(cell: ExtractionCellRef, value: string) => void",
      description:
        "Makes cells editable: double-click, F2 or start typing. Enter saves and moves down, Tab moves right, Esc cancels. Set the new value and `edited` in response.",
    },
    {
      name: "onExport",
      type: "(csv: string) => void",
      description:
        'Shows the primary "Export CSV" button. Gets the whole grid as CSV text.',
    },
    {
      name: "summary",
      type: "ReactNode | ((stats: ExtractionStats) => ReactNode)",
      description:
        "Agent text above the grid. Defaults to a line built from the live counts: values read, then how many are under the threshold.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "Scan",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Extraction"',
      description: "Header title, also the grid's accessible name.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      default: '"8 documents · 4 fields"',
      description: "Secondary line under the title.",
    },
    {
      name: "documentLabel",
      type: "string",
      default: '"Document"',
      description: "Heading of the first column and the CSV.",
    },
    {
      name: "intro",
      type: "boolean",
      default: "true",
      description:
        "Rows slide in, values blur in and confidence bars grow as they arrive. Skipped with reduced motion.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type ExtractionField = {
  key: string;
  label: string;          // "Due date"
  align?: "left" | "right";
  numeric?: boolean;      // tabular figures for amounts and dates
  minWidth?: number;      // px, default 116
};

type ExtractionDocument = {
  id: string;
  name: string;           // "northwind-inv-2291.pdf"
  meta?: string;          // "Invoice · 2 pp"
  cells: Partial<Record<string, ExtractedCell>>;
};

type ExtractedCell = {
  value: string;          // "$12,480.00"
  confidence: number;     // 0–1
  source?: {
    text: string;         // the passage it was read from
    highlight?: string;   // part of text to mark, defaults to value
    page?: number;
  };
  confirmed?: boolean;    // checked by a person
  edited?: boolean;       // typed by a person
};

type ExtractionCellRef = { docId: string; field: string };

type ExtractionStats = { documents: number; total: number; filled: number; review: number };

// Also exported: needsReview(cell, threshold), extractionToCsv(documents, fields)`,
};
