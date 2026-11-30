// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowUpRight,
  Check,
  CheckCircle,
  Copy,
  GitBranch,
  GitPullRequest,
  ListChecks,
  TerminalWindow,
} from "@phosphor-icons/react";
import { useInView } from "motion/react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/action-button";
import { Accordion } from "@/components/ui/disclosure";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill } from "@/components/ui/status-pill";
import { cn } from "@/lib/utils";
import { LiveMount, Monogram, Reveal, SectionHeader, Wordmark } from "./kiln-parts";

/* ------------------------------------------------------------------ */
/* Labels                                                              */
/* ------------------------------------------------------------------ */

export type KilnLandingLabels = {
  homeAria: string;
  navAria: string;
  navProduct: string;
  navHow: string;
  navPricing: string;
  navFaq: string;
  navDocs: string;
  signIn: string;
  startFree: string;
  openMenu: string;
  closeMenu: string;
  badgeText: string;
  headlineTop: string;
  headlineAccent: string;
  headlineEnd: string;
  heroBody: string;
  readDocs: string;
  heroNote: string;
  specTag: string;
  live: string;
  copied: string;
  copyInstall: string;
  logoStrip: string;
  productLabel: string;
  productTitle: string;
  productTitleMuted: string;
  productLede: string;
  howLabel: string;
  howTitle: string;
  howLede: string;
  stepPrefix: string;
  steps: { title: string; body: string }[];
  statsAria: string;
  stats: { label: string; note: string }[];
  pricingLabel: string;
  pricingTitle: string;
  pricingLede: string;
  billingAria: string;
  monthly: string;
  yearly: string;
  mostTeams: string;
  plans: {
    name: string;
    blurb: string;
    unit: string;
    cta: string;
    features: string[];
  }[];
  testimonialsAria: string;
  quotes: {
    quote: string;
    name: string;
    role: string;
    metricLabel?: string;
  }[];
  faqLabel: string;
  faqTitle: string;
  faqLede: string;
  faqItems: { q: string; a: string }[];
  finalTitle: string;
  finalSubtitle: string;
  footerBlurb: string;
  allSystemsNormal: string;
  footerColumns: { title: string; links: string[] }[];
  copyright: string;
  privacy: string;
  terms: string;
  dpa: string;
};

