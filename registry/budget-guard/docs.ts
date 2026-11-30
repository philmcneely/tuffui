import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { BudgetGuard } from "@/components/ui/budget-guard";

// Workspace settings → Usage. Spend comes from your billing export.
export function SpendCap({ usage, policy }: Props) {
  const [cap, setCap] = useState(policy.cap);
  const [rule, setRule] = useState(policy.onCapHit);
  return (
    <BudgetGuard
      month={usage.month} // "2026-11-01"
      daily={usage.dailySpend} // [38, 72, 81, …] one entry per day so far
      breakdown={[
        { id: "agents", label: "Agents", value: usage.byType.agents },
        { id: "chat", label: "Chat", value: usage.byType.chat },
        { id: "embeddings", label: "Embeddings", value: usage.byType.embeddings },
      ]}
      cap={cap}
      onCapChange={setCap}
      rules={[
        { value: "pause", label: "Pause agents", description: "Agents pause until the 1st." },
        { value: "downgrade", label: "Cheaper model", description: "Requests move to a smaller model." },
        { value: "notify", label: "Notify only", description: "Owners get an alert." },
      ]}
      rule={rule}
      onRuleChange={setRule}
      onSave={(c, r) => savePolicy({ cap: c, onCapHit: r })}
    />
  );
}`,
  props: [
    {
      name: "daily",
      type: "number[]",
      required: true,
      description:
        "Spend per day so far this month, the 1st first. Its length is today: the solid line ends there and the forecast takes over.",
    },
    {
      name: "month",
      type: "string | Date",
      required: true,
      description:
        'Any day in the tracked month, e.g. `"2026-11-01"`. Sets the number of days and the date labels.',
    },
    {
      name: "pace",
      type: "number",
      default: "average of the last 7 days",
      description: "Spend a day from today on, drawn as the dashed forecast.",
    },
    {
      name: "cap",
      type: "number",
      description:
        "Controlled cap. Where the forecast crosses it, the chart marks the day it's hit.",
    },
    {
      name: "defaultCap",
      type: "number",
      default: "the forecast, rounded",
      description: "Starting cap when uncontrolled.",
    },
    {
      name: "onCapChange",
      type: "(cap: number) => void",
      description:
        "Called while the cap line is dragged anywhere along it, or its handle is moved with the arrow keys (Shift or Page Up/Down for bigger steps).",
    },
    {
      name: "maxCap",
      type: "number",
      default: "a round number well above the forecast",
      description:
        "Top of the chart and the highest cap. Fixed, so the axis holds still while dragging.",
    },
    {
      name: "capStep",
      type: "number",
      default: "50",
      description: "The cap snaps to this step when dragged or moved with keys.",
    },
    {
      name: "breakdown",
      type: "SpendCategory[]",
      description: "Spend by type as a thin stacked bar with a legend under the chart.",
    },
    {
      name: "rules",
      type: "BudgetRule[]",
      description:
        "What happens when the cap is hit, as a segmented control. The chosen rule's description shows under it.",
    },
    {
      name: "rule",
      type: "string",
      description: "Controlled rule value.",
    },
    {
      name: "defaultRule",
      type: "string",
      default: "the first rule",
      description: "Starting rule when uncontrolled.",
    },
    {
      name: "onRuleChange",
      type: "(rule: string) => void",
      description: "Called when another rule is picked.",
    },
    {
      name: "onSave",
      type: "(cap: number, rule: string) => void",
      description: "Shows the primary Save button.",
    },
    {
      name: "saving",
      type: "boolean",
      default: "false",
      description: "Spinner on the Save button while the policy is stored.",
    },
    {
      name: "saveLabel",
      type: "string",
      default: '"Save cap"',
      description: "Label of the primary button.",
    },
    {
      name: "title",
      type: "string",
      default: '"Budget guard"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "string",
      default: '"Nov 2026 · resets Dec 1"',
      description: "Secondary line under the title.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "ShieldCheck",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "intro",
      type: "boolean",
      default: "true",
      description: "Draws the spend line in on mount. Skipped with reduced motion.",
    },
    {
      name: "formatMoney",
      type: "(value: number) => string",
      default: '"$1,284"',
      description: "Formats the stats, the header pill and the legend.",
    },
    {
      name: "formatAxis",
      type: "(value: number) => string",
      default: '"$1.5K"',
      description: "Formats the y axis and the value on the cap handle.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type SpendCategory = {
  id: string;
  label: string;          // "Agents"
  value: number;          // spend so far this month
  color?: string;         // any CSS color; defaults to accent shades, then grays
};

type BudgetRule = {
  value: string;          // "pause"
  label: string;          // "Pause agents"
  description?: React.ReactNode;
};`,
};
