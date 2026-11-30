import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { GuardrailCheck } from "@/components/ui/guardrail-check";

export function OutputGate({ scan, onResolve }: Props) {
  return (
    <GuardrailCheck
      content={scan.text}
      findings={scan.findings}
      checks={scan.checks}
      subtitle="billing-agent · before reply delivery"
      onDecision={(decision) => onResolve(decision)}
    />
  );
}`,
  props: [
    {
      name: "content",
      type: "string",
      required: true,
      description: "The prompt, tool payload or assistant response being scanned.",
    },
    {
      name: "findings",
      type: "GuardrailFinding[]",
      required: true,
      description:
        "Flagged character ranges inside `content`, each with a severity and redaction replacement.",
    },
    {
      name: "checks",
      type: "GuardrailRuleCheck[]",
      required: true,
      description: "Policy checks executed on the payload, with status and latency.",
    },
    {
      name: "status",
      type: '"scanning" | "passed" | "flagged" | "blocked"',
      description:
        "Overall gate status. Derived automatically from `checks` when omitted.",
    },
    {
      name: "direction",
      type: '"input" | "output"',
      default: '"output"',
      description: "Labels the preview as a prompt payload or assistant output.",
    },
    {
      name: "view",
      type: '"redacted" | "original"',
      description: "Controlled preview mode.",
    },
    {
      name: "defaultView",
      type: '"redacted" | "original"',
      default: '"redacted"',
      description: "Starting preview mode when uncontrolled.",
    },
    {
      name: "onViewChange",
      type: '(view: "redacted" | "original") => void',
      description: "Called when the user toggles between Redacted and Original.",
    },
    {
      name: "decision",
      type: '"allowed_redacted" | "allowed_original" | "blocked" | null',
      description: "Controlled resolution state after the user acts.",
    },
    {
      name: "onDecision",
      type: "(decision: GuardrailDecision | null) => void",
      description:
        "Called when the user allows redacted, allows original, blocks, or clicks Undo.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Guardrail check"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: "Secondary line under the title, e.g. agent name and stage.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the outer Shell.",
    },
  ],
  types: `type GuardrailFinding = {
  id: string;
  ruleId: string;
  label: string;
  severity: "warning" | "critical";
  start: number;
  end: number;
  replacement: string;
  reason?: string;
  confidence?: number;
};

type GuardrailRuleCheck = {
  id: string;
  name: string;
  status: "checking" | "passed" | "flagged" | "blocked";
  latencyMs?: number;
  detail?: string;
};`,
};
