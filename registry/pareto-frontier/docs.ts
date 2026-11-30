import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { ParetoFrontier } from "@/components/ui/pareto-frontier";

export function ModelTradeoffs({ evals }: Props) {
  return (
    <ParetoFrontier
      title="Model Pareto frontier"
      subtitle="Cost per 1k runs vs. eval pass rate"
      points={evals}
      defaultCap={5}
      onSelect={(model) => console.log("Picked", model.label)}
    />
  );
}`,
  props: [
    {
      name: "points",
      type: "ParetoPoint[]",
      required: true,
      description:
        "Options plotted by `x` (lower is better, e.g. cost or latency) and `y` (higher is better, e.g. accuracy).",
    },
    {
      name: "cap",
      type: "number",
      description:
        "Controlled X-axis ceiling; options above it dim and are excluded from the best pick.",
    },
    {
      name: "defaultCap",
      type: "number",
      description: "Initial ceiling position when uncontrolled.",
    },
    {
      name: "onCapChange",
      type: "(cap: number) => void",
      description: "Called while dragging or nudging the ceiling handle.",
    },
    {
      name: "xLabel",
      type: "string",
      default: '"Cost / 1k runs"',
      description: "Label for the X-axis metric.",
    },
    {
      name: "yLabel",
      type: "string",
      default: '"Eval score"',
      description: "Label for the Y-axis metric.",
    },
    {
      name: "formatX",
      type: "(value: number) => string",
      description: "Formatter for X-axis ticks, the ceiling pill and inspector readout.",
    },
    {
      name: "formatY",
      type: "(value: number) => string",
      description: "Formatter for Y-axis ticks and inspector readout.",
    },
    {
      name: "onSelect",
      type: "(point: ParetoPoint) => void",
      description: "Called when a plotted point is clicked.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Pareto frontier"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: "Secondary line under the title.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the outer Shell.",
    },
  ],
  types: `type ParetoPoint = {
  id: string;
  label: string;
  group?: string;
  x: number;    // lower is better (cost, latency)
  y: number;    // higher is better (score, accuracy)
  meta?: string;
};`,
};