export const defaultKilnLabels: KilnLandingLabels = {
  homeAria: "Kiln home",
  navAria: "Main",
  navProduct: "Product",
  navHow: "How it works",
  navPricing: "Pricing",
  navFaq: "FAQ",
  navDocs: "Docs",
  signIn: "Sign in",
  startFree: "Start free",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  badgeText: "Ask-first steps and cost budgets",
  headlineTop: "Tickets in.",
  headlineAccent: "Green PRs",
  headlineEnd: "out.",
  heroBody:
    "Kiln is a coding agent that plans the change, edits your repo in a sandbox, runs your test suite and opens a PR only when CI passes. You review diffs, not drafts.",
  readDocs: "Read the docs",
  heroNote: "300 free agent-minutes · no card",
  specTag: "repo root",
  live: "live",
  copied: "Copied",
  copyInstall: "Copy install command",
  logoStrip: "Merging pull requests for 2,400+ engineering teams",
  productLabel: "Product",
  productTitle: "Every step is a diff you can read.",
  productTitleMuted: "Nothing ships on vibes.",
  productLede:
    "Kiln works in the open: the plan before it starts, each tool call while it runs, and a receipt when it's done. Stop it, rewind it or take over at any point.",
  howLabel: "How it works",
  howTitle: "Issue to merged in three passes.",
  howLede:
    "The same loop a careful engineer runs, without the context switching. You stay in review; Kiln does the typing.",
  stepPrefix: "step",
  steps: [
    {
      title: "Plan",
      body: "Point Kiln at an issue. It reads the code that matters, then proposes numbered steps with a token and time estimate for each. Reorder, cut or mark any step Ask first.",
    },
    {
      title: "Edit & test",
      body: "Edits land in an isolated microVM with your toolchain. Kiln runs the affected tests after every change and fixes what it broke before moving on.",
    },
    {
      title: "Pull request",
      body: "When the suite is green, Kiln pushes a branch and opens a PR with the plan, the diff summary and a cost receipt. Review comments go straight back to the agent.",
    },
  ],
  statsAria: "Kiln in numbers",
  stats: [
    { label: "pull requests merged", note: "since GA, Mar 2026" },
    { label: "pass CI on first push", note: "trailing 30 days" },
    { label: "median issue → PR", note: "p50, all plans" },
    { label: "fewer review rounds", note: "vs. human-only PRs" },
  ],
  pricingLabel: "Pricing",
  pricingTitle: "Pay for minutes the agent works, not seats it idles.",
  pricingLede:
    "Agent-minutes count sandbox wall-clock time while Kiln is running. Planning, waiting on you and review are free.",
  billingAria: "Billing period",
  monthly: "Monthly",
  yearly: "Yearly",
  mostTeams: "Most teams",
  plans: [
    {
      name: "solo",
      blurb: "For side projects and trying Kiln on a real repo.",
      unit: "forever",
      cta: "Start free",
      features: [
        "300 agent-minutes / month",
        "1 private repo",
        "1 run at a time",
        "Shared sandbox pool",
      ],
    },
    {
      name: "team",
      blurb: "For teams shipping Kiln PRs every day.",
      unit: "per seat / month",
      cta: "Start 14-day trial",
      features: [
        "4,000 pooled agent-minutes / seat",
        "Unlimited repos and branches",
        "6 parallel runs",
        "Ask-first rules and approvals",
        "Cost receipts per PR",
      ],
    },
    {
      name: "scale",
      blurb: "For orgs with compliance, VPC and audit needs.",
      unit: "per seat / month",
      cta: "Talk to us",
      features: [
        "Unlimited agent-minutes, fair use",
        "Bring-your-own-cloud sandboxes",
        "SSO, SCIM and audit log export",
        "Zero data retention",
        "99.9% uptime SLA",
      ],
    },
  ],
  testimonialsAria: "What teams say",
  quotes: [
    {
      quote:
        "We pointed Kiln at 212 stale lint and deprecation tickets on a Friday. By Monday 187 were merged, each with a plan and a green run attached. Review took one engineer half a day.",
      name: "Priya Raman",
      role: "Staff Engineer, Ferrous",
      metricLabel: "tickets merged over a weekend",
    },
    {
      quote:
        "The ask-first steps are the feature. It migrates the schema, then stops and waits before it touches a backfill.",
      name: "Tomás Ilić",
      role: "Platform Lead, Orbit Freight",
    },
    {
      quote:
        "Cost receipts on every PR ended the 'what is this costing us' meeting. It's $0.61 a PR, median.",
      name: "Hannah Okafor",
      role: "VP Engineering, Quillstack",
    },
  ],
  faqLabel: "FAQ",
  faqTitle: "Questions engineers ask first.",
  faqLede:
    "Security review in progress? The full sandbox and data-handling spec is in the docs, with our SOC 2 Type II report on request.",
  faqItems: [
    {
      q: "Does Kiln train on our code?",
      a: "No. Repository contents are used only to complete the run that read them. On Scale, zero data retention deletes prompts and sandbox disks when the run ends.",
    },
    {
      q: "Where does the code actually run?",
      a: "Each run gets a fresh microVM with your devcontainer or a detected toolchain, no network egress by default, and secrets scoped to that run. Scale can run sandboxes in your own cloud account.",
    },
    {
      q: "Can it push to main?",
      a: "Not unless you let it. By default Kiln only pushes to kiln/* branches and opens PRs. Branch protection, required reviews and CODEOWNERS apply exactly as they do to people.",
    },
    {
      q: "How are agent-minutes counted?",
      a: "Wall-clock time while a sandbox is executing — edits, builds, tests. Planning, waiting for an approval and idle time between review comments don't count.",
    },
    {
      q: "Which languages and frameworks work?",
      a: "Anything that builds in a Linux container. Kiln is tuned for TypeScript, Python, Go, Rust, Java and Ruby monorepos, and reads AGENTS.md and your CI config to learn the commands.",
    },
    {
      q: "Which models does it use?",
      a: "Kiln routes between frontier and small models per step: a large model to plan and review, faster ones for search and edits. Scale can pin models or bring its own keys.",
    },
  ],
  finalTitle: "Hand Kiln the backlog. Keep the interesting work.",
  finalSubtitle: "300 free agent-minutes a month. No card, no sales call.",
  footerBlurb:
    "The coding agent that plans, edits, tests and opens the pull request. Built for review, not for vibes.",
  allSystemsNormal: "All systems normal",
  footerColumns: [
    {
      title: "Product",
      links: ["Agent", "Sandboxes", "Approvals", "Receipts", "Changelog"],
    },
    {
      title: "Developers",
      links: ["Docs", "CLI reference", "kiln.toml", "API", "Status"],
    },
    { title: "Company", links: ["About", "Security", "Careers", "Contact"] },
  ],
  copyright: "© 2026 Kiln Systems, Inc. · a fictional product",
  privacy: "Privacy",
  terms: "Terms",
  dpa: "DPA",
};

