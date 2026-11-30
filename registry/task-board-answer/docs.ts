import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { TaskBoardAnswer, type TaskBoardTask } from "@/components/ui/task-board-answer";

// Rendered by the agent in answer to "break the landing page launch into tasks".
export function TaskPlanAnswer({ plan, streaming }: Props) {
  const [tasks, setTasks] = useState<TaskBoardTask[]>(plan.tasks);
  const [status, setStatus] = useState<TaskBoardStatus>("ready");

  return (
    <TaskBoardAnswer
      title="Landing page launch"
      tasks={tasks} // { id, title, column: "todo", assignee, due: "2026-11-18", estimate: 2, label: "Copy" }
      onTasksChange={setTasks} // drags, Shift + arrow moves and renames
      status={streaming ? "streaming" : status}
      expectedCount={plan.expected}
      projectName="Website · Q4 launch"
      projectHref={plan.projectUrl}
      onRegenerate={() => sendFollowUp("Try a different breakdown")}
      onCreate={async (tasks) => {
        setStatus("creating");
        await runTool("create_tasks", { project: plan.projectId, tasks });
        setStatus("created");
      }}
    />
  );
}`,
  props: [
    {
      name: "tasks",
      type: "TaskBoardTask[]",
      required: true,
      description:
        "Every card, in board order. Each column shows its cards in the order they appear in the list. Append while streaming and new cards fade up.",
    },
    {
      name: "onTasksChange",
      type: "(tasks: TaskBoardTask[]) => void",
      description:
        "Called with the whole list after a card is dragged, moved with Shift + arrows, or renamed. Without it the board is read-only.",
    },
    {
      name: "columns",
      type: "TaskBoardColumn[]",
      default: "Todo · Doing · Done",
      description: "Columns left to right. Each has an id, a title and an optional icon.",
    },
    {
      name: "status",
      type: '"streaming" | "ready" | "creating" | "created"',
      default: '"ready"',
      description:
        "Streaming shows a count and disables the actions. Ready allows dragging and renaming. Creating spins the primary button. Created swaps the actions for a confirmation.",
    },
    {
      name: "expectedCount",
      type: "number",
      description: 'Total cards expected, for "4 of 9" in the header while streaming.',
    },
    {
      name: "summary",
      type: "ReactNode",
      description: "Agent line above the board. Defaults to a count of tasks and owners.",
    },
    {
      name: "streamingText",
      type: "ReactNode",
      default: '"Breaking it down into tasks…"',
      description: "Shown in place of the summary while streaming.",
    },
    {
      name: "onCreate",
      type: "(tasks: TaskBoardTask[]) => void",
      description: 'Shows the primary "Create N tasks" button. Gets the edited list.',
    },
    {
      name: "onRegenerate",
      type: "() => void",
      description: 'Shows "Regenerate".',
    },
    {
      name: "projectName",
      type: "string",
      default: '"the project"',
      description: 'Named in the confirmation: "9 tasks created in …".',
    },
    {
      name: "projectHref",
      type: "string",
      description: 'Makes "Open in project" a link.',
    },
    {
      name: "onOpenProject",
      type: "() => void",
      description: 'Called by "Open in project" when there is no `projectHref`.',
    },
    {
      name: "liftedId",
      type: "string | null",
      description:
        "A card shown picked up: raised and tilted. For an agent or a script moving cards; set its column while lifted and it glides there.",
    },
    {
      name: "editingId",
      type: "string | null",
      description:
        "A card shown with its title in an edit field, driven from outside. Update its title in `tasks` to type into it.",
    },
    {
      name: "labelColors",
      type: "Record<string, string>",
      description:
        "CSS colours by label name. Labels not listed get a tint derived from their name.",
    },
    {
      name: "formatDue",
      type: "(iso: string) => string",
      default: '"Nov 18"',
      description: "Due date on each card.",
    },
    {
      name: "formatEstimate",
      type: "(hours: number) => string",
      default: '"3h", "30m"',
      description: "Estimate on each card and the total in the subtitle.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "Kanban",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Task plan"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: 'Line under the title. Defaults to "9 tasks · 3 people · 26h".',
    },
    {
      name: "intro",
      type: "boolean",
      default: "true",
      description: "Cards fade up as they arrive. Skipped with reduced motion.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type TaskBoardTask = {
  id: string;
  title: string;          // "Write hero headline and subhead"
  column: string;         // "todo"
  assignee?: { name: string; src?: string };
  due?: string;           // "2026-11-18"
  estimate?: number;      // hours, 2
  label?: string;         // "Copy"
};

type TaskBoardColumn = {
  id: string;             // "doing"
  title: string;          // "Doing"
  icon?: Icon;
  iconClassName?: string; // "text-warning"
};

// Keyboard: Enter or F2 renames a focused card, Shift + ←/→ moves it between
// columns, Shift + ↑/↓ reorders it.
// Also exported: moveTask(tasks, id, column, index) and defaultTaskColumns.`,
};
