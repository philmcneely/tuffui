// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowsClockwise,
  Check,
  Copy,
  Key,
  LockSimple,
  Plus,
  Trash,
  Warning,
  type Icon,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/action-button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill, Tag } from "@/components/ui/status-pill";
import { Inset, Panel, Shell, ShellHeader } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { CSS_EASE_OUT, EASE_OUT, enter, exit, spring } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type ApiKeyScope = {
  value: string;
  label: string;
  /** One line on what the scope allows, shown under the chips while it is on. */
  description?: string;
  /** Marks a scope worth a second look (e.g. admin): its chip turns warning when on. */
  elevated?: boolean;
};

export type ApiKeyLifetime = {
  value: string;
  label: string;
  /** Shown next to the control while selected, e.g. "Expires Dec 13, 2026". */
  hint?: string;
};

export type ApiKeyDraft = { name: string; scopes: string[]; lifetime: string };

export type ApiKey = {
  id: string;
  name: string;
  /** The full secret. Revealed once, then masked; omit it for keys created earlier. */
  secret?: string;
  /** Start of the masked form, `sk-` in `sk-…a91f`. */
  prefix?: string;
  /** Last characters, shown in the masked form. */
  last4: string;
  scopes: string[];
  /** "Expires Dec 13, 2026" or "Never expires". */
  expires?: string;
  /** "2 min ago". */
  lastUsed?: string;
  /** Requests per bucket, oldest first, drawn as a sparkline. */
  usage?: number[];
  status?: "active" | "revoked";
};

export type ApiKeyCardLabels = {
  needsAccess: string;
  shownOnce: string;
  revoked: string;
  active: string;
  apiKeyTitle: (service: string) => string;
  requestedBy: (requester: string) => string;
  newKey: string;
  shownOnceHint: string;
  createKey: string;
  storedAsHashHint: string;
  done: string;
  neverExpires: string;
  rotate: string;
  revokedHint: string;
  nameField: string;
  scopesField: string;
  pickOneScope: string;
  expiresField: string;
  keyLifetimeAria: string;
  copyWarning: string;
  copyKey: string;
  copied: string;
  keyEndingIn: (last4: string) => string;
  lastUsed: (when: string) => string;
  usageLabel: string;
  holdToRevoke: string;
  revokeAria: string;
};

const defaultLabels: ApiKeyCardLabels = {
  needsAccess: "Needs access",
  shownOnce: "Shown once",
  revoked: "Revoked",
  active: "Active",
  apiKeyTitle: (service) => `${service} API key`,
  requestedBy: (requester) => `Requested by ${requester}`,
  newKey: "New key",
  shownOnceHint: "The key is shown once, after it is created.",
  createKey: "Create key",
  storedAsHashHint: "Stored as a hash, never shown again.",
  done: "Done",
  neverExpires: "Never expires",
  rotate: "Rotate",
  revokedHint: "Calls with this key now fail with 401.",
  nameField: "Name",
  scopesField: "Scopes",
  pickOneScope: "Pick at least one scope.",
  expiresField: "Expires",
  keyLifetimeAria: "Key lifetime",
  copyWarning: "Copy it now. You won't see this key again.",
  copyKey: "Copy key",
  copied: "Copied",
  keyEndingIn: (last4) => `Key ending in ${last4}`,
  lastUsed: (when) => `Last used ${when}`,
  usageLabel: "requests · 24 h",
  holdToRevoke: "Hold to revoke",
  revokeAria: "Revoke key: press and hold",
};

export type ApiKeyCardProps = {
  /** The service the key is for, e.g. "Linear". */
  service: string;
  serviceIcon?: Icon;
  /** Who asked for access, e.g. the agent's name. */
  requester?: string;
  /** Why access is needed, shown above the form. */
  reason?: React.ReactNode;
  scopes: ApiKeyScope[];
  lifetimes?: ApiKeyLifetime[];
  /** Controlled form. */
  draft?: ApiKeyDraft;
  defaultDraft?: Partial<ApiKeyDraft>;
  onDraftChange?: (draft: ApiKeyDraft) => void;
  /** The issued key. `null` shows the form. */
  apiKey?: ApiKey | null;
  /** Spinner on Create key while the key is issued. */
  creating?: boolean;
  /** Spinner on Rotate while the new key is issued. */
  rotating?: boolean;
  onCreate?: (draft: ApiKeyDraft) => void;
  /** Called after the secret is on the clipboard. */
  onCopy?: (secret: string) => void;
  /** Controlled copied state of the revealed secret. */
  copied?: boolean;
  /** Called when the secret is masked: Done, or `hideAfterCopyMs` after a copy. */
  onSecretHidden?: (key: ApiKey) => void;
  /** Masks the secret this long after it is copied. 0 keeps it until Done. */
  hideAfterCopyMs?: number;
  onRotate?: (key: ApiKey) => void;
  /** Called once Revoke has been held for `revokeHoldMs`. */
  onRevoke?: (key: ApiKey) => void;
  revokeHoldMs?: number;
  /** Label under the sparkline's total. */
  usageLabel?: string;
  /** Override UI strings for localization. */
  labels?: Partial<ApiKeyCardLabels>;
  className?: string;
};

