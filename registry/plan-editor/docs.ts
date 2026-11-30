import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { PlanEditor, type PlanStep } from "@/components/ui/plan-editor";

export function PlanBeforeRun({ proposal }: { proposal: AgentPlan }) {
  const [steps, setSteps] = useState<PlanStep[]>(
    proposal.steps.map((s) => ({
      id: s.id,
      text: s.title,
      mode: s.needsApproval ? "ask" : "auto",
      estimate: { seconds: s.estSeconds, tokens: s.estTokens },
    })),
  );
  const run = useAgentRun(); // streams step status, tool calls and usage

  return (
    <PlanEditor
      title="Plan · Stripe webhooks to v2"
      note="Here's how I'd move the webhooks to v2. Switch off or reorder anything before I start."
      // While running, merge live status into the same rows.
      steps={run.active ? run.merge(steps) : steps}
      onStepsChange={setSteps}
      phase={run.done ? "done" : run.active ? "running" : "editing"}
      onRun={(enabled) => run.start(enabled)} // only steps that are on, in order
      onStop={() => run.stop()}
      onApprove={(id) => run.approve(id)}
      onSkip={(id) => run.skip(id)}
    />
  );
}`,
  props: [
    {
      name: "steps",
      type: "PlanStep[]",
      description:
        "Controlled steps, in order. While running, set each step's `status`, `tools`, `elapsedMs` and `tokens`.",
    },
    {
      name: "defaultSteps",
      type: "PlanStep[]",
      default: "[]",
      description: "Starting steps when uncontrolled.",
    },
    {
      name: "onStepsChange",
      type: "(steps: PlanStep[]) => void",
      description:
        "Called on every edit: a step switched on or off, dragged or moved with the arrow keys on its handle, its text edited, its mode changed, or a step added.",
    },
    {
      name: "phase",
      type: '"editing" | "running" | "done"',
      default: '"editing"',
      description:
        "The same rows morph between phases: handles and checkboxes become step numbers and status, the mode toggle a label, and the running step opens its tool calls.",
    },
    {
      name: "onRun",
      type: "(steps: PlanStep[]) => void",
      description:
        "Shows Run plan, the primary action. Gets only the steps that are on, in order. Disabled while a step's text is being edited.",
    },
    {
      name: "onStop",
      type: "() => void",
      description: "Shows Stop while running.",
    },
    {
      name: "onApprove",
      type: "(stepId: string) => void",
      description:
        "Shows Approve on a step whose status is `waiting`, e.g. an Ask first step.",
    },
    {
      name: "onSkip",
      type: "(stepId: string) => void",
      description: "Shows Skip next to Approve.",
    },
    {
      name: "note",
      type: "ReactNode",
      description:
        "The agent's line above the steps. A new string slides in and is announced.",
    },
    {
      name: "newStepEstimate",
      type: "{ seconds: number; tokens: number }",
      default: "{ seconds: 20, tokens: 2000 }",
      description:
        "Estimate for a step added with Add step. A new step opens for typing; left empty, it goes away.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Plan"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: "Line under the title.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "ListChecks",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "formatEstimate",
      type: "(seconds: number) => string",
      description: 'Formats estimates. Defaults to "~25s" and "~2 min".',
    },
    {
      name: "formatElapsed",
      type: "(ms: number) => string",
      description: 'Formats actual time while running. Defaults to "38s" and "1m 04s".',
    },
    {
      name: "formatTokens",
      type: "(tokens: number) => string",
      description: 'Formats token counts. Defaults to "3.4k".',
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type PlanStep = {
  id: string;
  text: string;
  enabled?: boolean;              // off: out of the totals, skipped on run
  mode?: "auto" | "ask";          // ask: waits for approval before the step
  estimate: { seconds: number; tokens: number };
  status?: "pending" | "running" | "waiting" | "done" | "failed";
  tools?: PlanToolCall[];         // nested under the step while it runs
  elapsedMs?: number;             // actuals while running and after
  tokens?: number;
};

type PlanToolCall = {
  id: string;
  name: string;                   // "read_file"
  detail?: string;                // "services/billing/webhooks.ts"
  status: "running" | "done" | "failed";
  durationMs?: number;
};`,
};
