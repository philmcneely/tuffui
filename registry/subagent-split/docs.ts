import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { SubagentSplit } from "@/components/ui/subagent-split";
import { ChartLineUp, Code, MagnifyingGlass, ShieldCheck } from "@phosphor-icons/react";

const roles = {
  research: { role: "Researcher", icon: MagnifyingGlass },
  analyst: { role: "Analyst", icon: ChartLineUp },
  coder: { role: "Coder", icon: Code },
  reviewer: { role: "Reviewer", icon: ShieldCheck },
};

export function LeadRun({ run }: { run: LeadAgentRun }) {
  return (
    <SubagentSplit
      goal={run.goal}
      lanes={run.subagents.map((a) => ({
        id: a.id,
        ...roles[a.kind],
        task: a.task,
        status: a.status, // "queued" | "running" | "needs-input" | "done" | "failed"
        step: a.lastStep,
        progress: a.progress,
        tokens: a.usage.totalTokens,
        elapsedMs: a.elapsedMs,
        question: a.pendingQuestion, // { text, options: ["Prod events", "Mirror"] }
      }))}
      // Each point of the lead's answer lists the subagents it came from.
      points={run.merge.points} // [{ id, text, sources: ["coder", "analyst"] }]
      mergeStatus={run.merge.status}
      onAnswer={(laneId, option) => run.answer(laneId, option)}
      onRerunLane={(laneId) => run.rerun(laneId)}
      onOpenLane={(laneId) => openTranscript(laneId)}
      onAccept={() => run.acceptMerge()}
      onDiscard={() => run.discardMerge()}
    />
  );
}`,
  props: [
    {
      name: "goal",
      type: "ReactNode",
      required: true,
      description:
        "What the lead agent was asked to do. Sits at the top, above the fork.",
    },
    {
      name: "leadLabel",
      type: "string",
      default: '"Lead agent"',
      description: "Label above the goal and in the default subtitle.",
    },
    {
      name: "lanes",
      type: "SubagentLane[]",
      required: true,
      description:
        "One lane per subagent, in order. The left rail forks into each lane; when a lane is done, its report runs down the right rail into the merge.",
    },
    {
      name: "points",
      type: "MergePoint[]",
      default: "[]",
      description:
        "The merged answer. Each point carries a colored mark per source lane. Hovering or focusing a point lights its lanes and dims the rest; hovering a lane lights its points. New points fade in.",
    },
    {
      name: "mergeStatus",
      type: '"waiting" | "merging" | "ready" | "accepted"',
      default: '"waiting"',
      description: "Accept merge is enabled only when `ready`.",
    },
    {
      name: "waitingText",
      type: "ReactNode",
      description:
        'Shown in the merge block before any point arrives. Defaults to "Waiting for 2 of 4 subagents to report back…".',
    },
    {
      name: "highlightedLaneId",
      type: "string | null",
      description:
        "Lane lit from outside, e.g. when a chat message mentions it. Hover takes over.",
    },
    {
      name: "highlightedPointId",
      type: "string | null",
      description: "Point lit from outside. Its source lanes light up with it.",
    },
    {
      name: "onAnswer",
      type: "(laneId: string, option: string) => void",
      description: "Shows the question's options as buttons on a lane in `needs-input`.",
    },
    {
      name: "onRerunLane",
      type: "(laneId: string) => void",
      description:
        "Shows a re-run button on each lane, on hover or focus. Disabled while the lane runs or is queued.",
    },
    {
      name: "onOpenLane",
      type: "(laneId: string) => void",
      description: "Shows an open button on each lane, e.g. to its transcript.",
    },
    {
      name: "onAccept",
      type: "() => void",
      description: "Shows Accept merge, the primary action.",
    },
    {
      name: "onDiscard",
      type: "() => void",
      description: "Shows Discard next to Accept merge.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Subagent split"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: 'Line under the title. Defaults to "Lead agent · 4 subagents".',
    },
    {
      name: "icon",
      type: "Icon",
      default: "GitFork",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "formatTokens",
      type: "(tokens: number) => string",
      description: 'Formats token counts. Defaults to "12.4k".',
    },
    {
      name: "formatElapsed",
      type: "(ms: number) => string",
      description: 'Formats durations. Defaults to "38s" and "1m 04s".',
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type SubagentLane = {
  id: string;
  role: string;          // "Researcher"
  task: string;          // the subtask the lead handed over
  icon?: Icon;           // Phosphor icon in the lane tile
  color?: string;        // any CSS color; defaults to the palette
  status: "queued" | "running" | "needs-input" | "done" | "failed";
  step?: string;         // current or last step
  progress?: number;     // 0–1
  tokens?: number;
  elapsedMs?: number;
  question?: { text: ReactNode; options: string[] }; // while needs-input
};

type MergePoint = {
  id: string;
  text: ReactNode;
  sources: string[];     // lane ids this point came from
};`,
};
