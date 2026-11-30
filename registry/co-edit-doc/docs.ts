import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { CoEditDoc, type CoEditSection } from "@/components/ui/co-edit-doc";

// The agent edits the brief next to the user. Each change it streams becomes a
// suggestion in the paragraph; its caret follows the one it is writing.
export function SharedBrief({ doc, agent }: Props) {
  const [decisions, setDecisions] = useState<Record<string, CoEditDecision>>({});

  const sections: CoEditSection[] = doc.sections.map((s) => ({
    id: s.id,
    label: s.ref, // "§2"
    title: s.title, // "Plans"
    paragraphs: s.paragraphs.map((p) =>
      p.map((run) =>
        run.suggestion
          ? {
              id: run.suggestion.id,
              delete: run.suggestion.before, // "$24"
              insert: run.suggestion.after, // "$20", grows while the agent types
              comment: run.suggestion.reason,
            }
          : run.text,
      ),
    ),
  }));

  return (
    <CoEditDoc
      title={doc.title}
      sections={sections}
      decisions={decisions}
      onDecide={(id, decision) => {
        setDecisions((d) => ({ ...d, [id]: decision }));
        runTool(decision === "accepted" ? "apply_suggestion" : "drop_suggestion", { id });
      }}
      agentCaret={agent.cursor?.suggestionId ?? null}
      agentTyping={agent.isTyping}
      userAvatar={{ name: currentUser.name, src: currentUser.avatarUrl }}
    />
  );
}`,
  props: [
    {
      name: "sections",
      type: "CoEditSection[]",
      required: true,
      description:
        "The document. Each section has a label, a title and paragraphs; a paragraph is a run of plain strings and suggestions.",
    },
    {
      name: "decisions",
      type: "Record<string, CoEditDecision>",
      description:
        'Controlled decisions by suggestion id: "accepted" merges the insertion and drops the deletion, "rejected" does the opposite. Missing ids stay open.',
    },
    {
      name: "defaultDecisions",
      type: "Record<string, CoEditDecision>",
      default: "{}",
      description: "Starting decisions when uncontrolled.",
    },
    {
      name: "onDecide",
      type: "(id: string, decision: CoEditDecision) => void",
      description:
        "Called by Accept and Reject on a margin note, and once per open suggestion by Accept all and Reject all.",
    },
    {
      name: "agentCaret",
      type: "string | null",
      description:
        "Suggestion the agent's labelled caret sits after. Change it and the caret glides there; grow that suggestion's `insert` and it types.",
    },
    {
      name: "agentTyping",
      type: "boolean",
      default: "false",
      description: "Holds the caret solid while the agent types. Otherwise it blinks.",
    },
    {
      name: "agentName",
      type: "string",
      default: '"Agent"',
      description: "On the caret flag, the margin notes and the presence line.",
    },
    {
      name: "userName",
      type: "string",
      default: '"You"',
      description: "First name in the presence line.",
    },
    {
      name: "userAvatar",
      type: "{ name: string; src?: string }",
      description:
        "The user's avatar in the presence line. Defaults to initials of `userName`.",
    },
    {
      name: "agentActivity",
      type: "ReactNode",
      description:
        'Replaces "Agent editing §2", which is built from the section the caret is in.',
    },
    {
      name: "activeId",
      type: "string | null",
      description:
        "Suggestion picked out in the text and the margin, for example the one the agent mentions in chat. Hover does the same.",
    },
    {
      name: "comments",
      type: "boolean",
      default: "true",
      description:
        "Shows the margin notes: beside the text in wide cards, under each paragraph in narrow ones.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "FileText",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Untitled doc"',
      description: "Document title in the header.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type CoEditSuggestion = {
  id: string;
  delete?: string;        // "$24", struck through while open
  insert?: string;        // "$20", tinted while open
  comment?: ReactNode;    // the agent's margin note on why
};

type CoEditSegment = string | CoEditSuggestion;

type CoEditSection = {
  id: string;
  label?: string;         // "§2"
  title: string;          // "Plans"
  paragraphs: CoEditSegment[][];
};

type CoEditDecision = "accepted" | "rejected";

// Also exported: resolveText(segments, decisions) => the paragraph as plain text.`,
};
