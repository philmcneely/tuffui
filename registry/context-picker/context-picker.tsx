// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  BookOpenText,
  ChatsCircle,
  Check,
  FileText,
  MagnifyingGlass,
  Paperclip,
  Sparkle,
  Stack,
  Warning,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { Tag } from "@/components/ui/status-pill";
import { Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { CSS_EASE_OUT, EASE_OUT, enter, exit } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type ContextItemType = "file" | "doc" | "chat";
export type ContextMode = "full" | "excerpts";

export type ContextItem = {
  id: string;
  /** "Chargeback policy v3", "refunds/dispute_handler.ts". */
  name: string;
  type: ContextItemType;
  /** Secondary line, such as "Notion · edited 2 d ago". */
  detail?: string;
  /** Cost of the whole item. */
  tokens: number;
  /** Relevant excerpts the agent suggests instead of the whole item. */
  excerpt?: {
    tokens: number;
    /** Which parts, such as "§4 Win-back window, §7 Evidence". */
    note?: string;
  };
  /** Any CSS color for its segment. Defaults to the palette by position. */
  color?: string;
};

export type ContextPickerLabels = {
  subtitle: (count: number, formattedLimit: string) => string;
  ofLimitTokens: (formattedLimit: string) => string;
  meterAria: string;
  meterValueText: (used: string, limit: string, percent: number) => string;
  overWindow: (formattedOver: string) => string;
  leftForAnswer: (formattedLeft: React.ReactNode) => React.ReactNode;
  searchPlaceholder: string;
  searchAria: string;
  sourceTypeAria: string;
  all: string;
  sourcesAria: string;
  relevantExcerpts: string;
  includeModeAria: (name: string) => string;
  full: string;
  excerpts: string;
  tokensAria: (formattedCost: string) => string;
  noMatches: (query: string) => React.ReactNode;
  selectedSummary: (count: React.ReactNode, tokens: React.ReactNode) => React.ReactNode;
  clear: string;
  attach: string;
};

export type ContextPickerProps = {
  items: ContextItem[];
  /** The model's context window, in tokens. */
  limit: number;
  /** Already spoken for: system prompt and the chat so far. Drawn grey, first. */
  reserved?: { label: string; tokens: number };
  /** Controlled selection, in the order items were picked: the bar fills in that order. */
  selectedIds?: string[];
  defaultSelectedIds?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Controlled modes. Items left out are sent in full. */
  modes?: Record<string, ContextMode>;
  defaultModes?: Record<string, ContextMode>;
  onModesChange?: (modes: Record<string, ContextMode>) => void;
  /** Item the agent points at: picked out in the bar and the list until someone hovers. */
  highlightedId?: string | null;
  /** Shows the primary "Attach" button. Disabled when empty or over the window. */
  onAttach?: (ids: string[], modes: Record<string, ContextMode>) => void;
  /** Shows the search field and the type filter. */
  searchable?: boolean;
  typeLabels?: Partial<Record<ContextItemType, string>>;
  /** Override UI strings for localization. */
  labels?: Partial<ContextPickerLabels>;
  /** Model name in a tag next to the window size. */
  model?: string;
  icon?: Icon;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  formatTokens?: (tokens: number) => string;
  className?: string;
};

// Segment colors: the brand blue, indigo, purple, teal, green, bronze. No
// orange or red, so a segment never reads as the overflow warning.
const palette = ["var(--brand)", "#5e5ce6", "#bf5af2", "#40c8e0", "#30c05a", "#a2845e"];

const typeIcons: Record<ContextItemType, Icon> = {
  file: FileText,
  doc: BookOpenText,
  chat: ChatsCircle,
};

const defaultTypeLabels: Record<ContextItemType, string> = {
  file: "Files",
  doc: "Docs",
  chat: "Chats",
};

export const formatContextTokens = (n: number) =>
  n < 1000 ? `${Math.round(n)}` : `${(n / 1000).toFixed(n < 100_000 ? 1 : 0)}k`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const defaultUiLabels: ContextPickerLabels = {
  subtitle: (n, lim) => `${plural(n, "source")} · ${lim} token window`,
  ofLimitTokens: (lim) => `/ ${lim} tokens`,
  meterAria: "Context window",
  meterValueText: (u, l, p) => `${u} of ${l} tokens (${p}%)`,
  overWindow: (over) => `Over the window by ${over} tokens`,
  leftForAnswer: (left) => <>{left} left for the answer</>,
  searchPlaceholder: "Search files, docs, chats",
  searchAria: "Search sources",
  sourceTypeAria: "Source type",
  all: "All",
  sourcesAria: "Sources",
  relevantExcerpts: "Relevant excerpts",
  includeModeAria: (name) => `How to include ${name}`,
  full: "Full",
  excerpts: "Excerpts",
  tokensAria: (c) => `${c} tokens`,
  noMatches: (q) => <>Nothing matches &ldquo;{q}&rdquo;</>,
  selectedSummary: (count, tokens) => (
    <>
      {count} selected · {tokens} tokens
    </>
  ),
  clear: "Clear",
  attach: "Attach",
};

/** Item cost in its current mode. */
const costOf = (item: ContextItem, mode: ContextMode | undefined) =>
  mode === "excerpts" && item.excerpt ? item.excerpt.tokens : item.tokens;

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(initial);
  const current = value === undefined ? inner : value;
  const set = (next: T) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  return [current, set] as const;
}

