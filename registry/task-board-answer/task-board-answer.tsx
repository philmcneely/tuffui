// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowClockwise,
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  Circle,
  CircleHalf,
  Kanban,
  Plus,
  Sparkle,
  type Icon,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Avatar, tintFor } from "@/components/ui/agent-avatar";
import { Spinner } from "@/components/ui/loader";
import { RollingNumber } from "@/components/ui/rolling-number";
import { StatusPill } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { EASE_IN_OUT, EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type TaskBoardColumn = {
  id: string;
  title: string;
  /** Phosphor icon left of the title. */
  icon?: Icon;
  /** Tints the icon, e.g. `"text-positive"` for Done. */
  iconClassName?: string;
};

export type TaskBoardTask = {
  id: string;
  title: string;
  /** Id of the column the card sits in. */
  column: string;
  assignee?: { name: string; src?: string };
  /** ISO date, e.g. "2026-11-18". Shown as "Nov 18". */
  due?: string;
  /** Hours of work, e.g. 3 or 0.5. */
  estimate?: number;
  /** Short tag, e.g. "Design". Its tint comes from `labelColors` or the name. */
  label?: string;
};

export type TaskBoardStatus = "streaming" | "ready" | "creating" | "created";

export type TaskBoardAnswerLabels = {
  movedTo: (title: string, column: string) => string;
  positionInColumn: (title: string, pos: number, total: number, column: string) => string;
  reorderedIn: (title: string, column: string) => string;
  renamedTo: (text: string) => string;
  subtitle: (tasks: number, people: number, hoursFormatted: string | null) => string;
  ofExpected: (expected: number) => string;
  created: string;
  tasksUnit: (count: number) => string;
  streamingText: string;
  defaultSummary: (tasks: number, people: number) => string;
  columnAria: (title: string, count: number) => string;
  dropHere: string;
  createdInPrefix: (count: number) => string;
  openInProject: string;
  keyboardHint: string;
  regenerate: string;
  createButtonPrefix: string;
  createButtonAria: (count: number) => string;
  dueMeta: (formatted: string) => string;
  draggableTaskRole: string;
  taskTitleAria: string;
};

const plural = (n: number, word: string, many = `${word}s`) =>
  `${n} ${n === 1 ? word : many}`;

const defaultLabels: TaskBoardAnswerLabels = {
  movedTo: (title, column) => `${title} moved to ${column}.`,
  positionInColumn: (title, pos, total, column) =>
    `${title}, position ${pos} of ${total} in ${column}.`,
  reorderedIn: (title, column) => `${title} reordered in ${column}.`,
  renamedTo: (text) => `Renamed to ${text}.`,
  subtitle: (tasks, people, hoursFormatted) =>
    `${plural(tasks, "task")}${people ? ` · ${plural(people, "person", "people")}` : ""}${
      hoursFormatted ? ` · ${hoursFormatted}` : ""
    }`,
  ofExpected: (expected) => ` of ${expected}`,
  created: "Created",
  tasksUnit: (n) => (n === 1 ? "task" : "tasks"),
  streamingText: "Breaking it down into tasks…",
  defaultSummary: (tasks, people) =>
    `${plural(tasks, "task")} across ${plural(people, "owner")}. Drag a card to re-plan it, click a title to rename it.`,
  columnAria: (title, count) => `${title}, ${plural(count, "task")}`,
  dropHere: "Drop here",
  createdInPrefix: (count) => `${plural(count, "task")} created in `,
  openInProject: "Open in project",
  keyboardHint: "Shift + arrows move a focused card",
  regenerate: "Regenerate",
  createButtonPrefix: "Create",
  createButtonAria: (count) => `Create ${plural(count, "task")}`,
  dueMeta: (formatted) => `due ${formatted}`,
  draggableTaskRole: "Draggable task",
  taskTitleAria: "Task title",
};

export type TaskBoardAnswerProps = {
  /** Every card, in board order: each column shows its cards in the order they appear here. */
  tasks: TaskBoardTask[];
  columns?: TaskBoardColumn[];
  /** Called with the whole list after a drag, a keyboard move or a rename. */
  onTasksChange?: (tasks: TaskBoardTask[]) => void;
  /**
   * `streaming` while cards arrive, `ready` to edit and create, `creating`
   * while the tool runs, `created` for the confirmation.
   */
  status?: TaskBoardStatus;
  /** Agent line above the board. */
  summary?: React.ReactNode;
  /** Shown in place of the summary while streaming. */
  streamingText?: React.ReactNode;
  /** Total cards expected, for "4 of 9" while streaming. */
  expectedCount?: number;
  onCreate?: (tasks: TaskBoardTask[]) => void;
  onRegenerate?: () => void;
  /** Project the tasks land in, named in the confirmation. */
  projectName?: string;
  /** Link for "Open in project". Rendered as an anchor when set. */
  projectHref?: string;
  /** Called by "Open in project" when there is no `projectHref`. */
  onOpenProject?: () => void;
  /** Card lifted by the agent or a script, as if picked up. */
  liftedId?: string | null;
  /** Card whose title is being edited from outside, e.g. by the agent. */
  editingId?: string | null;
  /** CSS colours by label name. Unlisted labels get a tint from their name. */
  labelColors?: Record<string, string>;
  formatDue?: (iso: string) => string;
  formatEstimate?: (hours: number) => string;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Cards fade up as they arrive. Skipped with reduced motion. */
  intro?: boolean;
  /** Override UI strings for localization. */
  labels?: Partial<TaskBoardAnswerLabels>;
  className?: string;
};

export const defaultTaskColumns: TaskBoardColumn[] = [
  { id: "todo", title: "Todo", icon: Circle },
  { id: "doing", title: "Doing", icon: CircleHalf, iconClassName: "text-warning" },
  { id: "done", title: "Done", icon: CheckCircle, iconClassName: "text-positive" },
];

const defaultDue = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const defaultEstimate = (h: number) =>
  h < 1 ? `${Math.round(h * 60)}m` : `${+h.toFixed(1)}h`;

/** Moves `id` into `column` at `index` among that column's other cards. */
export function moveTask(
  tasks: TaskBoardTask[],
  id: string,
  column: string,
  index: number,
): TaskBoardTask[] {
  const task = tasks.find((t) => t.id === id);
  if (!task) return tasks;
  const rest = tasks.filter((t) => t.id !== id);
  const inColumn = rest.filter((t) => t.column === column);
  const moved = { ...task, column };
  if (index >= inColumn.length) {
    const last = inColumn[inColumn.length - 1];
    if (!last) return [...rest, moved];
    const at = rest.indexOf(last) + 1;
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
  }
  const at = rest.indexOf(inColumn[Math.max(0, index)]);
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/**
 * An agent's answer to "break this into tasks": a compact three-column board
 * whose cards stream in, can be dragged between columns and renamed in place,
 * then created in a project with one click.
 */
export function TaskBoardAnswer({
  tasks,
  columns = defaultTaskColumns,
  onTasksChange,
  status = "ready",
  summary,
  streamingText,
  expectedCount,
  onCreate,
  onRegenerate,
  projectName = "the project",
  projectHref,
  onOpenProject,
  liftedId = null,
  editingId = null,
  labelColors,
  formatDue = defaultDue,
  formatEstimate = defaultEstimate,
  icon = Kanban,
  title = "Task plan",
  subtitle,
  intro = true,
  labels: labelOverrides,
  className,
}: TaskBoardAnswerProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId();
  const streaming = status === "streaming";
  const created = status === "created";
  const editable = status === "ready";

  const cardRefs = useRef(new Map<string, HTMLElement>());
  const columnRefs = useRef(new Map<string, HTMLElement>());

  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);
  const draggedRef = useRef(false);

  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [announcement, setAnnouncement] = useState("");

  const commit = (next: TaskBoardTask[], message?: string) => {
    onTasksChange?.(next);
    if (message) setAnnouncement(message);
  };

  const columnAt = (x: number, y: number) => {
    for (const [id, el] of columnRefs.current) {
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return id;
    }
    return null;
  };

  const indexAt = (column: string, y: number, skip: string) => {
    const cards = tasks.filter((t) => t.column === column && t.id !== skip);
    let i = 0;
    for (const t of cards) {
      const r = cardRefs.current.get(t.id)?.getBoundingClientRect();
      if (r && y > r.top + r.height / 2) i++;
    }
    return i;
  };

  const columnName = (id: string) => columns.find((c) => c.id === id)?.title ?? id;

  const moveBy = (task: TaskBoardTask, dc: number, di: number) => {
    const ci = columns.findIndex((c) => c.id === task.column);
    const inCol = tasks.filter((t) => t.column === task.column);
    const pos = inCol.findIndex((t) => t.id === task.id);
    if (dc) {
      const to = columns[ci + dc];
      if (!to) return;
      const len = tasks.filter((t) => t.column === to.id).length;
      commit(
        moveTask(tasks, task.id, to.id, Math.min(pos, len)),
        labels.movedTo(task.title, to.title),
      );
    } else {
      const to = pos + di;
      if (to < 0 || to >= inCol.length) return;
      commit(
        moveTask(tasks, task.id, task.column, to),
        labels.positionInColumn(
          task.title,
          to + 1,
          inCol.length,
          columnName(task.column),
        ),
      );
    }
    requestAnimationFrame(() => cardRefs.current.get(task.id)?.focus());
  };

  const startEdit = (task: TaskBoardTask) => {
    if (!editable) return;
    setDraft(task.title);
    setEditId(task.id);
  };
  const finishEdit = (save: boolean) => {
    const id = editId;
    if (!id) return;
    const text = draft.trim();
    const task = tasks.find((t) => t.id === id);
    if (save && task && text && text !== task.title) {
      commit(
        tasks.map((t) => (t.id === id ? { ...t, title: text } : t)),
        labels.renamedTo(text),
      );
    }
    setEditId(null);
    requestAnimationFrame(() => cardRefs.current.get(id)?.focus());
  };

  const totalHours = tasks.reduce((a, t) => a + (t.estimate ?? 0), 0);
  const people = new Set(tasks.map((t) => t.assignee?.name).filter(Boolean)).size;
  const animateIn = intro && !reduce;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-3xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={
            subtitle ??
            labels.subtitle(
              tasks.length,
              people,
              totalHours ? formatEstimate(totalHours) : null,
            )
          }
          aside={
            streaming ? (
              <StatusPill size="sm" className="font-mono tabular-nums">
                <Spinner className="size-3" />
                <RollingNumber value={tasks.length} />
                {expectedCount ? labels.ofExpected(expectedCount) : ""}
              </StatusPill>
            ) : created ? (
              <StatusPill tone="positive" size="sm" icon={CheckCircle}>
                {labels.created}
              </StatusPill>
            ) : (
              <StatusPill tone="brand" size="sm" className="font-mono tabular-nums">
                <RollingNumber value={tasks.length} /> {labels.tasksUnit(tasks.length)}
              </StatusPill>
            )
          }
        />

        <Panel className="p-3 @lg:p-4">
          <div className="mb-3 flex min-h-5 items-start gap-2 px-0.5 text-[0.8125rem]">
            <Sparkle
              weight="fill"
              aria-hidden="true"
              className={cn(
                "mt-0.5 size-4 shrink-0 transition-colors duration-200",
                streaming ? "text-muted-foreground" : "text-brand",
              )}
            />
            <div aria-live="polite" className="relative min-w-0 flex-1">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={streaming ? "streaming" : "summary"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: enter }}
                  exit={{ opacity: 0, y: -6, transition: exit }}
                  className={cn("text-pretty", streaming && "text-muted-foreground")}
                >
                  {streaming
                    ? (streamingText ?? labels.streamingText)
                    : (summary ?? labels.defaultSummary(tasks.length, people))}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <LayoutGroup id={uid}>
            <div className="grid gap-1.5 @xl:grid-cols-3">
              {columns.map((col) => {
                const cards = tasks.filter((t) => t.column === col.id);
                const ColIcon = col.icon;
                const over = overColumn === col.id && dragId !== null;
                return (
                  <section
                    key={col.id}
                    ref={(el) => {
                      if (el) columnRefs.current.set(col.id, el);
                      else columnRefs.current.delete(col.id);
                    }}
                    aria-label={labels.columnAria(col.title, cards.length)}
                    className={cn(
                      "flex min-w-0 flex-col rounded-xl p-1.5 transition-colors duration-150",
                      over ? "bg-brand/[0.08]" : "bg-foreground/[0.03]",
                    )}
                  >
                    <header className="flex h-7 items-center gap-1.5 px-1.5">
                      {ColIcon && (
                        <ColIcon
                          weight="bold"
                          aria-hidden="true"
                          className={cn(
                            "size-3.5 text-muted-foreground",
                            col.iconClassName,
                          )}
                        />
                      )}
                      <h4 className="text-xs font-medium">{col.title}</h4>
                      <span
                        dir="ltr"
                        className="font-mono text-[0.6875rem] text-muted-foreground tabular-nums"
                      >
                        <RollingNumber value={cards.length} />
                      </span>
                    </header>
                    <ul className="flex min-h-12 flex-1 flex-col gap-1">
                      <AnimatePresence initial={false}>
                        {cards.map((task) => (
                          <Card
                            key={task.id}
                            uid={uid}
                            task={task}
                            animateIn={animateIn}
                            editable={editable}
                            lifted={liftedId === task.id || dragId === task.id}
                            dragging={dragId === task.id}
                            editing={editId === task.id || editingId === task.id}
                            local={editId === task.id}
                            draft={editId === task.id ? draft : task.title}
                            onDraft={setDraft}
                            onFinishEdit={finishEdit}
                            labelColor={
                              task.label
                                ? (labelColors?.[task.label] ?? tintFor(task.label))
                                : undefined
                            }
                            formatDue={formatDue}
                            formatEstimate={formatEstimate}
                            labels={labels}
                            refCallback={(el) => {
                              if (el) cardRefs.current.set(task.id, el);
                              else cardRefs.current.delete(task.id);
                            }}
                            onTitleClick={() => {
                              if (draggedRef.current) return;
                              startEdit(task);
                            }}
                            onKeyDown={(e) => {
                              if (!editable || e.target !== e.currentTarget) return;
                              if (e.key === "Enter" || e.key === "F2") {
                                e.preventDefault();
                                startEdit(task);
                                return;
                              }
                              if (!e.shiftKey && !e.altKey) return;
                              const rtl =
                                getComputedStyle(e.currentTarget).direction === "rtl";
                              const hDir = rtl ? -1 : 1;
                              const moves: Record<string, [number, number]> = {
                                ArrowLeft: [-hDir, 0],
                                ArrowRight: [hDir, 0],
                                ArrowUp: [0, -1],
                                ArrowDown: [0, 1],
                              };
                              const m = moves[e.key];
                              if (!m) return;
                              e.preventDefault();
                              moveBy(task, m[0], m[1]);
                            }}
                            onDragStart={() => {
                              draggedRef.current = true;
                              setDragId(task.id);
                              setOverColumn(task.column);
                            }}
                            onDrag={(x, y) => {
                              const c = columnAt(x, y);
                              if (c !== overColumn) setOverColumn(c);
                            }}
                            onDragEnd={(x, y) => {
                              const c = columnAt(x, y);
                              setDragId(null);
                              setOverColumn(null);
                              setTimeout(() => (draggedRef.current = false), 0);
                              if (!c) return;
                              const i = indexAt(c, y, task.id);
                              const next = moveTask(tasks, task.id, c, i);
                              if (next.some((t, k) => t !== tasks[k]))
                                commit(
                                  next,
                                  c === task.column
                                    ? labels.reorderedIn(task.title, columnName(c))
                                    : labels.movedTo(task.title, columnName(c)),
                                );
                            }}
                          />
                        ))}
                      </AnimatePresence>
                      {!cards.length && (
                        <li
                          aria-hidden="true"
                          className="flex h-12 items-center justify-center rounded-lg text-[0.6875rem] text-muted-foreground/70"
                        >
                          {streaming ? "" : labels.dropHere}
                        </li>
                      )}
                    </ul>
                  </section>
                );
              })}
            </div>
          </LayoutGroup>
          <p className="sr-only" aria-live="polite">
            {announcement}
          </p>
        </Panel>

        <div className="relative min-h-11 pt-1.5">
          <AnimatePresence mode="popLayout" initial={false}>
            {created ? (
              <motion.div
                key="created"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={{ opacity: 0, transition: exit }}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2.5 py-1.5 text-[0.8125rem]"
              >
                <CheckCircle
                  weight="fill"
                  aria-hidden="true"
                  className="size-4 shrink-0 text-positive"
                />
                <p className="min-w-0 flex-1">
                  {labels.createdInPrefix(tasks.length)}
                  <span className="font-medium">{projectName}</span>
                </p>
                {(projectHref || onOpenProject) &&
                  (projectHref ? (
                    <a
                      href={projectHref}
                      className="inline-flex items-center gap-1 rounded-md font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:underline"
                    >
                      {labels.openInProject}
                      <ArrowUpRight
                        weight="bold"
                        aria-hidden="true"
                        className="size-3.5 rtl:-scale-x-100"
                      />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenProject}
                      className="inline-flex items-center gap-1 rounded-md font-medium text-brand underline-offset-4 outline-none hover:underline focus-visible:underline"
                    >
                      {labels.openInProject}
                      <ArrowUpRight
                        weight="bold"
                        aria-hidden="true"
                        className="size-3.5 rtl:-scale-x-100"
                      />
                    </button>
                  ))}
              </motion.div>
            ) : (
              <motion.div
                key="actions"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={{ opacity: 0, transition: exit }}
                className="flex flex-wrap items-center justify-end gap-2 px-1 pb-0.5"
              >
                <p className="me-auto ps-1.5 text-xs text-muted-foreground @max-lg:hidden">
                  {labels.keyboardHint}
                </p>
                {onRegenerate && (
                  <Button
                    variant="quiet"
                    icon={ArrowClockwise}
                    iconWeight="bold"
                    disabled={streaming || status === "creating"}
                    onClick={onRegenerate}
                  >
                    {labels.regenerate}
                  </Button>
                )}
                {onCreate && (
                  <Button
                    variant="primary"
                    icon={Plus}
                    iconWeight="bold"
                    loading={status === "creating"}
                    disabled={streaming || !tasks.length}
                    onClick={() => onCreate(tasks)}
                    aria-label={labels.createButtonAria(tasks.length)}
                    className="@max-sm:flex-1"
                  >
                    {labels.createButtonPrefix}
                    <RollingNumber value={tasks.length} />
                    {labels.tasksUnit(tasks.length)}
                  </Button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Shell>
    </MotionConfig>
  );
}

function Card({
  uid,
  task,
  animateIn,
  editable,
  lifted,
  dragging,
  editing,
  local,
  draft,
  onDraft,
  onFinishEdit,
  labelColor,
  formatDue,
  formatEstimate,
  labels,
  refCallback,
  onTitleClick,
  onKeyDown,
  onDragStart,
  onDrag,
  onDragEnd,
}: {
  uid: string;
  task: TaskBoardTask;
  animateIn: boolean;
  editable: boolean;
  lifted: boolean;
  dragging: boolean;
  editing: boolean;
  /** Edited here, not driven from outside. */
  local: boolean;
  draft: string;
  onDraft: (v: string) => void;
  onFinishEdit: (save: boolean) => void;
  labelColor?: string;
  formatDue: (iso: string) => string;
  formatEstimate: (h: number) => string;
  labels: TaskBoardAnswerLabels;
  refCallback: (el: HTMLElement | null) => void;
  onTitleClick: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
  onDragStart: () => void;
  onDrag: (x: number, y: number) => void;
  onDragEnd: (x: number, y: number) => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!local) return;
    const el = input.current;
    if (!el) return;
    el.focus();
    el.select();
  }, [local]);

  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft, editing]);

  const meta = [
    task.due && labels.dueMeta(formatDue(task.due)),
    task.estimate !== undefined && formatEstimate(task.estimate),
    task.assignee && task.assignee.name,
    task.label,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <motion.li
      ref={refCallback}
      layoutId={`${uid}-${task.id}`}
      tabIndex={0}
      aria-label={`${task.title}. ${meta}.`}
      aria-roledescription={labels.draggableTaskRole}
      onKeyDown={onKeyDown}
      initial={animateIn ? { opacity: 0, y: 10 } : false}
      animate={{
        opacity: 1,
        y: 0,
        scale: lifted ? 1.03 : 1,
        rotate: lifted ? -1.2 : 0,
      }}
      exit={{ opacity: 0, transition: exit }}
      transition={{
        default: { duration: 0.24, ease: EASE_OUT },
        layout: { duration: 0.42, ease: EASE_IN_OUT },
      }}
      drag={editable && !editing}
      dragSnapToOrigin
      dragElastic={0.9}
      dragMomentum={false}
      onDragStart={onDragStart}
      onDrag={(e) => {
        const p = e as PointerEvent;
        onDrag(p.clientX, p.clientY);
      }}
      onDragEnd={(e) => {
        const p = e as PointerEvent;
        onDragEnd(p.clientX, p.clientY);
      }}
      style={{ zIndex: lifted ? 20 : 1, position: "relative" }}
      className={cn(
        "group rounded-lg px-2.5 pt-2 pb-2 transition-colors duration-150 outline-none focus-visible:bg-surface-raised",
        lifted ? "bg-surface-raised" : "bg-foreground/[0.06] hover:bg-foreground/[0.08]",
        editable && !editing && "cursor-grab",
        dragging && "cursor-grabbing",
      )}
    >
      {editing ? (
        <textarea
          ref={input}
          rows={1}
          value={draft}
          readOnly={!local}
          aria-label={labels.taskTitleAria}
          onChange={(e) => onDraft(e.target.value.replace(/\n/g, ""))}
          onBlur={() => local && onFinishEdit(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onFinishEdit(true);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onFinishEdit(false);
            }
          }}
          className="-mx-1 -my-0.5 block w-[calc(100%+0.5rem)] resize-none overflow-hidden rounded-md bg-foreground/[0.07] px-1 py-0.5 text-[0.8125rem] leading-snug caret-brand outline-none"
        />
      ) : (
        <p
          onClick={onTitleClick}
          className={cn(
            "line-clamp-2 text-[0.8125rem] leading-snug text-pretty",
            editable && "cursor-text",
          )}
        >
          {task.title}
        </p>
      )}
      <div className="mt-2 flex items-center gap-2 text-[0.6875rem] text-muted-foreground">
        {task.label && (
          <span
            className="inline-flex h-[1.125rem] min-w-0 items-center truncate rounded-[5px] px-1.5 font-medium"
            style={{
              color: labelColor,
              background: `color-mix(in oklab, ${labelColor} 16%, transparent)`,
            }}
          >
            {task.label}
          </span>
        )}
        <span className="flex-1" />
        {task.due && (
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
            <CalendarBlank weight="bold" aria-hidden="true" className="size-3" />
            {formatDue(task.due)}
          </span>
        )}
        {task.estimate !== undefined && (
          <span dir="ltr" className="shrink-0 font-mono tabular-nums">
            {formatEstimate(task.estimate)}
          </span>
        )}
        {task.assignee && (
          <Avatar
            name={task.assignee.name}
            src={task.assignee.src}
            size="xs"
            className="shrink-0"
          />
        )}
      </div>
    </motion.li>
  );
}