/* ------------------------------------------------------------------ */
/* Shared                                                              */
/* ------------------------------------------------------------------ */

export const INSTALL = "npx kiln@latest init";

/** The one-line install command with a copy button. */
export function InstallCommand({
  className,
  copiedLabel = defaultKilnLabels.copied,
  copyLabel = defaultKilnLabels.copyInstall,
}: {
  className?: string;
  copiedLabel?: string;
  copyLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(INSTALL).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div
      dir="ltr"
      className={cn(
        "inline-flex h-9 items-center gap-3 rounded-full bg-foreground/[0.05] ps-4 pe-1 font-mono text-[0.8125rem]",
        className,
      )}
    >
      <span className="text-muted-foreground select-none" aria-hidden="true">
        $
      </span>
      <code className="truncate">{INSTALL}</code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? copiedLabel : copyLabel}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,scale] duration-150 ease-ui-out hover:bg-foreground/[0.07] hover:text-foreground active:scale-[0.94]"
      >
        {copied ? (
          <Check weight="bold" className="size-3.5 text-positive" aria-hidden="true" />
        ) : (
          <Copy weight="bold" className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export function Container({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[76rem] px-4 @md:px-8", className)}
      {...props}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Logo strip                                                          */
/* ------------------------------------------------------------------ */

const CUSTOMERS = [
  "Ferrous",
  "Quillstack",
  "Halcyon Labs",
  "Parallax Health",
  "Orbit Freight",
  "Tessellate",
];

export function LogoStrip({
  labels = defaultKilnLabels,
}: {
  labels?: KilnLandingLabels;
}) {
  return (
    <Container className="py-14 @3xl:py-16">
      <Reveal className="flex flex-col items-center gap-7">
        <p className="text-center font-mono text-xs text-muted-foreground">
          {labels.logoStrip}
        </p>
        <ul className="grid w-full grid-cols-2 justify-items-center gap-x-6 gap-y-6 @xl:grid-cols-3 @4xl:flex @4xl:justify-between">
          {CUSTOMERS.map((name) => (
            <li key={name}>
              <Monogram name={name} />
            </li>
          ))}
        </ul>
      </Reveal>
    </Container>
  );
}

/* ------------------------------------------------------------------ */
/* Feature bento                                                       */
/* ------------------------------------------------------------------ */

export type KilnFeature = {
  id: string;
  /** Short mono label above the title, e.g. "plan". */
  tag: string;
  title: string;
  caption: string;
  /** A live component, mounted the first time the tile scrolls into view. */
  preview: React.ReactNode;
  /** Columns out of 6 at wide widths. */
  span: 2 | 3 | 4;
};

const spans = { 2: "@4xl:col-span-2", 3: "@4xl:col-span-3", 4: "@4xl:col-span-4" };

export function FeatureBento({
  features,
  labels = defaultKilnLabels,
}: {
  features: KilnFeature[];
  labels?: KilnLandingLabels;
}) {
  return (
    <section id="product" className="pt-8 pb-20 @3xl:pt-12 @3xl:pb-28">
      <Container className="flex flex-col gap-12">
        <SectionHeader
          index="01"
          label={labels.productLabel}
          title={
            <>
              {labels.productTitle}{" "}
              <span className="text-muted-foreground">{labels.productTitleMuted}</span>
            </>
          }
          lede={labels.productLede}
        />
        <div className="grid grid-cols-1 gap-2 @2xl:grid-cols-2 @4xl:grid-cols-6">
          {features.map((f, i) => (
            <Reveal
              key={f.id}
              delay={(i % 3) * 0.06}
              className={cn(
                "flex min-w-0 flex-col overflow-hidden rounded-[1.375rem] bg-surface/60",
                spans[f.span],
                f.span === 4 && "@2xl:col-span-2",
              )}
            >
              <div className="flex flex-col gap-1.5 px-5 pt-5 pb-4 @md:px-6 @md:pt-6">
                <p className="font-mono text-[0.6875rem] tracking-wide text-brand uppercase">
                  {f.tag}
                </p>
                <h3 className="text-[1.0625rem] font-semibold tracking-[-0.01em]">
                  {f.title}
                </h3>
                <p className="max-w-md text-[0.875rem] leading-relaxed text-pretty text-muted-foreground">
                  {f.caption}
                </p>
              </div>
              <LiveMount className="relative mx-1.5 mt-auto h-[19rem] overflow-hidden rounded-t-2xl [mask-image:linear-gradient(to_bottom,black_78%,transparent)] @md:h-[22rem]">
                <div className="[&>*]:max-w-none">{f.preview}</div>
              </LiveMount>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                        */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    n: "01",
    icon: ListChecks,
    lines: [
      ["$", "kiln run ENG-4182"],
      ["›", "indexed 1,284 files · 38 relevant"],
      ["›", "plan: 6 steps · est. 4m · 19.2k tok"],
      ["?", "step 4 marked ask-first"],
    ],
  },
  {
    n: "02",
    icon: TerminalWindow,
    lines: [
      ["~", "services/billing/lib/idempotency.ts"],
      ["+", "142 −38 across 7 files"],
      ["✓", "pnpm test --filter billing · 64/64"],
      ["✓", "tsc --noEmit · 0 errors"],
    ],
  },
  {
    n: "03",
    icon: GitPullRequest,
    lines: [
      ["↑", "git push origin kiln/webhooks-v2"],
      ["#", "PR 2291 opened → billing-team"],
      ["✓", "checks 14/14 passed"],
      ["$", "run cost $0.84 · 4m 12s"],
    ],
  },
] as const;

const glyphTone: Record<string, string> = {
  "✓": "text-positive",
  "+": "text-positive",
  "?": "text-warning",
  $: "text-muted-foreground",
};

export function HowItWorks({
  labels = defaultKilnLabels,
}: {
  labels?: KilnLandingLabels;
}) {
  return (
    <section id="how" className="bg-surface/40 py-20 @3xl:py-28">
      <Container className="flex flex-col gap-12">
        <SectionHeader
          index="02"
          label={labels.howLabel}
          title={labels.howTitle}
          lede={labels.howLede}
        />
        <ol className="grid gap-2 @4xl:grid-cols-3">
          {STEPS.map((step, i) => {
            const copy = labels.steps[i] ?? defaultKilnLabels.steps[i];
            return (
              <li key={step.n} className="h-full">
                <Reveal
                  delay={i * 0.08}
                  className="flex h-full flex-col gap-5 rounded-[1.375rem] bg-background p-5 @md:p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-foreground/[0.06] text-foreground">
                      <step.icon weight="fill" className="size-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {labels.stepPrefix}{" "}
                      <span dir="ltr" className="inline-block">
                        <span className="text-foreground">{step.n}</span> / 03
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-xl font-semibold tracking-[-0.02em]">
                      {copy.title}
                    </h3>
                    <p className="text-[0.875rem] leading-relaxed text-pretty text-muted-foreground">
                      {copy.body}
                    </p>
                  </div>
                  <pre
                    dir="ltr"
                    className="mt-auto overflow-x-auto rounded-xl bg-surface-inset p-3.5 font-mono text-[0.75rem] leading-[1.7]"
                  >
                    {step.lines.map(([glyph, text]) => (
                      <div key={text} className="flex gap-2.5 whitespace-pre">
                        <span className={cn("w-3 shrink-0 text-brand", glyphTone[glyph])}>
                          {glyph}
                        </span>
                        <span
                          className={
                            glyph === "$" && text.startsWith("kiln")
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }
                        >
                          {text}
                        </span>
                      </div>
                    ))}
                  </pre>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Stats band                                                          */
/* ------------------------------------------------------------------ */

const STATS = [
  { from: "0.0M", to: "1.8M" },
  { from: "00.0%", to: "94.2%" },
  { from: "0m 00s", to: "6m 12s" },
  { from: "00%", to: "38%" },
];

export function StatsBand({
  labels = defaultKilnLabels,
}: {
  labels?: KilnLandingLabels;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  return (
    <section aria-label={labels.statsAria} className="py-16 @3xl:py-20">
      <Container>
        <div ref={ref} className="grid grid-cols-2 gap-2 @4xl:grid-cols-4">
          {STATS.map((s, i) => {
            const copy = labels.stats[i] ?? defaultKilnLabels.stats[i];
            return (
              <div
                key={s.to}
                className="flex flex-col gap-2 rounded-[1.375rem] bg-surface/40 p-4 @md:p-6"
              >
                <span dir="ltr" className="mb-2 inline-block self-start">
                  <RollingNumber
                    value={seen ? s.to : s.from}
                    stagger={40}
                    className="font-mono text-[1.875rem] leading-none font-medium tracking-[-0.04em] @md:text-[2.5rem] @3xl:text-[3rem]"
                  />
                </span>
                <p className="text-[0.875rem] font-medium">{copy.label}</p>
                <p className="font-mono text-[0.6875rem] text-muted-foreground">
                  {copy.note}
                </p>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Pricing                                                             */
/* ------------------------------------------------------------------ */

type Billing = "monthly" | "yearly";

const PLANS = [
  { id: "solo", price: { monthly: 0, yearly: 0 }, featured: false },
  { id: "team", price: { monthly: 29, yearly: 23 }, featured: true },
  { id: "scale", price: { monthly: 79, yearly: 63 }, featured: false },
] as const;

export function Pricing({
  onStart,
  labels = defaultKilnLabels,
}: {
  onStart?: (plan: string) => void;
  labels?: KilnLandingLabels;
}) {
  const [billing, setBilling] = useState<Billing>("yearly");
  return (
    <section id="pricing" className="pt-8 pb-20 @3xl:pt-12 @3xl:pb-28">
      <Container className="flex flex-col gap-12">
        <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <SectionHeader
            index="03"
            label={labels.pricingLabel}
            title={labels.pricingTitle}
            lede={labels.pricingLede}
          />
          <Reveal className="shrink-0">
            <Segmented<Billing>
              label={labels.billingAria}
              size="md"
              value={billing}
              onValueChange={setBilling}
              options={[
                { value: "monthly", label: labels.monthly },
                {
                  value: "yearly",
                  label: (
                    <span className="flex items-center gap-1.5">
                      {labels.yearly}{" "}
                      <span dir="ltr" className="font-mono text-[0.6875rem] text-brand">
                        −20%
                      </span>
                    </span>
                  ),
                },
              ]}
            />
          </Reveal>
        </div>
        <div className="grid gap-2 @4xl:grid-cols-3">
          {PLANS.map((plan, i) => {
            const copy = labels.plans[i] ?? defaultKilnLabels.plans[i];
            const featured = plan.featured;
            return (
              <Reveal key={plan.id} delay={i * 0.06} className="h-full">
                <div
                  className={cn(
                    "flex h-full flex-col gap-6 rounded-[1.375rem] p-5 @md:p-6",
                    featured ? "bg-surface" : "bg-surface/40",
                  )}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-mono text-[0.9375rem] font-semibold">
                        {copy.name}
                      </h3>
                      {featured && (
                        <StatusPill tone="brand" size="sm">
                          {labels.mostTeams}
                        </StatusPill>
                      )}
                    </div>
                    <p className="text-[0.875rem] text-muted-foreground">{copy.blurb}</p>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span dir="ltr" className="inline-block">
                      <RollingNumber
                        value={`$${plan.price[billing]}`}
                        className="text-[2.75rem] leading-none font-semibold tracking-[-0.04em]"
                      />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {copy.unit}
                    </span>
                  </div>
                  <Button
                    variant={featured ? "primary" : "secondary"}
                    size="md"
                    className="w-full"
                    onClick={() => onStart?.(plan.id)}
                  >
                    {copy.cta}
                  </Button>
                  <ul className="flex flex-col gap-2.5">
                    {copy.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-[0.875rem]">
                        <Check
                          weight="bold"
                          className={cn(
                            "mt-[0.2rem] size-3.5 shrink-0",
                            featured ? "text-brand" : "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Testimonials                                                        */
/* ------------------------------------------------------------------ */

function Initials({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.08] text-xs font-semibold"
    >
      {name
        .split(" ")
        .map((w) => w[0])
        .join("")}
    </span>
  );
}

export function Testimonials({
  labels = defaultKilnLabels,
}: {
  labels?: KilnLandingLabels;
}) {
  const quotes = labels.quotes.length ? labels.quotes : defaultKilnLabels.quotes;
  const [lead, ...rest] = quotes;
  return (
    <section
      aria-label={labels.testimonialsAria}
      className="bg-surface/40 py-20 @3xl:py-28"
    >
      <Container className="grid gap-2 @4xl:grid-cols-[1.35fr_1fr]">
        <Reveal className="h-full">
          <figure className="flex h-full flex-col justify-between gap-10 rounded-[1.375rem] bg-background p-6 @md:p-9">
            <blockquote className="text-[1.375rem] leading-[1.35] font-medium tracking-[-0.02em] text-balance @3xl:text-[1.75rem]">
              “{lead.quote}”
            </blockquote>
            <figcaption className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex items-center gap-3">
                <Initials name={lead.name} />
                <div>
                  <p className="text-[0.875rem] font-medium">{lead.name}</p>
                  <p className="text-[0.8125rem] text-muted-foreground">{lead.role}</p>
                </div>
              </div>
              {lead.metricLabel && (
                <div className="@md:text-end">
                  <p
                    dir="ltr"
                    className="font-mono text-2xl font-medium tracking-[-0.03em] text-brand"
                  >
                    187 / 212
                  </p>
                  <p className="font-mono text-[0.6875rem] text-muted-foreground">
                    {lead.metricLabel}
                  </p>
                </div>
              )}
            </figcaption>
          </figure>
        </Reveal>
        <div className="grid gap-2">
          {rest.map((q, i) => (
            <Reveal key={q.name} delay={0.06 * (i + 1)} className="h-full">
              <figure className="flex h-full flex-col justify-between gap-6 rounded-[1.375rem] bg-background p-6">
                <blockquote className="text-[1rem] leading-relaxed text-pretty">
                  “{q.quote}”
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <Initials name={q.name} />
                  <div>
                    <p className="text-[0.875rem] font-medium">{q.name}</p>
                    <p className="text-[0.8125rem] text-muted-foreground">{q.role}</p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ                                                                 */
/* ------------------------------------------------------------------ */

const FAQ_IDS = ["train", "where", "main", "minutes", "stack", "models"] as const;

export function Faq({ labels = defaultKilnLabels }: { labels?: KilnLandingLabels }) {
  const items = labels.faqItems.length ? labels.faqItems : defaultKilnLabels.faqItems;
  return (
    <section id="faq" className="py-20 @3xl:py-28">
      <Container className="grid gap-10 @4xl:grid-cols-[1fr_1.4fr] @4xl:gap-16">
        <SectionHeader
          index="04"
          label={labels.faqLabel}
          title={labels.faqTitle}
          lede={labels.faqLede}
        />
        <Reveal>
          <Accordion
            defaultValue={["train"]}
            items={items.map((f, i) => ({
              id: FAQ_IDS[i] ?? `faq-${i}`,
              title: <span className="text-[0.9375rem]">{f.q}</span>,
              content: (
                <p className="max-w-xl text-[0.875rem] leading-relaxed text-pretty text-muted-foreground">
                  {f.a}
                </p>
              ),
            }))}
          />
        </Reveal>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Final CTA + footer                                                  */
/* ------------------------------------------------------------------ */

export function FinalCta({
  onStart,
  onDocs,
  labels = defaultKilnLabels,
}: {
  onStart?: () => void;
  onDocs?: () => void;
  labels?: KilnLandingLabels;
}) {
  return (
    <section className="pb-20 @3xl:pb-28">
      <Container>
        <Reveal>
          <div className="relative flex flex-col items-start gap-8 overflow-hidden rounded-[1.75rem] bg-surface px-6 py-12 @md:px-10 @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:px-14 @3xl:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--color-foreground)_1px,transparent_1px)] [mask-image:linear-gradient(to_left,black,transparent_70%)] [background-size:20px_20px] opacity-[0.07]"
            />
            <div className="relative flex max-w-xl flex-col gap-4">
              <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <GitBranch
                  weight="bold"
                  className="size-3.5 text-brand"
                  aria-hidden="true"
                />
                <span dir="ltr">kiln/your-backlog</span>
              </p>
              <h2 className="text-[2.25rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance @3xl:text-[3.25rem]">
                {labels.finalTitle}
              </h2>
              <p className="text-[0.9375rem] text-muted-foreground">
                {labels.finalSubtitle}
              </p>
            </div>
            <div className="relative flex w-full flex-col gap-3 @md:w-auto">
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" size="md" onClick={onStart} className="px-5">
                  {labels.startFree}
                </Button>
                <Button variant="secondary" size="md" onClick={onDocs}>
                  {labels.readDocs}
                </Button>
              </div>
              <InstallCommand
                className="max-w-full"
                copiedLabel={labels.copied}
                copyLabel={labels.copyInstall}
              />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

export function Footer({ labels = defaultKilnLabels }: { labels?: KilnLandingLabels }) {
  const columns = labels.footerColumns.length
    ? labels.footerColumns
    : defaultKilnLabels.footerColumns;
  return (
    <footer className="bg-surface/40 pt-14 pb-10">
      <Container className="flex flex-col gap-12">
        <div className="grid gap-10 @3xl:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex flex-col items-start gap-4">
            <Wordmark />
            <p className="max-w-xs text-[0.8125rem] leading-relaxed text-muted-foreground">
              {labels.footerBlurb}
            </p>
            <StatusPill tone="positive" size="sm" icon={CheckCircle}>
              {labels.allSystemsNormal}
            </StatusPill>
          </div>
          <div className="grid grid-cols-2 gap-8 @xl:grid-cols-3 @3xl:col-span-3">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
                <p className="font-mono text-[0.6875rem] text-muted-foreground uppercase">
                  {col.title}
                </p>
                <ul className="flex flex-col gap-2">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        onClick={(e) => e.preventDefault()}
                        className="text-[0.875rem] text-muted-foreground transition-colors duration-150 hover:text-foreground"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 font-mono text-[0.6875rem] text-muted-foreground @xl:flex-row @xl:items-center @xl:justify-between">
          <p>{labels.copyright}</p>
          <p className="flex items-center gap-4">
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="hover:text-foreground"
            >
              {labels.privacy}
            </a>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="hover:text-foreground"
            >
              {labels.terms}
            </a>
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              {labels.dpa}{" "}
              <ArrowUpRight weight="bold" className="size-3" aria-hidden="true" />
            </a>
          </p>
        </div>
      </Container>
    </footer>
  );
}
