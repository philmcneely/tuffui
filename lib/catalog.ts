export const categories = [
  { id: "foundations", name: "Foundations" },
  { id: "screens", name: "Screens" },
  { id: "landings", name: "Landing Pages" },
  { id: "conversation", name: "Conversation" },
  { id: "tools", name: "Tools & Approvals" },
  { id: "generative", name: "Interactive Answers" },
  { id: "planning", name: "Planning & Execution" },
  { id: "observability", name: "Observability" },
  { id: "usage", name: "Settings & Usage" },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

export type CatalogEntry = {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  /** Variant names shown in the preview switcher; the first is the default. */
  variants: string[];
  /** `planned` entries show in nav but have no preview yet. */
  status: "ready" | "planned";
  /** Release date (YYYY-MM-DD); dated entries lead the home grid, newest first. */
  added?: string;
  /** Lays out right to left under `dir="rtl"`; the preview shows English, Hebrew and Arabic. */
  rtl?: boolean;
};

export const catalog: CatalogEntry[] = [
  {
    slug: "surface",
    name: "Surface",
    description:
      "Shell, Panel, Inset, IconTile and ShellHeader — the borderless layers every component is framed with.",
    category: "foundations",
    variants: ["Layers", "Headers"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "action-button",
    name: "Action Button",
    description:
      "Silver primary, secondary, quiet and danger buttons in two sizes, with icons, loading and icon-only buttons.",
    category: "foundations",
    variants: ["Variants", "States"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "choice-controls",
    name: "Choice Controls",
    description:
      "Switch, borderless Checkbox with a mixed state, and a RadioGroup with arrow-key navigation.",
    category: "foundations",
    variants: ["Controls", "With labels"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "status-pill",
    name: "Status Pill",
    description:
      "Tinted status pills in five tones with icon or dot, plus a mono Tag for models, branches and transports.",
    category: "foundations",
    variants: ["Tones", "Tags"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "segmented-control",
    name: "Segmented Control",
    description:
      "Radio-style segmented switch with a sliding active pill that jumps instantly from the keyboard.",
    category: "foundations",
    variants: ["Default", "Sizes"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "progress-bar",
    name: "Progress Bar",
    description:
      "Progress and meter bars in five tones with optional stripes, plus a stacked SegmentedBar.",
    category: "foundations",
    variants: ["Bars", "Segmented"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "rolling-number",
    name: "Rolling Number",
    description:
      "Odometer-style number: each digit rolls to its new value, units and separators stay put.",
    category: "foundations",
    variants: ["Counter", "Currency"],
    status: "ready",
  },
  {
    slug: "text-field",
    name: "Text Field",
    description:
      "Borderless TextField, SearchField with clear and TextArea, with label, description and error wiring.",
    category: "foundations",
    variants: ["Fields", "States"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "tooltip-hint",
    name: "Tooltip",
    description:
      "Hint anchored to its trigger: scales in from the trigger side, opens instantly once one is warm.",
    category: "foundations",
    variants: ["Default", "Placement"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "action-menu",
    name: "Action Menu",
    description:
      "Dropdown and right-click menus — items with icons and shortcuts, submenus, checkable items and a destructive group.",
    category: "foundations",
    variants: ["Dropdown", "Context"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "popover-panel",
    name: "Popover Panel",
    description:
      "A panel anchored to its trigger — grows from it, closes on outside click or Esc, keeps focus inside.",
    category: "foundations",
    variants: ["Default", "Form"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "modal-sheet",
    name: "Modal Sheet",
    description:
      "Centered dialog and edge sheet (drawer) — focus trap, scroll lock, Esc and backdrop to close.",
    category: "foundations",
    variants: ["Dialog", "Sheet"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "toast-stack",
    name: "Toast Stack",
    description:
      "Notifications that stack, expand on hover, pause while hovered, swipe or click to dismiss, with actions.",
    category: "foundations",
    variants: ["Default", "Actions"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "select-field",
    name: "Select Field",
    description:
      "Select and searchable combobox — options with icons and hints, groups, keyboard typeahead.",
    category: "foundations",
    variants: ["Select", "Combobox"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "tab-panels",
    name: "Tab Panels",
    description:
      "Tabs with panels — sliding indicator, keyboard navigation, lazy panels and counts.",
    category: "foundations",
    variants: ["Default", "Pills"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "disclosure",
    name: "Disclosure",
    description:
      "Accordion and single collapsible sections with smooth height animation.",
    category: "foundations",
    variants: ["Accordion", "Single"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "agent-avatar",
    name: "Agent Avatar",
    description:
      "Avatars for agents and people — initials or image, presence and activity state, stacked groups.",
    category: "foundations",
    variants: ["Single", "Group"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "loading-skeleton",
    name: "Loading Skeleton",
    description: "Placeholders for answers, lists and cards while they load.",
    category: "foundations",
    variants: ["Message", "Cards"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "range-slider",
    name: "Range Slider",
    description:
      "Single and range sliders with steps, marks and value labels — for temperature, length, budgets.",
    category: "foundations",
    variants: ["Single", "Range"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "key-hint",
    name: "Key Hint",
    description:
      "Keyboard shortcut hints that adapt to the platform — Cmd on Mac, Ctrl elsewhere.",
    category: "foundations",
    variants: ["Keys", "Inline"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "loader",
    name: "Loader",
    description:
      "Spinner and thinking indicators in a few sizes, with an accessible label.",
    category: "foundations",
    variants: ["Spinner", "Thinking"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "empty-state",
    name: "Empty State",
    description: "Empty, no-results and error states with an icon, message and actions.",
    category: "foundations",
    variants: ["Empty", "Error"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "date-field",
    name: "Date Field",
    description:
      "Calendar and date picker — month grid, ranges, keyboard navigation and min / max.",
    category: "foundations",
    variants: ["Calendar", "Picker"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "drop-zone",
    name: "Drop Zone",
    description:
      "Drag-and-drop file target for a chat — accepts types and size limits, shows why a file was rejected.",
    category: "foundations",
    variants: ["Default", "Overlay"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "ai-chat",
    name: "AI Chat",
    description:
      "A complete chat app screen — history sidebar, a thread with tool calls, cited answers and feedback, follow-up chips and a composer with a context meter.",
    category: "screens",
    variants: ["Conversation", "New chat"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "coding-agent",
    name: "Coding Agent",
    description:
      "An agent working in a repo — chat with plan and permission requests on one side, file changes, terminal and a live preview on the other.",
    category: "screens",
    variants: ["Working", "Review"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "data-answer",
    name: "Data Answer",
    description:
      "An analytics question answered with KPI cards, a chart and a table, plus follow-up questions to dig further.",
    category: "screens",
    variants: ["Overview", "Drill-down"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "booking-assistant",
    name: "Booking Assistant",
    description:
      "An assistant that acts — compares options, picks a time, fills a form and confirms before it books.",
    category: "screens",
    variants: ["Plan trip", "Confirmed"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "agent-console",
    name: "Agent Console",
    description:
      "A team view of agents in production — background runs, a trace, eval results, usage and rate limits.",
    category: "screens",
    variants: ["Overview", "Incident"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "support-widget",
    name: "Support Widget",
    description:
      "A support bot embedded on a website — launcher bubble, quick replies, order lookup, handoff to a human and a rating at the end.",
    category: "screens",
    variants: ["Bot", "Handoff"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "handoff-inbox",
    name: "Handoff Inbox",
    description:
      "Where people take over from the bot — escalated conversations by urgency, what the bot already did, reply and hand back.",
    category: "screens",
    variants: ["Inbox", "Takeover"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "kiln-landing",
    name: "Coding Agent Landing",
    description:
      "A full landing page for a coding agent — live session in the hero, a bento of working components, three-step flow, rolling stats, pricing with a monthly/yearly toggle, FAQ and footer.",
    category: "landings",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-14",
    rtl: true,
  },
  {
    slug: "hollis-landing",
    name: "Support Agent Landing",
    description:
      "A full landing page for an AI support agent — a live chat that issues a refund in the hero, rolling outcome stats, feature rows with a voice call, an approval queue and a warm handoff, usage pricing with a slider, FAQ and footer.",
    category: "landings",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-14",
    rtl: true,
  },
  {
    slug: "model-picker",
    name: "Model Picker",
    description:
      "Model choice from a composer pill as a real comparison — search, providers, speed, price and context bars, capability badges, a pick for the task, and what this chat would cost.",
    category: "conversation",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-16",
    rtl: true,
  },
  {
    slug: "voice-session",
    name: "Voice Session",
    description:
      "Voice mode of a chat — dot-column level bars that change with who's talking, a word-by-word transcript, barge-in marks, and mute, hold, voice and end controls.",
    category: "conversation",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-16",
    rtl: true,
  },
  {
    slug: "prompt-template",
    name: "Prompt Template",
    description:
      "A saved prompt read as text, with each variable an inline pill — type, pick, step or attach, Tab to the next empty one.",
    category: "conversation",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "streaming-message",
    name: "Streaming Message",
    description:
      "Assistant message with token streaming, collapsible reasoning, citation chips and copy / retry actions.",
    category: "conversation",
    variants: ["Default", "Reasoning", "Error"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "agent-status",
    name: "Agent Status",
    description:
      "Live activity line for a working agent — current step, rotating detail, elapsed time and a stop action.",
    category: "conversation",
    variants: ["Line", "Steps"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "message-branches",
    name: "Message Branches",
    description:
      "Switch between regenerated answers and edited prompts — arrows, a mini branch map, and direction-aware swaps.",
    category: "conversation",
    variants: ["Inline", "Map"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "response-feedback",
    name: "Response Feedback",
    description:
      "Thumbs up or down under an answer; a down vote opens reason chips and a note, then settles into a thank-you.",
    category: "conversation",
    variants: ["Inline", "Detailed"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "agent-composer",
    name: "Agent Composer",
    description:
      "Prompt input with Ask / Plan / Act modes, a context tray with token counts and messages that queue while the agent works.",
    category: "conversation",
    variants: ["Default", "Minimal"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "agent-question",
    name: "Agent Question",
    description:
      "Agent asks with choice cards, marks its own suggestion and reason, and accepts a pick, several picks or free text.",
    category: "conversation",
    variants: ["Single", "Multiple"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "guardrail-check",
    name: "Guardrail Check",
    description:
      "Live safety and policy gate for an agent payload — streams policy checks, highlights flagged spans inline, toggles Redacted vs Original, and lets you allow or block with undo.",
    category: "tools",
    variants: ["Flagged", "Clean"],
    status: "ready",
    added: "2026-11-30",
    rtl: true,
  },
  {
    slug: "agent-persona",
    name: "Agent Persona",
    description:
      "Set up an agent in one card — name, a cycling avatar, formal–casual and brief–detailed sliders, a voice and capped tool chips, with a live greeting that rewrites as you go.",
    category: "tools",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "api-key-card",
    name: "API Key Card",
    description:
      "Issue a key to an agent from chat — name, scope chips and a lifetime, the key revealed once with a scramble, then masked with usage, Rotate and a hold-to-revoke.",
    category: "tools",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "tool-approval-queue",
    name: "Tool Approval Queue",
    description:
      "Triage pending tool calls by risk: select several, grant once, for the session or always, and undo from the resolved log.",
    category: "tools",
    variants: ["Grouped", "Flat"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "tool-call-block",
    name: "Tool Call Block",
    description:
      "Inline chat card for a tool call: name, collapsible JSON args, status, duration and a result preview.",
    category: "tools",
    variants: ["Inline", "In chat"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "file-changes",
    name: "File Changes",
    description:
      "Split review: a file tree on one side, hunks on the other — keep or revert each hunk, then apply the result.",
    category: "tools",
    variants: ["Split", "Stacked"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "terminal-output",
    name: "Terminal Output",
    description:
      "Streaming command output with stdout / stderr lines, exit status, duration, copy and stop.",
    category: "tools",
    variants: ["Streaming", "Failed"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "mcp-servers",
    name: "MCP Servers",
    description:
      "Connected MCP servers with status, auth prompts and reconnect — expand one to switch individual tools on or off.",
    category: "tools",
    variants: ["Servers", "Tools"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "plan-editor",
    name: "Plan Editor",
    description:
      "The agent's plan before it runs — drag steps into order, switch them off, edit them, set Ask first, and watch totals update. Run plan turns the same rows into live progress.",
    category: "planning",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "subagent-split",
    name: "Subagent Split",
    description:
      "A lead agent forks a goal into subagent lanes with live steps, tokens and questions, then merges their reports — every point marked with the lane it came from.",
    category: "planning",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "task-board-answer",
    name: "Task Board Answer",
    description:
      "An agent's breakdown of a project as a mini board — cards stream into Todo, Doing and Done, drag between columns, rename in place, then create them all.",
    category: "planning",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "background-agents",
    name: "Background Agents Panel",
    description:
      "Agents working in the background as a grid of live tiles or a compact dock that expands into the selected agent.",
    category: "planning",
    variants: ["Grid", "Dock"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "checkpoint-timeline",
    name: "Checkpoint Timeline",
    description:
      "Checkpoints the agent made along the way — scrub through turns, see what changed, restore to any point.",
    category: "planning",
    variants: ["Timeline", "Compact"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "retrieval-inspector",
    name: "Retrieval Inspector",
    description:
      "RAG chunk inspector with a draggable similarity cutoff strip — switch Hybrid, Vector or Keyword scoring, expand matched passages, and pin or exclude chunks against a token budget.",
    category: "observability",
    variants: ["Hybrid", "Vector"],
    status: "ready",
    added: "2026-11-30",
    rtl: true,
  },
  {
    slug: "research-trail",
    name: "Research Trail",
    description:
      "Live trail of a deep-research run: each search query with the pages it opened as they're read, used or skipped, folding into one chip when done.",
    category: "observability",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-16",
    rtl: true,
  },
  {
    slug: "run-trace",
    name: "Run Trace",
    description:
      "Flame graph of an agent run with click-to-zoom spans, plus a breakdown of where time, tokens and cost went.",
    category: "observability",
    variants: ["Flame", "Breakdown"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "eval-results",
    name: "Eval Results",
    description:
      "An eval run as a grid of cases — pass, fail or regressed vs the baseline — with per-case input, expected and actual.",
    category: "observability",
    variants: ["Grid", "Compare"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "lap-timer",
    name: "Lap Timer",
    description:
      "A pipeline run as a stopwatch — the hand sweeps through each stage's sector, with splits and the delta against the best lap.",
    category: "observability",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-09",
    rtl: true,
  },
  {
    slug: "eval-race",
    name: "Eval Race",
    description:
      "Models racing through an eval set on an oval track — one lap per batch of cases, with standings, gaps and the fastest lap.",
    category: "observability",
    variants: ["Race", "Standings"],
    status: "ready",
    added: "2026-11-09",
    rtl: true,
  },
  {
    slug: "tool-call-graph",
    name: "Tool Call Graph",
    description:
      "An agent fanned out to the tools it calls — calls, latency and error rate per edge, with the hottest path picked out.",
    category: "observability",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-10",
    rtl: true,
  },
  {
    slug: "deploy-timeline",
    name: "Deploy Timeline",
    description:
      "Prompt and model versions on a timeline over the eval score they shipped with — regressions, rollbacks and the live canary.",
    category: "observability",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-10",
    rtl: true,
  },
  {
    slug: "pareto-frontier",
    name: "Pareto Frontier",
    description:
      "Cost vs. quality scatter with the Pareto-optimal envelope drawn in — drag the ceiling line to filter options and pick the best model under budget.",
    category: "generative",
    variants: ["Models", "Prompts"],
    status: "ready",
    added: "2026-11-30",
    rtl: true,
  },
  {
    slug: "bump-rankings",
    name: "Bump Rankings",
    description:
      "Smooth Bezier rank ribbons across benchmarks or weeks — morph between Rank lanes and Score positions, hover or pin any model to inspect node scores and rank movement.",
    category: "generative",
    variants: ["Benchmarks", "Weekly"],
    status: "ready",
    added: "2026-11-30",
    rtl: true,
  },
  {
    slug: "extraction-grid",
    name: "Extraction Grid",
    description:
      "An agent reading a stack of invoices into a sheet — values stream in with confidence bars, weak ones flagged for review, each cell opening its source passage, editable like a spreadsheet.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-16",
    rtl: true,
  },
  {
    slug: "funnel-answer",
    name: "Funnel Answer",
    description:
      "An agent's answer to where users drop off — a stepped funnel against last period, the costliest drop marked and each step opening into its top reasons.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "token-flow",
    name: "Token Flow",
    description:
      "Why a run cost what it did — a sankey from inputs through stages to outcomes in tokens or dollars, with the costliest input flagged and a fix to apply.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "co-edit-doc",
    name: "Co-edit Doc",
    description:
      "A document the agent edits next to you — its own labelled caret, insertions and strike-throughs as suggestions, and margin notes on why, each to accept or reject.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "tone-rewrite",
    name: "Tone Rewrite",
    description:
      "An AI rewrite of a selection — prompt, model and length, a Formal–Casual × Brief–Detailed tone pad, a streamed result and Replace or Insert.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "inbox-cleanup",
    name: "Inbox Cleanup",
    description:
      "An agent's answer on which newsletters to drop — senders on a volume × opens scatter, an unsubscribe zone you can resize and a checklist to act on.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "clause-playbook",
    name: "Clause Playbook",
    description:
      "An agent's negotiation playbook for one clause — market spread as dot columns, walk-away, fallback and preferred zones on a two-handle track, and the settings it acts on.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-12",
    rtl: true,
  },
  {
    slug: "renewal-rings",
    name: "Renewal Rings",
    description:
      "Contract renewals on a 12-month clock — one ring per contract from today to its end date, with the notice window hatched and the next deadline picked out.",
    category: "generative",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-12",
    rtl: true,
  },
  {
    slug: "delivery-heatmap",
    name: "Delivery Heatmap",
    description:
      "Webhook attempts by endpoint and hour — volume as bar height, failing hours picked out, with a dot-column total on top.",
    category: "observability",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-11",
    rtl: true,
  },
  {
    slug: "message-log",
    name: "Message Log",
    description:
      "Webhook events over the last hour as a dot timeline you can brush, a filterable log below, and each attempt with its response body.",
    category: "observability",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-11",
    rtl: true,
  },
  {
    slug: "run-receipt",
    name: "Run Receipt",
    description:
      "What you bought with an agent run, printed as a receipt — steps and tools with cost, tokens, the cache discount, a rolling total, a PASSED stamp and a barcode of the run id.",
    category: "usage",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "context-picker",
    name: "Context Picker",
    description:
      "Pick the files, docs and past chats that go into context, each a coloured stretch of the window bar, with suggested excerpts and an overflow warning.",
    category: "usage",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "budget-guard",
    name: "Budget Guard",
    description:
      "A monthly spend cap you drag on the chart — forecast at the current pace, the day it's hit, and what happens then.",
    category: "usage",
    variants: ["Default"],
    status: "ready",
    added: "2026-11-13",
    rtl: true,
  },
  {
    slug: "context-window-meter",
    name: "Context Window Meter",
    description:
      "Token usage by segment — system, history, files, tools — with a near-limit warning and a compact action.",
    category: "usage",
    variants: ["Card", "Inline", "Near limit"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "memory-panel",
    name: "Memory Panel",
    description:
      "What the agent remembers about the user and project — search, scopes, inline edit and forget.",
    category: "usage",
    variants: ["Panel", "Compact"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "usage-summary",
    name: "Usage Summary",
    description: "Tokens and cost over time, split by model, against a monthly budget.",
    category: "usage",
    variants: ["Week", "Month"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "rate-limits",
    name: "Rate Limits",
    description:
      "Requests and tokens per minute as refilling buckets, with a retry-after countdown and queued calls when throttled.",
    category: "usage",
    variants: ["Healthy", "Throttled"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "chat-thread",
    name: "Chat Thread",
    description:
      "The conversation itself — user and assistant turns, grouping, date dividers, unread marker and a jump-to-latest pill.",
    category: "conversation",
    variants: ["Default", "Dense"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "user-message",
    name: "User Message",
    description:
      "A sent prompt with attachments, edit-in-place and resend, copy, and a delivery state.",
    category: "conversation",
    variants: ["Default", "With attachments"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "conversation-list",
    name: "Conversation List",
    description:
      "Chat history for a sidebar — search, pinned and dated groups, rename inline, archive and delete with undo.",
    category: "conversation",
    variants: ["Sidebar", "Compact"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "prompt-suggestions",
    name: "Prompt Suggestions",
    description: "Starter prompts for an empty chat and follow-up chips under an answer.",
    category: "conversation",
    variants: ["Cards", "Chips"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "attachment-preview",
    name: "Attachment Preview",
    description:
      "Images and files attached to a prompt — thumbnails, type and size, upload progress, retry and remove.",
    category: "conversation",
    variants: ["Grid", "Uploading"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "code-block",
    name: "Code Block",
    description:
      "Code in an answer — filename, language, line numbers, wrap toggle, copy and collapse for long snippets.",
    category: "conversation",
    variants: ["Default", "Long"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "source-list",
    name: "Source List",
    description:
      "Citations behind an answer — numbered footnotes with hover previews and a panel of every source used.",
    category: "conversation",
    variants: ["Footnotes", "Panel"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "chart-card",
    name: "Chart Card",
    description:
      "A chart the agent answers with — bar, line, area or donut, with tooltips, legend toggles and animated data.",
    category: "generative",
    variants: ["Bar", "Line", "Area", "Donut"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "dot-histogram",
    name: "Dot Histogram",
    description:
      "A distribution as stacked dots — every sample visible, median and p95 marked, samples past a limit such as a timeout flagged.",
    category: "generative",
    variants: ["Latency", "Tokens"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "tick-gauge",
    name: "Tick Gauge",
    description:
      "A meter drawn as ticks around an arc, with a target marker and the shortfall to it in red — success rates, SLOs, budgets.",
    category: "generative",
    variants: ["Below SLO", "Healthy"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "mirror-strips",
    name: "Mirror Strips",
    description:
      "Rows of dot strips with two series mirrored around a line — compare rounds or weeks on one axis, with pinned columns and notes.",
    category: "generative",
    variants: ["Contract", "Pull requests"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "radial-dots",
    name: "Radial Dots",
    description:
      "A cycle as rings of dots — hours of the day or days of the week, stacked by series, with the headline in the middle.",
    category: "generative",
    variants: ["Runs by hour", "By weekday"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "match-field",
    name: "Match Field",
    description:
      "A fit field — candidates, bots or options placed by score around a centre, grouped into sectors, with threshold rings.",
    category: "generative",
    variants: ["Candidates", "Bots"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "radar-chart",
    name: "Radar Chart",
    description:
      "Scores across several axes as a polygon, with a dashed bar to meet and each member's values as dots on the spokes.",
    category: "generative",
    variants: ["Team skills", "Model eval"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "diverging-bars",
    name: "Diverging Bars",
    description:
      "Stacked daily columns with one series hanging below zero on its own scale — triaged vs escalated, solved vs handed off.",
    category: "generative",
    variants: ["Alerts", "Support"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "blast-radius",
    name: "Blast Radius",
    description:
      "What a key, agent or tool can reach, hop by hop around a centre, with the affected paths in red.",
    category: "generative",
    variants: ["Leaked key", "Tool permissions"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "iso-bars",
    name: "Iso Bars",
    description:
      "Isometric stacked bars in two rows — the main volume behind, rework or failures in front.",
    category: "generative",
    variants: ["Tokens", "Pipeline"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "hex-density",
    name: "Hex Density",
    description:
      "A density map of two measures in hexagons, split by a threshold line — retrieved vs dropped, fast vs slow.",
    category: "generative",
    variants: ["Retrieval", "Latency"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "data-table",
    name: "Data Table",
    description:
      "Tabular results — sortable columns, filter, pagination, row selection and copy as CSV.",
    category: "generative",
    variants: ["Table", "Selectable"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "stat-grid",
    name: "Stat Grid",
    description:
      "KPI cards with rolling numbers, deltas and sparklines for a quick summary answer.",
    category: "generative",
    variants: ["KPIs", "Sparklines"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "form-card",
    name: "Form Card",
    description:
      "A form the agent asks the user to fill — fields, selects, validation and a submitted state.",
    category: "generative",
    variants: ["Form", "Validation"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "result-carousel",
    name: "Result Carousel",
    description:
      "A row of result cards — image, title, meta and an action — with snap scrolling and arrows.",
    category: "generative",
    variants: ["Cards", "Compact"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "slot-picker",
    name: "Slot Picker",
    description:
      "Pick a time the agent proposed — days, free slots, time zone and a confirm step.",
    category: "generative",
    variants: ["Week", "Day"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "confirmation-card",
    name: "Confirmation Card",
    description:
      "A summary of what the agent is about to do — line items, totals and confirm or edit before it acts.",
    category: "generative",
    variants: ["Summary", "Done"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "json-viewer",
    name: "JSON Viewer",
    description:
      "Structured output as a collapsible tree — types, counts, search, copy path and copy value.",
    category: "generative",
    variants: ["Tree", "Raw"],
    status: "ready",
    rtl: true,
  },
  {
    slug: "artifact-panel",
    name: "Artifact Panel",
    description:
      "A side canvas for what the agent made — live preview and source tabs, version history and download.",
    category: "generative",
    variants: ["Preview", "Versions"],
    status: "ready",
    rtl: true,
  },
];

/** The catalog with dated entries first, newest first; the rest keep their order. */
export function newestFirst() {
  return catalog.toSorted((a, b) => (b.added ?? "").localeCompare(a.added ?? ""));
}

/** Released within the last two weeks of the build, so it gets a "New" tag. */
export function isNew(entry: CatalogEntry, now = Date.now()) {
  return !!entry.added && now - Date.parse(entry.added) < 14 * 24 * 60 * 60 * 1000;
}

export function getEntry(slug: string) {
  return catalog.find((entry) => entry.slug === slug);
}

/** Screens are whole app screens made of components; they preview in a device frame. */
export const isScreen = (entry: CatalogEntry) =>
  entry.category === "screens" || entry.category === "landings";

export function getCategory(id: CategoryId) {
  return categories.find((category) => category.id === id)!;
}

export function entriesByCategory() {
  return categories.map((category) => ({
    ...category,
    entries: catalog.filter((entry) => entry.category === category.id),
  }));
}

/** Flat order used for prev / next links — follows the sidebar. */
export function orderedEntries() {
  return entriesByCategory().flatMap((group) => group.entries);
}

export function getNeighbors(slug: string) {
  const list = orderedEntries();
  const index = list.findIndex((entry) => entry.slug === slug);
  return { prev: list[index - 1], next: list[index + 1] };
}

export const docsPages = [
  { href: "/components", name: "Introduction" },
  { href: "/docs/installation", name: "Installation" },
  { href: "/docs/mcp", name: "MCP" },
] as const;