const DEFAULT_LIFETIMES: ApiKeyLifetime[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "never", label: "Never" },
];

const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";

/**
 * A card in chat for issuing an API key to an agent: name, scopes as check
 * chips, a lifetime, then the key revealed once with a scramble and masked
 * after it is copied. An issued key shows its usage, last use, Rotate and a
 * hold-to-confirm Revoke.
 */
export function ApiKeyCard({
  service,
  serviceIcon = Key,
  requester,
  reason,
  scopes,
  lifetimes = DEFAULT_LIFETIMES,
  draft: draftProp,
  defaultDraft,
  onDraftChange,
  apiKey = null,
  creating = false,
  rotating = false,
  onCreate,
  onCopy,
  copied: copiedProp,
  onSecretHidden,
  hideAfterCopyMs = 1400,
  onRotate,
  onRevoke,
  revokeHoldMs = 1200,
  usageLabel,
  labels: labelOverrides,
  className,
}: ApiKeyCardProps) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const resolvedUsageLabel = usageLabel ?? labels.usageLabel;
  const [innerDraft, setInnerDraft] = useState<ApiKeyDraft>({
    name: defaultDraft?.name ?? `${requester ?? "agent"} · ${service}`,
    scopes: defaultDraft?.scopes ?? [],
    lifetime: defaultDraft?.lifetime ?? lifetimes[1]?.value ?? lifetimes[0]?.value,
  });
  const draft = draftProp ?? innerDraft;
  const setDraft = (patch: Partial<ApiKeyDraft>) => {
    const next = { ...draft, ...patch };
    if (draftProp === undefined) setInnerDraft(next);
    onDraftChange?.(next);
  };

  // A secret shows until it is hidden; a new key (rotation) reveals again.
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const revealed = !!apiKey?.secret && hiddenId !== apiKey.id;
  const copied = copiedProp ?? (!!apiKey && copiedId === apiKey.id);

  const hide = () => {
    if (!apiKey) return;
    setHiddenId(apiKey.id);
    onSecretHidden?.(apiKey);
  };
  // An effect event, so a new onSecretHidden from the parent doesn't restart the timer.
  const hideLater = useEffectEvent(hide);

  useEffect(() => {
    if (!revealed || !copied || hideAfterCopyMs <= 0) return;
    const t = setTimeout(hideLater, hideAfterCopyMs);
    return () => clearTimeout(t);
  }, [revealed, copied, hideAfterCopyMs]);

  const copy = async () => {
    if (!apiKey?.secret) return;
    try {
      await navigator.clipboard?.writeText(apiKey.secret);
    } catch {
      // Clipboard can be blocked; the callback still runs.
    }
    setCopiedId(apiKey.id);
    onCopy?.(apiKey.secret);
  };

  const view = !apiKey
    ? "form"
    : revealed
      ? "reveal"
      : apiKey.status === "revoked"
        ? "revoked"
        : "active";
  const scopeLabel = (v: string) => scopes.find((s) => s.value === v)?.label ?? v;

  const pill =
    view === "form" ? (
      <StatusPill tone="warning" size="sm">
        {labels.needsAccess}
      </StatusPill>
    ) : view === "reveal" ? (
      <StatusPill tone="brand" size="sm" icon={LockSimple}>
        {labels.shownOnce}
      </StatusPill>
    ) : view === "revoked" ? (
      <StatusPill tone="negative" size="sm">
        {labels.revoked}
      </StatusPill>
    ) : (
      <StatusPill tone="positive" size="sm">
        {labels.active}
      </StatusPill>
    );

  return (
    <MotionConfig reducedMotion="user">
      <Shell className={cn("max-w-md", className)}>
        <ShellHeader
          icon={serviceIcon}
          title={view === "form" ? labels.apiKeyTitle(service) : apiKey!.name}
          subtitle={
            view === "form"
              ? requester
                ? labels.requestedBy(requester)
                : labels.newKey
              : labels.apiKeyTitle(service)
          }
          aside={pill}
        />
        <Panel>
          <AutoHeight>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={view === "reveal" ? `reveal-${apiKey!.id}` : view}
                initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: enter }}
                exit={{ opacity: 0, filter: "blur(2px)", transition: exit }}
                className="p-4 @max-sm:p-3.5"
              >
                {view === "form" && (
                  <FormView
                    reason={reason}
                    scopes={scopes}
                    lifetimes={lifetimes}
                    draft={draft}
                    setDraft={setDraft}
                    labels={labels}
                  />
                )}
                {view === "reveal" && (
                  <RevealView
                    apiKey={apiKey!}
                    copied={copied}
                    onCopy={copy}
                    scopeLabel={scopeLabel}
                    labels={labels}
                  />
                )}
                {(view === "active" || view === "revoked") && (
                  <KeyView
                    apiKey={apiKey!}
                    scopeLabel={scopeLabel}
                    usageLabel={resolvedUsageLabel}
                    labels={labels}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </AutoHeight>
        </Panel>

        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-2 pt-2 pb-0.5 @max-sm:px-1.5">
          {view === "form" && (
            <>
              <p className="min-w-0 flex-1 ps-1 text-xs text-muted-foreground @max-sm:basis-full">
                {labels.shownOnceHint}
              </p>
              <Button
                variant="primary"
                icon={Key}
                loading={creating}
                disabled={!draft.scopes.length || !draft.name.trim()}
                onClick={() => onCreate?.(draft)}
                className="@max-sm:flex-1"
              >
                {labels.createKey}
              </Button>
            </>
          )}
          {view === "reveal" && (
            <>
              <p className="min-w-0 flex-1 ps-1 text-xs text-muted-foreground">
                {labels.storedAsHashHint}
              </p>
              <Button onClick={hide}>{labels.done}</Button>
            </>
          )}
          {view === "active" && (
            <>
              <p className="min-w-0 flex-1 ps-1 text-xs text-muted-foreground @max-sm:basis-full">
                {apiKey!.expires ?? labels.neverExpires}
              </p>
              <div className="flex gap-1.5 @max-sm:w-full">
                {onRotate && (
                  <Button
                    icon={ArrowsClockwise}
                    iconWeight="bold"
                    loading={rotating}
                    onClick={() => onRotate(apiKey!)}
                    className="@max-sm:flex-1"
                  >
                    {labels.rotate}
                  </Button>
                )}
                {onRevoke && (
                  <HoldButton
                    holdMs={revokeHoldMs}
                    onConfirm={() => onRevoke(apiKey!)}
                    label={labels.holdToRevoke}
                    ariaLabel={labels.revokeAria}
                    className="@max-sm:flex-1"
                  />
                )}
              </div>
            </>
          )}
          {view === "revoked" && (
            <p className="ps-1 text-xs text-muted-foreground">{labels.revokedHint}</p>
          )}
        </div>
      </Shell>
    </MotionConfig>
  );
}

