import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { BumpRankings } from "@/components/ui/bump-rankings";

export function ModelRankings({ columns, models }: Props) {
  return (
    <BumpRankings
      title="Model bump rankings"
      subtitle="Rank changes across five eval suites"
      columns={columns}
      series={models}
    />
  );
}`,
  props: [
    {
      name: "columns",
      type: "string[]",
      required: true,
      description:
        "Ordered column headers along the X-axis (eval suites, releases or weeks).",
    },
    {
      name: "series",
      type: "BumpSeries[]",
      required: true,
      description: "Entities to compare, each with one numeric score per column.",
    },
    {
      name: "mode",
      type: '"rank" | "score"',
      description:
        "Controlled Y-axis mode: evenly spaced rank lanes or true numeric score.",
    },
    {
      name: "defaultMode",
      type: '"rank" | "score"',
      default: '"rank"',
      description: "Initial Y-axis mode when uncontrolled.",
    },
    {
      name: "onModeChange",
      type: '(mode: "rank" | "score") => void',
      description: "Called when the user toggles between Rank and Score.",
    },
    {
      name: "formatValue",
      type: "(value: number) => string",
      description: "Formats node pills and average score in the summary strip.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Bump rankings"',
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
  types: `type BumpSeries = {
  id: string;
  label: string;
  values: number[];   // one score per column, higher ranks better
  color?: string;
};`,
};
