import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { RunReceipt } from "@/components/ui/run-receipt";

// Shown at the end of an agent run, or from the run's page.
export function RunReceiptCard({ run }: Props) {
  return (
    <RunReceipt
      runId={run.id} // "run_01JD8K3Q7VX2"
      agent={run.agent} // "research-agent"
      task={run.prompt}
      date={new Date(run.startedAt)}
      lines={run.steps.map((s) => ({
        id: s.id,
        label: s.tool ?? \`\${s.model} · \${s.name}\`, // "web_search", "opus-5.5 · synthesize"
        qty: s.calls,
        detail: s.model ? \`\${k(s.inputTokens)} in · \${k(s.outputTokens)} out\` : undefined,
        cost: s.costUsd,
      }))}
      tokensIn={run.usage.input}
      tokensOut={run.usage.output}
      cachedTokens={run.usage.cacheRead}
      cachedDiscount={run.cacheSavingsUsd}
      durationMs={run.durationMs}
      status={run.finished ? "complete" : "running"}
      warnings={run.warnings.length}
      onCopyRunId={(id) => toast(\`Copied \${id}\`)}
      onShare={(id) => navigator.share?.({ url: \`/runs/\${id}\` })}
    />
  );
}`,
  props: [
    {
      name: "runId",
      type: "string",
      required: true,
      description: "Printed under the barcode, and the barcode is drawn from it.",
    },
    {
      name: "agent",
      type: "string",
      required: true,
      description: "The agent that ran, printed large in the header.",
    },
    {
      name: "task",
      type: "string",
      description: "What the agent was asked to do, one line under its name.",
    },
    {
      name: "date",
      type: "string | Date",
      description:
        "When the run started. A string prints as is, so the server and the client agree.",
    },
    {
      name: "lines",
      type: "ReceiptLine[]",
      required: true,
      description:
        "Steps and tools with their cost, in order. Lines added later print in at the bottom.",
    },
    {
      name: "tokensIn",
      type: "number",
      description: "Input tokens across the run, printed in the summary.",
    },
    {
      name: "tokensOut",
      type: "number",
      description: "Output tokens across the run, printed in the summary.",
    },
    {
      name: "cachedDiscount",
      type: "number",
      default: "0",
      description:
        "Dollars saved by prompt caching. Printed in accent as a negative line and taken off the total.",
    },
    {
      name: "cachedTokens",
      type: "number",
      description: 'Tokens read from cache, shown in the discount label as "38k tok".',
    },
    {
      name: "durationMs",
      type: "number",
      description: 'Wall-clock time of the run, printed as "4m 12s".',
    },
    {
      name: "status",
      type: '"running" | "complete"',
      default: '"complete"',
      description:
        "Running keeps a running total and a Printing… line. Complete prints the summary, the stamp and the barcode.",
    },
    {
      name: "warnings",
      type: "number",
      default: "0",
      description:
        'Zero stamps the receipt PASSED; more stamps "2 WARNINGS" in the warning tone.',
    },
    {
      name: "stamp",
      type: "string",
      description: 'Replaces the stamp text, e.g. "Refunded".',
    },
    {
      name: "note",
      type: "ReactNode",
      description: "Centered line at the bottom of the receipt.",
    },
    {
      name: "onCopyRunId",
      type: "(runId: string) => void",
      description:
        "Shows Copy run id. The id is written to the clipboard first, and the button confirms with Copied.",
    },
    {
      name: "onShare",
      type: "(runId: string) => void",
      description: "Shows the Share button.",
    },
    {
      name: "formatCost",
      type: "(dollars: number) => string",
      default: '"$0.046"',
      description: "Line items, subtotal and discount.",
    },
    {
      name: "formatTotal",
      type: "(dollars: number) => string",
      default: '"$1.39"',
      description: "The rolling total.",
    },
    {
      name: "formatDate",
      type: "(date: Date) => string",
      default: '"Nov 13, 2026, 14:32 UTC"',
      description: "Used when `date` is a Date.",
    },
    {
      name: "intro",
      type: "boolean",
      default: "true",
      description:
        "Lines print top to bottom on mount and the total rolls up from zero. Skipped with reduced motion.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type ReceiptLine = {
  id: string;
  label: string;   // "web_search", "opus-5.5 · synthesize"
  qty?: number;    // printed as ×14 when above 1
  detail?: string; // "61.3k in · 6.8k out"
  cost: number;    // dollars, 1.43
};

type RunReceiptStatus = "running" | "complete";`,
};
