"use client";

import { CheckCircle, Circle, CircleHalf } from "@phosphor-icons/react";
import type { DemoLocale } from "@/components/docs/demo";
import { useMockRun, wait, type MockStep } from "@/registry/use-mock-run/use-mock-run";
import {
  TaskBoardAnswer,
  moveTask,
  type TaskBoardAnswerLabels,
  type TaskBoardColumn,
  type TaskBoardStatus,
  type TaskBoardTask,
} from "./task-board-answer";

const ltr = (text: string) => `\u2066${text}\u2069`;

const MAYA = { name: "Maya Chen" };
const LEO = { name: "Leo Park" };
const PRIYA = { name: "Priya Nair" };

type LocalePack = {
  title: string;
  streamingText: string;
  summary: string;
  projectName: string;
  columns: TaskBoardColumn[];
  tasks: TaskBoardTask[];
  labelColors: Record<string, string>;
  renameFrom: string;
  renameKeep: string;
  renameTo: string;
  dateLocale: string;
  labels?: Partial<TaskBoardAnswerLabels>;
};

const copy: Record<DemoLocale, LocalePack> = {
  en: {
    title: "Landing page launch",
    streamingText: "Splitting the launch into design, copy and build work…",
    summary:
      "9 tasks over the next two weeks, owned by design, eng and marketing. Drag a card to re-plan it, or click a title to rename it.",
    projectName: "Website · Q4 launch",
    columns: [
      { id: "todo", title: "Todo", icon: Circle },
      { id: "doing", title: "Doing", icon: CircleHalf, iconClassName: "text-warning" },
      { id: "done", title: "Done", icon: CheckCircle, iconClassName: "text-positive" },
    ],
    tasks: [
      {
        id: "hero-copy",
        title: "Write hero headline and subhead",
        column: "todo",
        assignee: PRIYA,
        due: "2026-11-18",
        estimate: 2,
        label: "Copy",
      },
      {
        id: "pricing-design",
        title: "Design the pricing section in Figma",
        column: "todo",
        assignee: MAYA,
        due: "2026-11-19",
        estimate: 4,
        label: "Design",
      },
      {
        id: "analytics",
        title: "Set up launch analytics events",
        column: "todo",
        assignee: LEO,
        due: "2026-11-20",
        estimate: 3,
        label: "Eng",
      },
      {
        id: "qa",
        title: "QA on mobile Safari and Chrome",
        column: "todo",
        assignee: LEO,
        due: "2026-11-25",
        estimate: 2,
        label: "Eng",
      },
      {
        id: "social",
        title: "Schedule launch posts for X and LinkedIn",
        column: "todo",
        assignee: PRIYA,
        due: "2026-11-26",
        estimate: 1.5,
        label: "Marketing",
      },
      {
        id: "hero-build",
        title: "Build the hero and waitlist form",
        column: "doing",
        assignee: LEO,
        due: "2026-11-21",
        estimate: 5,
        label: "Eng",
      },
      {
        id: "quotes",
        title: "Collect three customer quotes",
        column: "doing",
        assignee: PRIYA,
        due: "2026-11-20",
        estimate: 2,
        label: "Marketing",
      },
      {
        id: "demo-video",
        title: "Record a 30s product demo video",
        column: "doing",
        assignee: MAYA,
        due: "2026-11-24",
        estimate: 6,
        label: "Design",
      },
      {
        id: "launch-date",
        title: "Lock the launch date with sales",
        column: "done",
        assignee: PRIYA,
        due: "2026-11-14",
        estimate: 0.5,
        label: "Marketing",
      },
    ],
    labelColors: {
      Copy: "#ff9f0a",
      Design: "#bf5af2",
      Eng: "#1a9e8c",
      Marketing: "#ff375f",
    },
    renameFrom: "QA on mobile Safari and Chrome",
    renameKeep: "QA on mobile Safari",
    renameTo: "QA on mobile Safari, Chrome and Firefox",
    dateLocale: "en-US",
  },
  he: {
    title: "השקת עמוד הנחיתה",
    streamingText: "מפרק את ההשקה למשימות עיצוב, תוכן ופיתוח…",
    summary:
      "9 משימות לשבועיים הקרובים בבעלות עיצוב, פיתוח ושיווק. גרור כרטיס לתכנון מחדש או לחץ על כותרת לשינוי שם.",
    projectName: `אתר · השקת ${ltr("Q4")}`,
    columns: [
      { id: "todo", title: "לביצוע", icon: Circle },
      { id: "doing", title: "בתהליך", icon: CircleHalf, iconClassName: "text-warning" },
      { id: "done", title: "הושלם", icon: CheckCircle, iconClassName: "text-positive" },
    ],
    tasks: [
      {
        id: "hero-copy",
        title: "כתיבת כותרת ראשית ותת-כותרת",
        column: "todo",
        assignee: PRIYA,
        due: "2026-11-18",
        estimate: 2,
        label: "תוכן",
      },
      {
        id: "pricing-design",
        title: `עיצוב אזור התמחור ב-${ltr("Figma")}`,
        column: "todo",
        assignee: MAYA,
        due: "2026-11-19",
        estimate: 4,
        label: "עיצוב",
      },
      {
        id: "analytics",
        title: "הגדרת אירועי אנליטיקס להשקה",
        column: "todo",
        assignee: LEO,
        due: "2026-11-20",
        estimate: 3,
        label: "פיתוח",
      },
      {
        id: "qa",
        title: `בדיקות ${ltr("QA")} במובייל: ${ltr("Safari")} ו-${ltr("Chrome")}`,
        column: "todo",
        assignee: LEO,
        due: "2026-11-25",
        estimate: 2,
        label: "פיתוח",
      },
      {
        id: "social",
        title: `תזמון פוסטי השקה ל-${ltr("X")} ו-${ltr("LinkedIn")}`,
        column: "todo",
        assignee: PRIYA,
        due: "2026-11-26",
        estimate: 1.5,
        label: "שיווק",
      },
      {
        id: "hero-build",
        title: "בניית אזור הפתיחה וטופס ההרשמה",
        column: "doing",
        assignee: LEO,
        due: "2026-11-21",
        estimate: 5,
        label: "פיתוח",
      },
      {
        id: "quotes",
        title: "איסוף שלושה ציטוטים מלקוחות",
        column: "doing",
        assignee: PRIYA,
        due: "2026-11-20",
        estimate: 2,
        label: "שיווק",
      },
      {
        id: "demo-video",
        title: "הקלטת סרטון הדגמה של 30 שניות",
        column: "doing",
        assignee: MAYA,
        due: "2026-11-24",
        estimate: 6,
        label: "עיצוב",
      },
      {
        id: "launch-date",
        title: "סגירת תאריך ההשקה מול המכירות",
        column: "done",
        assignee: PRIYA,
        due: "2026-11-14",
        estimate: 0.5,
        label: "שיווק",
      },
    ],
    labelColors: {
      תוכן: "#ff9f0a",
      עיצוב: "#bf5af2",
      פיתוח: "#1a9e8c",
      שיווק: "#ff375f",
    },
    renameFrom: `בדיקות ${ltr("QA")} במובייל: ${ltr("Safari")} ו-${ltr("Chrome")}`,
    renameKeep: `בדיקות ${ltr("QA")} במובייל: ${ltr("Safari")}`,
    renameTo: `בדיקות ${ltr("QA")} במובייל: ${ltr("Safari")}, ${ltr("Chrome")} ו-${ltr("Firefox")}`,
    dateLocale: "he-IL",
    labels: {
      movedTo: (title, column) => `${title} הועבר אל ${column}.`,
      positionInColumn: (title, pos, total, column) =>
        `${title}, מיקום ${pos} מתוך ${total} ב-${column}.`,
      reorderedIn: (title, column) => `${title} סודר מחדש ב-${column}.`,
      renamedTo: (text) => `השם שונה ל-${text}.`,
      subtitle: (tasks, people, hoursFormatted) =>
        `${tasks === 1 ? "משימה 1" : `${tasks} משימות`}${
          people ? ` · ${people === 1 ? "אחראי 1" : `${people} אחראים`}` : ""
        }${hoursFormatted ? ` · ${hoursFormatted}` : ""}`,
      ofExpected: (expected) => ` מתוך ${expected}`,
      created: "נוצר",
      tasksUnit: (n) => (n === 1 ? "משימה" : "משימות"),
      streamingText: "מפרק למשימות…",
      defaultSummary: (tasks, people) =>
        `${tasks === 1 ? "משימה 1" : `${tasks} משימות`} בין ${people === 1 ? "אחראי 1" : `${people} אחראים`}. גרור כרטיס לתכנון מחדש או לחץ על כותרת לשינוי שם.`,
      columnAria: (title, count) =>
        `${title}, ${count === 1 ? "משימה 1" : `${count} משימות`}`,
      dropHere: "שחרר כאן",
      createdInPrefix: (count) =>
        `${count === 1 ? "משימה 1 נוצרה" : `${count} משימות נוצרו`} ב-`,
      openInProject: "פתח בפרויקט",
      keyboardHint: `${ltr("Shift")} + חצים להזזת כרטיס ממוקד`,
      regenerate: "צור מחדש",
      createButtonPrefix: "צור",
      createButtonAria: (count) => `צור ${count === 1 ? "משימה 1" : `${count} משימות`}`,
      dueMeta: (formatted) => `יעד ${formatted}`,
      draggableTaskRole: "משימה הניתנת לגרירה",
      taskTitleAria: "כותרת המשימה",
    },
  },
  ar: {
    title: "إطلاق صفحة الهبوط",
    streamingText: "تقسيم الإطلاق إلى مهام التصميم والمحتوى والتطوير…",
    summary:
      "9 مهام خلال الأسبوعين القادمين موزعة بين التصميم والهندسة والتسويق. اسحب البطاقة لإعادة التخطيط أو انقر على العنوان لتعديله.",
    projectName: `الموقع · إطلاق ${ltr("Q4")}`,
    columns: [
      { id: "todo", title: "للتنفيذ", icon: Circle },
      {
        id: "doing",
        title: "قيد العمل",
        icon: CircleHalf,
        iconClassName: "text-warning",
      },
      { id: "done", title: "مكتمل", icon: CheckCircle, iconClassName: "text-positive" },
    ],
    tasks: [
      {
        id: "hero-copy",
        title: "كتابة العنوان الرئيسي والفرعي",
        column: "todo",
        assignee: PRIYA,
        due: "2026-11-18",
        estimate: 2,
        label: "محتوى",
      },
      {
        id: "pricing-design",
        title: `تصميم قسم الأسعار في ${ltr("Figma")}`,
        column: "todo",
        assignee: MAYA,
        due: "2026-11-19",
        estimate: 4,
        label: "تصميم",
      },
      {
        id: "analytics",
        title: "إعداد أحداث التحليلات للإطلاق",
        column: "todo",
        assignee: LEO,
        due: "2026-11-20",
        estimate: 3,
        label: "هندسة",
      },
      {
        id: "qa",
        title: `اختبار الجودة على ${ltr("Safari")} و${ltr("Chrome")} للجوال`,
        column: "todo",
        assignee: LEO,
        due: "2026-11-25",
        estimate: 2,
        label: "هندسة",
      },
      {
        id: "social",
        title: `جدولة منشورات الإطلاق على ${ltr("X")} و${ltr("LinkedIn")}`,
        column: "todo",
        assignee: PRIYA,
        due: "2026-11-26",
        estimate: 1.5,
        label: "تسويق",
      },
      {
        id: "hero-build",
        title: "بناء الواجهة الرئيسية ونموذج قائمة الانتظار",
        column: "doing",
        assignee: LEO,
        due: "2026-11-21",
        estimate: 5,
        label: "هندسة",
      },
      {
        id: "quotes",
        title: "جمع ثلاث شهادات من العملاء",
        column: "doing",
        assignee: PRIYA,
        due: "2026-11-20",
        estimate: 2,
        label: "تسويق",
      },
      {
        id: "demo-video",
        title: "تسجيل فيديو تعريفي للمنتج لمدة 30 ثانية",
        column: "doing",
        assignee: MAYA,
        due: "2026-11-24",
        estimate: 6,
        label: "تصميم",
      },
      {
        id: "launch-date",
        title: "تثبيت موعد الإطلاق مع فريق المبيعات",
        column: "done",
        assignee: PRIYA,
        due: "2026-11-14",
        estimate: 0.5,
        label: "تسويق",
      },
    ],
    labelColors: {
      محتوى: "#ff9f0a",
      تصميم: "#bf5af2",
      هندسة: "#1a9e8c",
      تسويق: "#ff375f",
    },
    renameFrom: `اختبار الجودة على ${ltr("Safari")} و${ltr("Chrome")} للجوال`,
    renameKeep: `اختبار الجودة على ${ltr("Safari")}`,
    renameTo: `اختبار الجودة على ${ltr("Safari")} و${ltr("Chrome")} و${ltr("Firefox")}`,
    dateLocale: "ar-EG",
    labels: {
      movedTo: (title, column) => `تم نقل ${title} إلى ${column}.`,
      positionInColumn: (title, pos, total, column) =>
        `${title}، الموضع ${pos} من ${total} في ${column}.`,
      reorderedIn: (title, column) => `تمت إعادة ترتيب ${title} في ${column}.`,
      renamedTo: (text) => `تمت إعادة التسمية إلى ${text}.`,
      subtitle: (tasks, people, hoursFormatted) =>
        `${tasks === 1 ? "مهمة واحدة" : `${tasks} مهام`}${
          people ? ` · ${people === 1 ? "مسؤول واحد" : `${people} مسؤولين`}` : ""
        }${hoursFormatted ? ` · ${hoursFormatted}` : ""}`,
      ofExpected: (expected) => ` من ${expected}`,
      created: "تم الإنشاء",
      tasksUnit: (n) => (n === 1 ? "مهمة" : "مهام"),
      streamingText: "جارٍ التقسيم إلى مهام…",
      defaultSummary: (tasks, people) =>
        `${tasks === 1 ? "مهمة واحدة" : `${tasks} مهام`} موزعة على ${people === 1 ? "مسؤول واحد" : `${people} مسؤولين`}. اسحب بطاقة لإعادة التخطيط أو انقر على العنوان لتعديله.`,
      columnAria: (title, count) =>
        `${title}، ${count === 1 ? "مهمة واحدة" : `${count} مهام`}`,
      dropHere: "أفلت هنا",
      createdInPrefix: (count) =>
        `تم إنشاء ${count === 1 ? "مهمة واحدة" : `${count} مهام`} في `,
      openInProject: "فتح في المشروع",
      keyboardHint: `${ltr("Shift")} + الأسهم لنقل البطاقة المحددة`,
      regenerate: "إعادة التوليد",
      createButtonPrefix: "إنشاء",
      createButtonAria: (count) =>
        `إنشاء ${count === 1 ? "مهمة واحدة" : `${count} مهام`}`,
      dueMeta: (formatted) => `موعد الاستحقاق ${formatted}`,
      draggableTaskRole: "مهمة قابلة للسحب",
      taskTitleAria: "عنوان المهمة",
    },
  },
};

