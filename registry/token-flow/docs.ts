import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { TokenFlow } from "@/components/ui/token-flow";

// Rendered by the agent in answer to "why did this run cost so much?"
export function RunCostAnswer({ run, hint }: Props) {
  const [unit, setUnit] = useState<"tokens" | "cost">("tokens");
  return (
    <TokenFlow
      nodes={[
        { id: "system", label: "System prompt", column: 0 },
        { id: "tools", label: "Tool results", column: 0 },
        { id: "calls", label: "Tool calls", column: 1 },
        { id: "answer", label: "Answer", column: 1 },
        // Prices in $ per 1M tokens go on the last column.
        { id: "output", label: "Output", column: 2, rate: 15 },
        { id: "cached", label: "Cached", column: 2, rate: 0.3 },
        { id: "wasted", label: "Discarded", column: 2, rate: 3, tone: "waste" },
      ]}
      links={run.flows} // [{ source: "tools", target: "calls", tokens: 260_000 }, …]
      unit={unit}
      onUnitChange={setUnit}
      summary={run.summary}
      suggestion={{
        nodeId: "tools",
        title: "Tool results are 61% — truncate search output",
        detail: "Keep the top 5 results at 2k tokens each.",
        saving: "−264k tokens · −$0.79 a run",
        applied: hint.applied,
      }}
      applying={hint.running}
      onApply={() => applyFix(hint.id)}
      onDismiss={() => dismiss(hint.id)}
    />
  );
}`,
  props: [
    {
      name: "nodes",
      type: "TokenFlowNode[]",
      required: true,
      description:
        "Inputs, stages and outcomes. `column` places each node; order within a column is the order given.",
    },
    {
      name: "links",
      type: "TokenFlowLink[]",
      required: true,
      description:
        "Token flows between nodes in neighbouring columns. Flow width is tokens, or dollars in cost mode. When links change, flows and labels glide to their new size.",
    },
    {
      name: "columns",
      type: "string[]",
      default: '["Inputs", "Stages", "Outcomes"]',
      description: "Column headings, left to right.",
    },
    {
      name: "unit",
      type: '"tokens" | "cost"',
      description:
        "Controlled measure. Cost flows back from the `rate` on last-column nodes, so every flow has a dollar value and the sankey stays balanced.",
    },
    {
      name: "defaultUnit",
      type: '"tokens" | "cost"',
      default: '"tokens"',
      description: "Starting measure when uncontrolled.",
    },
    {
      name: "onUnitChange",
      type: "(unit) => void",
      description: "Called from the Tokens / $ toggle in the header.",
    },
    {
      name: "suggestion",
      type: "TokenFlowSuggestion | null",
      description:
        "The agent's hint about the costliest node. Its node is drawn in the accent with its share, its flows lit, and the hint shows under the chart with Apply and Dismiss.",
    },
    {
      name: "onApply",
      type: "(suggestion) => void",
      description:
        "Shows the primary Apply suggestion button. Swap in new `links` and set `applied` to show the result.",
    },
    {
      name: "onDismiss",
      type: "(suggestion) => void",
      description: "Shows a quiet Dismiss button.",
    },
    {
      name: "applying",
      type: "boolean",
      default: "false",
      description: "Spinner on Apply while the agent reruns.",
    },
    {
      name: "pointed",
      type: "boolean",
      default: "true",
      description:
        "Lights the suggestion's flows until someone points at another node or flow.",
    },
    {
      name: "summary",
      type: "React.ReactNode",
      description: "Agent text above the chart.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "FlowArrow",
      description: "Header icon, a Phosphor icon.",
    },
    {
      name: "title",
      type: "React.ReactNode",
      default: '"Token flow"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "React.ReactNode",
      default: '"674k tokens · $3.17"',
      description: "Secondary line under the title.",
    },
    {
      name: "stats",
      type: "boolean",
      default: "true",
      description:
        "Footer stats: the run's total, the cached share of tokens and the waste-toned outcome.",
    },
    {
      name: "formatTokens",
      type: "(tokens: number) => string",
      default: '"412k"',
      description: "Formats token values.",
    },
    {
      name: "formatCost",
      type: "(dollars: number) => string",
      default: '"$1.93"',
      description: "Formats dollar values.",
    },
    {
      name: "intro",
      type: "boolean",
      default: "true",
      description:
        "Flows sweep in left to right on mount and nodes fade in by column. Skipped with reduced motion.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type TokenFlowNode = {
  id: string;
  label: string;           // "Tool results"
  column: number;          // 0 inputs, 1 stages, 2 outcomes
  rate?: number;           // $ per 1M tokens, on the last column
  tone?: "neutral" | "waste";
};

type TokenFlowLink = { source: string; target: string; tokens: number };

type TokenFlowSuggestion = {
  nodeId: string;
  title: React.ReactNode;
  detail?: React.ReactNode;
  saving?: React.ReactNode;    // "−264k tokens · −$0.79 a run"
  applied?: boolean;
  appliedText?: React.ReactNode;
};`,
};
