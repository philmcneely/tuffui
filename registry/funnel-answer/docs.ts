import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { Flask, PlayCircle } from "@phosphor-icons/react";
import { FunnelAnswer } from "@/components/ui/funnel-answer";

// Rendered by the agent in answer to "where do we lose users?"
export function FunnelReply({ funnel, period, setPeriod }: Props) {
  return (
    <FunnelAnswer
      steps={funnel.steps.map((s) => ({
        id: s.id,
        label: s.name, // "Verified email"
        count: s.users,
        previous: s.usersPreviousPeriod,
        dropoff: s.exitReasons && {
          reasons: s.exitReasons, // [{ id, label, share: 0.46 }, …]
          segments: s.bySegment, // [{ id, label: "Mobile", conversion: 0.24 }]
          note: s.agentNote,
        },
      }))}
      summary={funnel.summary}
      periods={[
        { value: "7d", label: "7 days" },
        { value: "30d", label: "30 days" },
      ]}
      period={period}
      onPeriodChange={setPeriod}
      // Open the costliest drop straight away.
      defaultExpandedId={funnel.worstStepId}
      followUps={[
        { id: "experiment", title: "Draft an experiment", icon: Flask },
        { id: "sessions", title: "Show sessions", icon: PlayCircle },
      ]}
      onFollowUp={(_, prompt) => sendMessage(prompt)}
    />
  );
}`,
  props: [
    {
      name: "steps",
      type: "FunnelStep[]",
      required: true,
      description:
        "Funnel steps in order. Each is a centered bar with its count and change against `previous`; conversion to the next step sits between rows.",
    },
    {
      name: "highlightedId",
      type: "string | null",
      description:
        "Step whose drop to the next step is marked as the biggest. Omitted, it's the step whose conversion fell most against the previous period, or the lowest conversion without one. `null` marks nothing.",
    },
    {
      name: "expandedId",
      type: "string | null",
      description:
        "Controlled open step. An open step shows why people left before the next step: top three reasons as bars, an optional segment split and the agent's note.",
    },
    {
      name: "defaultExpandedId",
      type: "string | null",
      default: "null",
      description: "Starting open step when uncontrolled.",
    },
    {
      name: "onExpandedChange",
      type: "(id: string | null) => void",
      description:
        "Called when a step is clicked or picked with Enter or Space. Clicking the open step closes it. The last step has no drop and doesn't open.",
    },
    {
      name: "periods",
      type: "FunnelPeriod[]",
      description: "Options for the period toggle above the funnel. Two or more show it.",
    },
    {
      name: "period",
      type: "string",
      description:
        "Selected period. Pass the matching `steps`; bars and numbers glide to the new values.",
    },
    {
      name: "onPeriodChange",
      type: "(period: string) => void",
      description: "Called from the period toggle.",
    },
    {
      name: "summary",
      type: "React.ReactNode",
      description: "Agent text above the funnel. Cross-fades when the period changes.",
    },
    {
      name: "followUps",
      type: "PromptSuggestion[]",
      description: 'Follow-up chips under the answer, e.g. "Draft an experiment".',
    },
    {
      name: "onFollowUp",
      type: "(suggestion, prompt: string) => void",
      description: "Called with the chip and the text to send.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "FunnelSimple",
      description: "Header icon, a Phosphor icon.",
    },
    {
      name: "title",
      type: "React.ReactNode",
      default: '"Signup funnel"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "React.ReactNode",
      default: '"48,210 users · 6 steps"',
      description: "Secondary line under the title.",
    },
    {
      name: "chartTitle",
      type: "string",
      default: '"Users per step"',
      description: "Heading above the funnel, also its accessible name.",
    },
    {
      name: "previousLabel",
      type: "string",
      default: '"Previous period"',
      description: "Legend text for the ghost bars.",
    },
    {
      name: "formatCount",
      type: "(count: number) => string",
      default: '"48,210"',
      description: "Formats user counts.",
    },
    {
      name: "scale",
      type: '"sqrt" | "linear"',
      default: '"sqrt"',
      description:
        "Bar width scale. `sqrt` keeps late steps readable when the top of the funnel is far larger; `linear` is literal.",
    },
    {
      name: "intro",
      type: "boolean",
      default: "true",
      description:
        "Rows rise in one after another and bars grow from the center on mount. Skipped with reduced motion.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type FunnelStep = {
  id: string;
  label: string;            // "Verified email"
  count: number;            // users who reached the step
  previous?: number;        // previous period, drawn as a ghost bar
  dropoff?: FunnelDropoff;  // why people left before the next step
};

type FunnelDropoff = {
  reasons: { id: string; label: string; share: number }[];      // top 3 shown
  segments?: { id: string; label: string; conversion: number }[];
  note?: React.ReactNode;
};

type FunnelPeriod = { value: string; label: string };`,
};