type State = {
  tasks: TaskBoardTask[];
  status: TaskBoardStatus;
  lifted: string | null;
  editing: string | null;
};

const retitle = (tasks: TaskBoardTask[], id: string, title: string) =>
  tasks.map((t) => (t.id === id ? { ...t, title } : t));

function script(t: LocalePack): MockStep<State>[] {
  const stream: MockStep<State>[] = t.tasks.map((task, i) => ({
    delay: i === 0 ? 500 : 240 + ((i * 37) % 4) * 40,
    apply: (s) => ({ ...s, tasks: [...s.tasks, task] }),
  }));
  const erase: MockStep<State>[] = Array.from(
    { length: t.renameFrom.length - t.renameKeep.length },
    (_, i) => ({
      delay: 34,
      apply: (s) => ({
        ...s,
        tasks: retitle(s.tasks, "qa", t.renameFrom.slice(0, t.renameFrom.length - i - 1)),
      }),
    }),
  );
  const type: MockStep<State>[] = Array.from(
    { length: t.renameTo.length - t.renameKeep.length },
    (_, i) => ({
      delay: 46 + ((i * 31) % 4) * 12,
      apply: (s) => ({
        ...s,
        tasks: retitle(s.tasks, "qa", t.renameTo.slice(0, t.renameKeep.length + i + 1)),
      }),
    }),
  );
  return [
    wait(600),
    ...stream,
    { delay: 450, apply: (s) => ({ ...s, status: "ready" }) },
    // Pick up the pricing card, carry it to Doing, put it down.
    { delay: 1000, apply: (s) => ({ ...s, lifted: "pricing-design" }) },
    {
      delay: 380,
      apply: (s) => ({ ...s, tasks: moveTask(s.tasks, "pricing-design", "doing", 0) }),
    },
    { delay: 560, apply: (s) => ({ ...s, lifted: null }) },
    // Rename the QA card in place.
    { delay: 800, apply: (s) => ({ ...s, editing: "qa" }) },
    wait(350),
    ...erase,
    wait(200),
    ...type,
    { delay: 500, apply: (s) => ({ ...s, editing: null }) },
    { delay: 900, apply: (s) => ({ ...s, status: "creating" }) },
    { delay: 1100, apply: (s) => ({ ...s, status: "created" }) },
  ];
}