function FormView({
  reason,
  scopes,
  lifetimes,
  draft,
  setDraft,
  labels,
}: {
  reason?: React.ReactNode;
  scopes: ApiKeyScope[];
  lifetimes: ApiKeyLifetime[];
  draft: ApiKeyDraft;
  setDraft: (patch: Partial<ApiKeyDraft>) => void;
  labels: ApiKeyCardLabels;
}) {
  const labelId = useId();
  const on = scopes.filter((s) => draft.scopes.includes(s.value));
  const lifetime = lifetimes.find((l) => l.value === draft.lifetime);
  const toggle = (value: string) =>
    setDraft({
      scopes: draft.scopes.includes(value)
        ? draft.scopes.filter((s) => s !== value)
        : // Keep the order the scopes are listed in.
          scopes
            .map((s) => s.value)
            .filter((s) => s === value || draft.scopes.includes(s)),
    });

  return (
    <div className="flex flex-col gap-4">
      {reason && <p className="text-[0.8125rem] leading-relaxed text-pretty">{reason}</p>}
      <TextField
        label={labels.nameField}
        value={draft.name}
        onChange={(e) => setDraft({ name: e.target.value })}
        spellCheck={false}
      />
      <div className="flex flex-col gap-1.5">
        <p id={labelId} className="px-1 text-[0.8125rem] font-medium">
          {labels.scopesField}
        </p>
        <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
          {scopes.map((scope) => {
            const checked = draft.scopes.includes(scope.value);
            return (
              <button
                key={scope.value}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(scope.value)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full ps-2.5 pe-3.5 font-mono text-[0.8125rem] transition-[background-color,color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.97]",
                  !checked &&
                    "bg-foreground/[0.06] text-muted-foreground hover:bg-foreground/[0.09] hover:text-foreground",
                  checked &&
                    (scope.elevated
                      ? "bg-warning/15 text-warning"
                      : "bg-brand/15 text-brand"),
                )}
              >
                <span className="relative size-3.5" aria-hidden="true">
                  <Plus
                    weight="bold"
                    className={cn(
                      "absolute inset-0 size-3.5 transition-[opacity,rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      checked && "rotate-90 opacity-0",
                    )}
                  />
                  <Check
                    weight="bold"
                    className={cn(
                      "absolute inset-0 size-3.5 transition-[opacity,rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      !checked && "-rotate-90 opacity-0",
                    )}
                  />
                </span>
                <span dir="ltr">{scope.label}</span>
              </button>
            );
          })}
        </div>
        <div className="min-h-[1.125rem] px-1 text-xs text-muted-foreground">
          {on.length === 0 ? (
            <p>{labels.pickOneScope}</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {on
                .filter((s) => s.description)
                .map((s) => (
                  <li key={s.value} className={cn(s.elevated && "text-warning")}>
                    <span dir="ltr" className="font-mono">
                      {s.label}
                    </span>{" "}
                    · {s.description}
                  </li>
                ))}
            </ul>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="px-1 text-[0.8125rem] font-medium">{labels.expiresField}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Segmented
            label={labels.keyLifetimeAria}
            options={lifetimes.map((l) => ({ value: l.value, label: l.label }))}
            value={draft.lifetime}
            onValueChange={(v) => setDraft({ lifetime: v })}
          />
          {lifetime?.hint && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {lifetime.hint}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function RevealView({
  apiKey,
  copied,
  onCopy,
  scopeLabel,
  labels,
}: {
  apiKey: ApiKey;
  copied: boolean;
  onCopy: () => void;
  scopeLabel: (v: string) => string;
  labels: ApiKeyCardLabels;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-[0.8125rem] text-warning">
        <Warning weight="fill" className="size-4 shrink-0" aria-hidden="true" />
        {labels.copyWarning}
      </p>
      <Inset className="flex flex-col gap-3 p-3.5">
        <p dir="ltr" className="font-mono text-[0.8125rem] leading-relaxed break-all">
          <span className="sr-only">{apiKey.secret}</span>
          <Scramble text={apiKey.secret!} keep={apiKey.prefix?.length ?? 0} />
        </p>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap gap-1">
            {apiKey.scopes.map((s) => (
              <Tag key={s}>
                <span dir="ltr">{scopeLabel(s)}</span>
              </Tag>
            ))}
          </div>
          <Button
            variant={copied ? "secondary" : "primary"}
            icon={copied ? Check : Copy}
            iconWeight="bold"
            onClick={onCopy}
          >
            <span aria-live="polite">{copied ? labels.copied : labels.copyKey}</span>
          </Button>
        </div>
      </Inset>
    </div>
  );
}

function KeyView({
  apiKey,
  scopeLabel,
  usageLabel,
  labels,
}: {
  apiKey: ApiKey;
  scopeLabel: (v: string) => string;
  usageLabel: string;
  labels: ApiKeyCardLabels;
}) {
  const revoked = apiKey.status === "revoked";
  const usage = apiKey.usage ?? [];
  const total = usage.reduce((a, n) => a + n, 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <p
          className={cn(
            "min-w-0 flex-1 truncate font-mono text-[0.9375rem]",
            revoked && "text-muted-foreground line-through",
          )}
          aria-label={labels.keyEndingIn(apiKey.last4)}
        >
          <span dir="ltr">
            {apiKey.prefix ?? "sk-"}…{apiKey.last4}
          </span>
        </p>
        <div className="flex shrink-0 gap-1">
          {apiKey.scopes.map((s) => (
            <Tag key={s}>
              <span dir="ltr">{scopeLabel(s)}</span>
            </Tag>
          ))}
        </div>
      </div>
      {usage.length > 1 && (
        <Inset className={cn("px-3.5 pt-3 pb-2.5", revoked && "opacity-60")}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="flex items-baseline gap-1.5">
              <span dir="ltr" className="text-lg leading-none font-medium tabular-nums">
                <RollingNumber value={total} />
              </span>
              <span className="text-xs whitespace-nowrap text-muted-foreground">
                {usageLabel}
              </span>
            </p>
            {apiKey.lastUsed && (
              <p className="shrink-0 text-xs text-muted-foreground">
                {labels.lastUsed(apiKey.lastUsed)}
              </p>
            )}
          </div>
          <Sparkline values={usage} className="mt-2.5 h-10 w-full" />
        </Inset>
      )}
    </div>
  );
}

/** Characters cycle through random glyphs and settle left to right on the real key. */
function Scramble({ text, keep }: { text: string; keep: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(() =>
    reduce ? text : text.slice(0, keep) + "·".repeat(Math.max(0, text.length - keep)),
  );

  useEffect(() => {
    if (reduce) {
      setShown(text);
      return;
    }
    const duration = 700;
    const start = performance.now();
    let last = 0;
    let frame = requestAnimationFrame(function tick(now) {
      const t = (now - start) / duration;
      // Repaint the noise every ~40ms; faster reads as flicker, not letters.
      if (now - last > 40 || t >= 1) {
        last = now;
        const settled = keep + Math.floor((text.length - keep) * Math.min(1, t));
        let next = text.slice(0, settled);
        for (let i = settled; i < text.length; i++) {
          next += CHARSET[Math.floor(Math.random() * CHARSET.length)];
        }
        setShown(next);
      }
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [text, keep, reduce]);

  return <span aria-hidden="true">{shown}</span>;
}

function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const W = 200;
  const H = 40;
  const max = Math.max(1, ...values);
  const pts = values.map(
    (v, i) =>
      [(i / Math.max(1, values.length - 1)) * W, H - 2 - (v / max) * (H - 6)] as const,
  );
  const line = pts
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const ly = pts[pts.length - 1][1];
  return (
    // The dot sits outside the stretched SVG so it stays round at any width.
    <div dir="ltr" className={cn("relative", className)} aria-hidden="true">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="size-full overflow-visible"
      >
        <motion.path
          initial={false}
          animate={{ d: area }}
          transition={spring}
          className="fill-brand/12"
        />
        <motion.path
          initial={false}
          animate={{ d: line }}
          transition={spring}
          fill="none"
          strokeWidth={1.5}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-brand"
        />
      </svg>
      <span
        className="absolute right-0 size-[5px] translate-x-1/2 -translate-y-1/2 rounded-full bg-brand"
        style={{
          top: `${(ly / H) * 100}%`,
          transition: `top 300ms ${CSS_EASE_OUT}`,
        }}
      />
    </div>
  );
}

/**
 * Danger button that confirms by holding: a solid fill wipes across with
 * clip-path while pressed and snaps back on release. Enter or Space held from
 * the keyboard work the same way.
 */
function HoldButton({
  holdMs,
  onConfirm,
  label,
  ariaLabel,
  className,
}: {
  holdMs: number;
  onConfirm: () => void;
  label: string;
  ariaLabel: string;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    clearTimeout(timer.current);
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      onConfirm();
    }, holdMs);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };

  const content = (
    <>
      <Trash weight="fill" className="size-3.5" aria-hidden="true" />
      {label}
    </>
  );

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") cancel();
      }}
      onBlur={cancel}
      className={cn(
        "relative inline-flex h-8 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full bg-negative/15 px-3.5 text-[0.8125rem] font-medium whitespace-nowrap text-negative transition-[scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.97]",
        className,
      )}
    >
      {content}
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center gap-1.5 bg-negative text-white"
        style={{
          clipPath: holding ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
          transition: holding
            ? `clip-path ${holdMs}ms linear`
            : `clip-path 200ms ${CSS_EASE_OUT}`,
        }}
      >
        {content}
      </span>
    </button>
  );
}

/** Animates its height to fit the content, so views of different sizes swap smoothly. */
function AutoHeight({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div
      initial={false}
      animate={{ height }}
      transition={{ duration: 0.24, ease: EASE_OUT }}
      className="overflow-hidden"
    >
      <div ref={ref}>{children}</div>
    </motion.div>
  );
}