/**
 * Picks what goes into the model's context before a question is sent: files,
 * docs and past chats, each with its token cost. Every pick takes its own
 * coloured stretch of the window bar, and long items can go in as the
 * excerpts the agent suggests instead of in full.
 */
export function ContextPicker({
  items,
  limit,
  reserved,
  selectedIds: selectedProp,
  defaultSelectedIds = [],
  onSelectedChange,
  modes: modesProp,
  defaultModes = {},
  onModesChange,
  highlightedId = null,
  onAttach,
  searchable = true,
  typeLabels,
  labels: labelOverrides,
  model,
  icon = Stack,
  title = "Add context",
  subtitle,
  formatTokens = formatContextTokens,
  className,
}: ContextPickerProps) {
  const ui = { ...defaultUiLabels, ...labelOverrides };
  const reduce = useReducedMotion();
  const uid = useId();
  const [selectedRaw, setSelected] = useControllable(
    selectedProp,
    defaultSelectedIds,
    onSelectedChange,
  );
  const [modes, setModes] = useControllable(modesProp, defaultModes, onModesChange);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | ContextItemType>("all");
  const [hoverId, setHoverId] = useState<string | null>(null);

  const byId = new Map(items.map((item, i) => [item.id, { item, i }]));
  const selected = selectedRaw.filter((id) => byId.has(id));
  const isSelected = (id: string) => selected.includes(id);
  const colorOf = (id: string) => {
    const hit = byId.get(id)!;
    return hit.item.color ?? palette[hit.i % palette.length];
  };

  const toggle = (id: string) =>
    setSelected(isSelected(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const setMode = (id: string, mode: ContextMode) => setModes({ ...modes, [id]: mode });

  // Bar geometry, in tokens. Past the limit the scale stretches and the limit
  // becomes a marker, so the overflow stays visible instead of clipping.
  const base = reserved?.tokens ?? 0;
  const costs = selected.map((id) => costOf(byId.get(id)!.item, modes[id]));
  const segments = selected.map((id, i) => {
    const start = base + costs.slice(0, i).reduce((a, b) => a + b, 0);
    return { id, start, end: start + costs[i], tokens: costs[i], color: colorOf(id) };
  });
  const used = base + costs.reduce((a, b) => a + b, 0);
  const over = used > limit;
  const domain = Math.max(limit, used);
  const percent = Math.round((used / limit) * 100);

  const trackRef = useRef<HTMLDivElement>(null);
  const [trackW, setTrackW] = useState(0);
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setTrackW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const px = (tokens: number) => (tokens / domain) * trackW;
  // A clip from `start` to `end`, 1px in on each side so neighbours read apart.
  const clip = (start: number, end: number) => {
    const l = px(start) + (start > 0 ? 1 : 0);
    const r = trackW - px(end) + (end < domain ? 1 : 0);
    return `inset(0px ${Math.max(0, r).toFixed(2)}px 0px ${Math.max(0, l).toFixed(2)}px round 3px)`;
  };
  const collapsed = (pos: number) => clip(pos, pos);

  const activeId = hoverId ?? highlightedId;
  const activeSeg = segments.find((s) => s.id === activeId) ?? null;
  // The readout follows a hover; the agent's pointer gives way to an overflow warning.
  const readoutSeg = hoverId || !over ? activeSeg : null;
  const activeItem = readoutSeg ? byId.get(readoutSeg.id)!.item : null;

  const labels = { ...defaultTypeLabels, ...typeLabels };
  const presentTypes = (Object.keys(labels) as ContextItemType[]).filter((t) =>
    items.some((item) => item.type === t),
  );
  const q = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      (filter === "all" || item.type === filter) &&
      (!q ||
        item.name.toLowerCase().includes(q) ||
        item.detail?.toLowerCase().includes(q)),
  );

  const picked = used - base;

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-xl", className)}>
        <ShellHeader
          icon={icon}
          title={title}
          subtitle={subtitle ?? ui.subtitle(items.length, formatTokens(limit))}
          aside={model ? <Tag className="rounded-full px-2">{model}</Tag> : null}
        />

        <Panel className="p-4 @max-sm:p-3">
          {/* Window readout. */}
          <div className="mb-3 flex items-end justify-between gap-3">
            <p className="flex items-baseline gap-1.5">
              <span
                dir="ltr"
                className={cn(
                  "font-mono text-[1.75rem] leading-none font-medium tracking-tight transition-colors duration-200",
                  over && "text-negative",
                )}
              >
                <RollingNumber value={formatTokens(used)} />
              </span>
              <span className="text-[0.8125rem] text-muted-foreground">
                {ui.ofLimitTokens(formatTokens(limit))}
              </span>
            </p>
            <span
              dir="ltr"
              className={cn(
                "font-mono text-xs tabular-nums transition-colors duration-200",
                over ? "text-negative" : "text-muted-foreground",
              )}
            >
              <RollingNumber value={`${percent}%`} />
            </span>
          </div>

          {/* The bar: one clipped layer per segment, so widths morph on the compositor. */}
          <div
            ref={trackRef}
            dir="ltr"
            role="meter"
            aria-label={ui.meterAria}
            aria-valuemin={0}
            aria-valuemax={limit}
            aria-valuenow={used}
            aria-valuetext={ui.meterValueText(
              used.toLocaleString("en-US"),
              limit.toLocaleString("en-US"),
              percent,
            )}
            className="relative h-3 rounded-[4px] bg-foreground/[0.07]"
            onPointerLeave={() => setHoverId(null)}
          >
            {trackW > 0 && (
              <>
                {base > 0 && (
                  <motion.div
                    aria-hidden="true"
                    className="absolute inset-0 bg-foreground/25"
                    initial={false}
                    animate={{
                      clipPath: clip(0, base),
                      opacity: activeSeg ? 0.4 : 1,
                    }}
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  />
                )}
                <AnimatePresence initial={false}>
                  {segments.map((s) => (
                    <motion.div
                      key={s.id}
                      aria-hidden="true"
                      className="absolute inset-0"
                      style={{ background: s.color }}
                      initial={{ clipPath: collapsed(s.start), opacity: 1 }}
                      animate={{
                        clipPath: clip(s.start, s.end),
                        opacity: activeSeg && activeSeg.id !== s.id ? 0.35 : 1,
                      }}
                      exit={{
                        clipPath: collapsed(s.start),
                        opacity: 0,
                        transition: { duration: 0.22, ease: EASE_OUT },
                      }}
                      transition={{ duration: reduce ? 0 : 0.3, ease: EASE_OUT }}
                      onPointerEnter={() => setHoverId(s.id)}
                    />
                  ))}
                </AnimatePresence>
                {/* Past the limit: hatched, with the limit as a marker. */}
                <AnimatePresence>
                  {over && (
                    <motion.div
                      key="over"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 rounded-r-[4px] bg-[repeating-linear-gradient(135deg,var(--negative)_0_2px,transparent_2px_5px)]"
                      style={{ left: px(limit) }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.9 }}
                      exit={{ opacity: 0, transition: exit }}
                      transition={enter}
                    />
                  )}
                </AnimatePresence>
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -top-1 -bottom-1 w-0.5 rounded-full bg-foreground transition-[opacity,translate] duration-300",
                    over ? "opacity-100" : "opacity-0",
                  )}
                  style={{
                    left: 0,
                    translate: `${px(limit) - 1}px 0`,
                    transitionTimingFunction: CSS_EASE_OUT,
                  }}
                />
              </>
            )}
          </div>

          {/* Readout under the bar: the hovered segment, else what's left. */}
          <div className="relative mt-2.5 h-4 text-xs" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={activeItem ? `seg-${activeItem.id}` : over ? "over" : "left"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: enter }}
                exit={{ opacity: 0, y: -4, transition: exit }}
                className="flex min-w-0 items-center gap-1.5 truncate"
              >
                {activeItem && readoutSeg ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-[2px]"
                      style={{ background: readoutSeg.color }}
                    />
                    <span className="truncate">
                      {activeItem.type === "file" ? (
                        <span dir="ltr">{activeItem.name}</span>
                      ) : (
                        activeItem.name
                      )}
                    </span>
                    <span
                      dir="ltr"
                      className="shrink-0 font-mono text-muted-foreground tabular-nums"
                    >
                      {formatTokens(readoutSeg.tokens)} ·{" "}
                      {Math.max(1, Math.round((readoutSeg.tokens / limit) * 100))}%
                    </span>
                  </>
                ) : over ? (
                  <span className="flex items-center gap-1.5 text-negative">
                    <Warning
                      weight="fill"
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    {ui.overWindow(formatTokens(used - limit))}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    {reserved && (
                      <>
                        <span
                          aria-hidden="true"
                          className="me-1.5 inline-block size-2 rounded-[2px] bg-foreground/25"
                        />
                        {reserved.label}{" "}
                        <span dir="ltr" className="font-mono tabular-nums">
                          {formatTokens(reserved.tokens)}
                        </span>{" "}
                        ·{" "}
                      </>
                    )}
                    {ui.leftForAnswer(
                      <span dir="ltr" className="font-mono tabular-nums">
                        {formatTokens(limit - used)}
                      </span>,
                    )}
                  </span>
                )}
              </motion.p>
            </AnimatePresence>
          </div>
        </Panel>

        <Panel className="mt-1.5 p-1.5">
          {searchable && (
            <div className="flex flex-wrap items-center gap-2 p-1.5 pb-2">
              <label className="flex h-8 min-w-40 flex-1 items-center gap-2 rounded-full bg-foreground/[0.05] px-3 text-muted-foreground transition-colors duration-150 focus-within:bg-foreground/[0.08] focus-within:text-foreground">
                <MagnifyingGlass
                  weight="bold"
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={ui.searchPlaceholder}
                  aria-label={ui.searchAria}
                  className="h-full min-w-0 flex-1 bg-transparent text-[0.8125rem] text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
                />
              </label>
              {presentTypes.length > 1 && (
                <Segmented<"all" | ContextItemType>
                  label={ui.sourceTypeAria}
                  value={filter}
                  onValueChange={setFilter}
                  options={[
                    { value: "all", label: ui.all },
                    ...presentTypes.map((t) => ({ value: t, label: labels[t] })),
                  ]}
                  className="@max-sm:w-full @max-sm:[&>button]:flex-1"
                />
              )}
            </div>
          )}

          <ul aria-label={ui.sourcesAria}>
            {visible.map((item) => {
              const on = isSelected(item.id);
              const mode = modes[item.id] ?? "full";
              const cost = costOf(item, mode);
              const hot = activeId === item.id && on;
              const color = colorOf(item.id);
              const TypeIcon = typeIcons[item.type];
              const excerpted = on && mode === "excerpts" && item.excerpt;
              return (
                <li
                  key={item.id}
                  onPointerEnter={() => on && setHoverId(item.id)}
                  onPointerLeave={() => setHoverId((h) => (h === item.id ? null : h))}
                  className={cn(
                    "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-2.5 py-2 transition-colors duration-150 has-focus-visible:bg-foreground/[0.06]",
                    hot && "bg-foreground/[0.05]",
                  )}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(item.id)}
                      onFocus={() => on && setHoverId(item.id)}
                      onBlur={() => setHoverId((h) => (h === item.id ? null : h))}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-[5px] text-white transition-colors duration-150",
                        !on && "bg-foreground/[0.12]",
                      )}
                      style={on ? { background: color } : undefined}
                    >
                      <Check
                        weight="bold"
                        className={cn(
                          "size-2.5 transition-[opacity,scale] duration-150",
                          on ? "scale-100 opacity-100" : "scale-75 opacity-0",
                        )}
                        style={{ transitionTimingFunction: CSS_EASE_OUT }}
                      />
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-foreground/[0.05] text-muted-foreground @max-sm:hidden"
                    >
                      <TypeIcon weight="fill" className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block truncate text-[0.8125rem] transition-colors duration-150",
                          on ? "text-foreground" : "text-foreground/80",
                        )}
                      >
                        {item.type === "file" ? (
                          <span dir="ltr">{item.name}</span>
                        ) : (
                          item.name
                        )}
                      </span>
                      <span className="relative block h-4 overflow-hidden text-xs">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={excerpted ? "excerpt" : "detail"}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0, transition: enter }}
                            exit={{ opacity: 0, y: -6, transition: exit }}
                            className={cn(
                              "flex items-center gap-1 truncate",
                              excerpted ? "text-brand" : "text-muted-foreground",
                            )}
                          >
                            {excerpted && (
                              <Sparkle
                                weight="fill"
                                className="size-3 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">
                              {excerpted
                                ? (item.excerpt?.note ?? ui.relevantExcerpts)
                                : item.detail}
                            </span>
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </span>
                  </label>

                  {on && item.excerpt && (
                    <div className="@max-sm:order-last @max-sm:basis-full @max-sm:ps-7">
                      <Segmented<ContextMode>
                        label={ui.includeModeAria(item.name)}
                        value={mode}
                        onValueChange={(m) => setMode(item.id, m)}
                        options={[
                          { value: "full", label: ui.full },
                          { value: "excerpts", label: ui.excerpts },
                        ]}
                        className="h-7 [&>button]:px-2.5 [&>button]:text-xs"
                      />
                    </div>
                  )}

                  <span
                    dir="ltr"
                    className={cn(
                      "w-12 shrink-0 text-end font-mono text-xs tabular-nums transition-colors duration-150",
                      on ? "text-foreground" : "text-muted-foreground",
                    )}
                    aria-label={ui.tokensAria(cost.toLocaleString("en-US"))}
                  >
                    <RollingNumber value={formatTokens(cost)} className="justify-end" />
                  </span>
                </li>
              );
            })}
            {!visible.length && (
              <li className="px-3 py-6 text-center text-[0.8125rem] text-muted-foreground">
                {ui.noMatches(query)}
              </li>
            )}
          </ul>
        </Panel>

        {onAttach && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ps-3 pe-1 pt-2.5 pb-0.5">
            <p
              id={`${uid}-total`}
              className="text-[0.8125rem] text-muted-foreground @max-sm:basis-full"
            >
              {ui.selectedSummary(
                <RollingNumber value={selected.length} />,
                <span dir="ltr" className="font-mono text-xs tabular-nums">
                  <RollingNumber value={formatTokens(picked)} />
                </span>,
              )}
            </p>
            <div className="flex items-center gap-2 @max-sm:w-full">
              <Button
                variant="quiet"
                disabled={!selected.length}
                onClick={() => setSelected([])}
                className="@max-sm:flex-1"
              >
                {ui.clear}
              </Button>
              <Button
                variant="primary"
                icon={Paperclip}
                iconWeight="bold"
                disabled={!selected.length || over}
                onClick={() => onAttach(selected, modes)}
                aria-describedby={`${uid}-total`}
                className="@max-sm:flex-[2]"
              >
                {ui.attach}
                <RollingNumber value={selected.length} />
              </Button>
            </div>
          </div>
        )}
      </Shell>
    </MotionConfig>
  );
}