type DemoProps = {
  variant?: string;
  autoplay?: boolean;
  locale?: DemoLocale;
  thumbnail?: boolean;
};

export default function TaskBoardAnswerDemo(props: DemoProps) {
  return <TaskBoardAnswerDemoInner key={props.locale ?? "en"} {...props} />;
}

function TaskBoardAnswerDemoInner({
  autoplay = true,
  locale = "en",
  thumbnail = false,
}: DemoProps) {
  const t = copy[locale];
  const settled: State = {
    tasks: retitle(moveTask(t.tasks, "pricing-design", "doing", 0), "qa", t.renameTo),
    status: "ready",
    lifted: null,
    editing: null,
  };

  const { state, setState } = useMockRun<State>(
    autoplay ? { tasks: [], status: "streaming", lifted: null, editing: null } : settled,
    autoplay ? script(t) : [],
    { autoplay },
  );

  const formatDue = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString(t.dateLocale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });

  return (
    <TaskBoardAnswer
      title={t.title}
      columns={t.columns}
      tasks={state.tasks}
      onTasksChange={(tasks) => setState((s) => ({ ...s, tasks }))}
      status={state.status}
      expectedCount={t.tasks.length}
      streamingText={t.streamingText}
      summary={t.summary}
      labelColors={t.labelColors}
      formatDue={formatDue}
      liftedId={state.lifted}
      editingId={state.editing}
      projectName={t.projectName}
      onCreate={() => {
        setState((s) => ({ ...s, status: "creating" }));
        setTimeout(() => setState((s) => ({ ...s, status: "created" })), 1100);
      }}
      onRegenerate={() => {}}
      onOpenProject={() => {}}
      intro={!thumbnail}
      labels={t.labels}
    />
  );
}
