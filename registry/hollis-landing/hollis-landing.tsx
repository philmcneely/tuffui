// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import {
  ArrowRight,
  ArrowsClockwise,
  BookOpenText,
  Check,
  ClockCountdown,
  List,
  Phone,
  Play,
  ShieldCheck,
  Smiley,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/action-button";
import { Avatar } from "@/components/ui/agent-avatar";
import { Accordion } from "@/components/ui/disclosure";
import { Slider } from "@/components/ui/range-slider";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Segmented } from "@/components/ui/segmented-control";
import { StatusPill } from "@/components/ui/status-pill";
import { EASE_OUT } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";
import {
  ActionsMoment,
  HandoffMoment,
  HeroMoment,
  InsightsMoment,
  VoiceMoment,
  type HollisMomentsLabels,
} from "./moments";

export type { HollisMomentsLabels } from "./moments";

export type HollisLandingLabels = {
  homeAria: string;
  navAria: string;
  navProduct: string;
  navHow: string;
  navCustomers: string;
  navPricing: string;
  navFaq: string;
  signIn: string;
  bookDemo: string;
  openMenu: string;
  closeMenu: string;
  heroPill: string;
  heroHeadlineStart: string;
  heroHeadlineAccent: string;
  heroHeadlineEnd: string;
  heroBody: string;
  hearCall: string;
  heroFootnote: string;
  logosAria: string;
  logosTitle: string;
  statsAria: string;
  stats: string[];
  statsFootnote: string;
  featuresEyebrow: string;
  featuresTitle: string;
  features: {
    eyebrow: string;
    title: string;
    body: string;
    points: string[];
  }[];
  stepsEyebrow: string;
  stepsTitle: string;
  steps: { title: string; body: string; meta: string }[];
  testimonialAria: string;
  testimonialQuote: string;
  testimonialAuthor: string;
  testimonialRole: string;
  testimonialStats: string[];
  pricingEyebrow: string;
  pricingTitle: string;
  pricingBody: string;
  usageHeading: string;
  billingAria: string;
  monthly: string;
  annual: string;
  conversationsLabel: string;
  estimatedPerMonth: string;
  resolvedByHollis: string;
  perResolution: string;
  savingsText: (saved: string, humanCost: string) => React.ReactNode;
  pricingFootnote: string;
  everythingIncluded: string;
  includedItems: string[];
  startPilot: string;
  faqEyebrow: string;
  faqTitle: string;
  faqBody: string;
  faqs: { title: string; content: string }[];
  finalTitle: string;
  finalBody: string;
  footerBlurb: string;
  footerColumns: { title: string; links: string[] }[];
  copyright: string;
  legal: string;
  moments?: {
    hero?: Partial<HollisMomentsLabels["hero"]>;
    voice?: Partial<HollisMomentsLabels["voice"]>;
    actions?: Partial<HollisMomentsLabels["actions"]>;
    handoff?: Partial<HollisMomentsLabels["handoff"]>;
    insights?: Partial<HollisMomentsLabels["insights"]>;
  };
};

const defaultLabels: HollisLandingLabels = {
  homeAria: "Hollis home",
  navAria: "Main",
  navProduct: "Product",
  navHow: "How it works",
  navCustomers: "Customers",
  navPricing: "Pricing",
  navFaq: "FAQ",
  signIn: "Sign in",
  bookDemo: "Book a demo",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  heroPill: "New: Hollis now answers your phone line",
  heroHeadlineStart: "Support that",
  heroHeadlineAccent: "resolves",
  heroHeadlineEnd: ", not just replies.",
  heroBody:
    "Hollis answers every chat and call in your brand's voice, issues refunds and rebookings inside the limits you set, and hands the hard ones to your team with the whole story attached.",
  hearCall: "Hear it take a call",
  heroFootnote: "Live in an afternoon · Pay per resolution · SOC 2 Type II",
  logosAria: "Customers",
  logosTitle: "Trusted by support teams answering 40 million conversations a year",
  statsAria: "Outcomes",
  stats: [
    "of conversations resolved without a person",
    "median first response, chat and voice",
    "average CSAT on conversations Hollis closes",
  ],
  statsFootnote: "Median across 212 Hollis teams, Q3 2026.",
  featuresEyebrow: "One agent, every conversation",
  featuresTitle: "Built to finish the job, not to deflect it.",
  features: [
    {
      eyebrow: "Chat and voice",
      title: "Picks up on the first ring. Every time.",
      body: "The same Hollis that answers your chat takes your calls — with a natural voice, room to be interrupted, and your policies behind every sentence. No phone tree, no hold music.",
      points: [
        "Handles barge-ins and changes of mind",
        "34 languages, matched to the caller",
        "Transcripts land in the same inbox as chat",
      ],
    },
    {
      eyebrow: "Takes action",
      title: "Refunds, rebookings, credits — inside your limits.",
      body: "Give Hollis the actions your team already takes and decide how far it can go alone. Small fixes happen on the spot; anything bigger waits for a yes from a person.",
      points: [
        "Auto-approve thresholds per action",
        "Risky requests queue for a teammate",
        "Every action logged with the reason",
      ],
    },
    {
      eyebrow: "Hands off cleanly",
      title: "When it needs a person, it arrives with the story.",
      body: "Hollis knows when to step back. Your teammate gets who the customer is, what they want, what's already been tried and a first reply ready to send — so nobody asks twice.",
      points: [
        "Warm transfers in under 10 seconds",
        "Routes by skill, language and queue",
        "Hand back to Hollis when you're done",
      ],
    },
    {
      eyebrow: "Gets better weekly",
      title: "Learns from your best replies, and tells you what's missing.",
      body: "Every handoff is a lesson. Hollis drafts new answers from how your team resolved them, flags questions your help center doesn't cover, and reports on outcomes — not ticket counts.",
      points: [
        "Drafts answers for you to approve",
        "Finds gaps in your help center",
        "Weekly outcome report to your inbox",
      ],
    },
  ],
  stepsEyebrow: "How it works",
  stepsTitle: "From sign-up to first resolution in an afternoon.",
  steps: [
    {
      title: "Connect your help center",
      body: "Point Hollis at your articles, macros and a year of solved tickets. It reads them in minutes and shows you what it learned.",
      meta: "About 15 minutes",
    },
    {
      title: "Set the guardrails",
      body: "Choose the actions it can take, the limits for each and when to bring in a person. Test it against real past conversations first.",
      meta: "About an hour",
    },
    {
      title: "Go live, gradually",
      body: "Start with 10% of chat, watch every reply in real time, then turn up the share and add voice when the numbers say so.",
      meta: "Same afternoon",
    },
  ],
  testimonialAria: "Customer story",
  testimonialQuote:
    "We stopped measuring how fast we close tickets and started counting the ones that never needed to exist. Hollis took the refund and delivery questions; my team got their afternoons back for the customers who really need a person.",
  testimonialAuthor: "Renée Castillo",
  testimonialRole: "VP Customer Experience, Larkspur Home",
  testimonialStats: [
    "of order questions resolved by Hollis",
    "cost per conversation in six months",
    "CSAT on refunds and rebookings",
  ],
  pricingEyebrow: "Pricing",
  pricingTitle: "Pay for resolutions. Handoffs are on us.",
  pricingBody:
    "No seats, no platform fee. If Hollis passes a conversation to your team, you don't pay for it.",
  usageHeading: "Usage",
  billingAria: "Billing period",
  monthly: "Monthly",
  annual: "Annual −15%",
  conversationsLabel: "Conversations per month",
  estimatedPerMonth: "Estimated per month",
  resolvedByHollis: "Resolved by Hollis",
  perResolution: "Per resolution",
  savingsText: (saved, humanCost) => (
    <>
      About{" "}
      <span dir="ltr" className="font-semibold text-brand tabular-nums">
        {saved}
      </span>{" "}
      less than handling them at <span dir="ltr">{humanCost}</span> a conversation.
    </>
  ),
  pricingFootnote:
    "Assumes a 74% resolution rate. $0.90 per resolution up to 2,000, $0.70 to 10,000, $0.50 after.",
  everythingIncluded: "Everything included",
  includedItems: [
    "Chat, email and voice channels",
    "Unlimited actions and approvals",
    "Warm handoff to any inbox",
    "Answer drafting and gap reports",
    "SSO, audit log and data residency",
    "A launch engineer for your first 30 days",
  ],
  startPilot: "Start a 14-day pilot",
  faqEyebrow: "FAQ",
  faqTitle: "What support leaders ask us.",
  faqBody:
    "Something else? Our team answers within a working day — by a person, we promise.",
  faqs: [
    {
      title: "What happens when Hollis doesn't know the answer?",
      content:
        "It says so and hands the conversation to a person, with a summary of what the customer wants and what it already checked. You set the confidence bar; below it, Hollis never guesses.",
    },
    {
      title: "Can it really issue refunds on its own?",
      content:
        "Only the ones you allow. Each action has its own limit — say, refunds up to $200 or one free rebooking per order. Anything above waits in an approval queue for a teammate, and every action can be undone for five minutes.",
    },
    {
      title: "Does voice need a new phone number?",
      content:
        "No. Forward your existing support line to Hollis or connect it to your current phone system. Callers can ask for a person at any point and are transferred with the transcript.",
    },
    {
      title: "Is our customer data used to train models?",
      content:
        "Never. Your conversations stay in your workspace, in the region you choose, and are deleted on your schedule. We're SOC 2 Type II and GDPR compliant, and sign DPAs on request.",
    },
    {
      title: "How do you decide a conversation was resolved?",
      content:
        "A conversation counts when the customer confirms it's sorted or doesn't come back about the same issue within 72 hours. Handoffs, abandoned chats and repeats are free.",
    },
    {
      title: "How long until we see results?",
      content:
        "Most teams go live on a slice of traffic the day they sign up and reach a 60% resolution rate within the first month, as Hollis learns from their team's replies.",
    },
  ],
  finalTitle: "Give your team its best hours back.",
  finalBody:
    "See Hollis answer your own help center questions in a 30‑minute demo. Most teams are live the same week.",
  footerBlurb:
    "The support agent that resolves, acts with approval and knows when to hand off.",
  footerColumns: [
    { title: "Product", links: ["Chat", "Voice", "Actions", "Handoff", "Reports"] },
    { title: "Company", links: ["About", "Customers", "Careers", "Press"] },
    { title: "Resources", links: ["Docs", "Security", "Status", "Changelog"] },
  ],
  copyright: "© 2026 Hollis Labs, Inc. A fictional product.",
  legal: "Privacy · Terms · Accessibility",
};

export type HollisLandingProps = {
  /** Play the product moments as they scroll into view. Off shows them finished. */
  autoplay?: boolean;
  /** Every "Book a demo" button. */
  onBookDemo?: () => void;
  onSignIn?: () => void;
  /** Override UI strings for localization. */
  labels?: Partial<HollisLandingLabels>;
  className?: string;
};

type SectionId = "product" | "how" | "customers" | "pricing" | "faq";

const customers = [
  "Larkspur Home",
  "Kestrel Air",
  "Oakmoor Bank",
  "Fernway Outdoor",
  "Pillar Health",
  "Tidewell",
  "Brightloom",
  "Quarry & Co",
];

/**
 * A full marketing page for a fictional support agent. It fills its parent and
 * scrolls inside itself, laying out by its own width with container queries,
 * so it works in a preview frame as well as full screen.
 */
export function HollisLanding({
  autoplay = true,
  onBookDemo,
  onSignIn,
  labels: labelOverrides,
  className,
}: HollisLandingProps) {
  const labels: HollisLandingLabels = { ...defaultLabels, ...labelOverrides };
  const scroller = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const reduce = useReducedMotion();

  const go = (id: SectionId | "top") => {
    setMenu(false);
    const root = scroller.current;
    if (!root) return;
    const target = id === "top" ? null : root.querySelector<HTMLElement>(`#hollis-${id}`);
    // Land the heading a little below the sticky nav, past the section's top padding.
    const pad = target ? parseFloat(getComputedStyle(target).paddingTop) : 0;
    root.scrollTo({
      top: target ? Math.max(target.offsetTop + pad - 64 - 40, 0) : 0,
      behavior: reduce ? "auto" : "smooth",
    });
  };

  return (
    <div
      ref={scroller}
      className={cn(
        "@container h-full w-full overflow-x-hidden overflow-y-auto overscroll-contain bg-background text-foreground",
        className,
      )}
    >
      <div className="relative">
        <Nav
          menu={menu}
          setMenu={setMenu}
          go={go}
          onBookDemo={onBookDemo}
          onSignIn={onSignIn}
          labels={labels}
        />
        <Hero autoplay={autoplay} onBookDemo={onBookDemo} go={go} labels={labels} />
        <Logos labels={labels} />
        <Stats still={!autoplay} labels={labels} />
        <Features autoplay={autoplay} labels={labels} />
        <Steps still={!autoplay} labels={labels} />
        <Testimonial still={!autoplay} labels={labels} />
        <Pricing still={!autoplay} onBookDemo={onBookDemo} labels={labels} />
        <Faq still={!autoplay} labels={labels} />
        <FinalCta still={!autoplay} onBookDemo={onBookDemo} labels={labels} />
        <Footer go={go} labels={labels} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Pieces */

function Container({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[74rem] px-5 @3xl:px-8", className)}
      {...props}
    />
  );
}

/** Fades content up once, the first time it scrolls into view. */
function Reveal({
  still,
  delay = 0,
  className,
  children,
}: {
  still?: boolean;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  if (still || reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: EASE_OUT, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[0.8125rem] font-medium tracking-wide text-brand">{children}</p>
  );
}

function Wordmark({ onClick, ariaLabel }: { onClick?: () => void; ariaLabel: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="flex items-center gap-2 rounded-full text-[1.0625rem] font-semibold tracking-[-0.02em]"
    >
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <rect width="24" height="24" rx="7.5" className="fill-foreground" />
        <path
          d="M8 7v10M16 7v10M8 12h8"
          className="stroke-background"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      Hollis
    </button>
  );
}

/* ------------------------------------------------------------------- Nav */

function Nav({
  menu,
  setMenu,
  go,
  onBookDemo,
  onSignIn,
  labels,
}: {
  menu: boolean;
  setMenu: (open: boolean) => void;
  go: (id: SectionId | "top") => void;
  onBookDemo?: () => void;
  onSignIn?: () => void;
  labels: HollisLandingLabels;
}) {
  const reduce = useReducedMotion();
  const nav: { id: SectionId; label: string }[] = [
    { id: "product", label: labels.navProduct },
    { id: "how", label: labels.navHow },
    { id: "customers", label: labels.navCustomers },
    { id: "pricing", label: labels.navPricing },
    { id: "faq", label: labels.navFaq },
  ];

  return (
    <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl">
      <Container className="flex h-16 items-center gap-6">
        <Wordmark onClick={() => go("top")} ariaLabel={labels.homeAria} />
        <nav
          aria-label={labels.navAria}
          className="hidden flex-1 items-center gap-1 @4xl:flex"
        >
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <Button
            variant="quiet"
            size="md"
            onClick={onSignIn}
            className="hidden @md:inline-flex"
          >
            {labels.signIn}
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={onBookDemo}
            className="hidden @md:inline-flex"
          >
            {labels.bookDemo}
          </Button>
          <IconButton
            icon={menu ? X : List}
            iconWeight="bold"
            size="md"
            label={menu ? labels.closeMenu : labels.openMenu}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
            className="@4xl:hidden"
          />
        </div>
      </Container>
      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0, y: reduce ? 0 : -8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } }}
            exit={{ opacity: 0, y: reduce ? 0 : -6, transition: { duration: 0.14 } }}
            className="absolute inset-x-0 top-16 bg-background @4xl:hidden"
          >
            <Container className="flex flex-col gap-1 pt-2 pb-6">
              {nav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className="flex items-center justify-between rounded-2xl px-3 py-3.5 text-start text-lg font-medium transition-colors duration-150 hover:bg-foreground/[0.04]"
                >
                  {item.label}
                  <ArrowRight
                    weight="bold"
                    className="size-4 text-muted-foreground rtl:rotate-180"
                    aria-hidden="true"
                  />
                </button>
              ))}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button size="md" onClick={onSignIn} className="h-11">
                  {labels.signIn}
                </Button>
                <Button variant="primary" size="md" onClick={onBookDemo} className="h-11">
                  {labels.bookDemo}
                </Button>
              </div>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ------------------------------------------------------------------ Hero */

function Hero({
  autoplay,
  onBookDemo,
  go,
  labels,
}: {
  autoplay: boolean;
  onBookDemo?: () => void;
  go: (id: SectionId) => void;
  labels: HollisLandingLabels;
}) {
  const reduce = useReducedMotion();
  const rise = (delay: number) =>
    !autoplay || reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, ease: EASE_OUT, delay },
        };

  return (
    <section aria-labelledby="hollis-hero" className="pt-12 @3xl:pt-20">
      <Container className="flex flex-col items-center text-center">
        <motion.div {...rise(0)}>
          <StatusPill tone="brand" icon={Phone}>
            {labels.heroPill}
          </StatusPill>
        </motion.div>
        <motion.h1
          id="hollis-hero"
          {...rise(0.06)}
          className="mt-6 max-w-[15ch] text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.04em] text-balance @3xl:text-[4.25rem] @5xl:text-[5.5rem]"
        >
          {labels.heroHeadlineStart}{" "}
          <span className="text-brand">{labels.heroHeadlineAccent}</span>
          {labels.heroHeadlineEnd}
        </motion.h1>
        <motion.p
          {...rise(0.12)}
          className="mt-6 max-w-[38rem] text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground @3xl:text-xl @3xl:leading-relaxed"
        >
          {labels.heroBody}
        </motion.p>
        <motion.div
          {...rise(0.18)}
          className="mt-9 flex w-full flex-col items-center justify-center gap-2.5 @md:w-auto @md:flex-row"
        >
          <Button
            variant="primary"
            size="md"
            onClick={onBookDemo}
            className="h-12 w-full px-6 text-[0.9375rem] @md:w-auto"
          >
            {labels.bookDemo}
          </Button>
          <Button
            size="md"
            icon={Play}
            onClick={() => go("product")}
            className="h-12 w-full px-6 text-[0.9375rem] @md:w-auto"
          >
            {labels.hearCall}
          </Button>
        </motion.div>
        <motion.p {...rise(0.24)} className="mt-5 text-[0.8125rem] text-muted-foreground">
          {labels.heroFootnote}
        </motion.p>
      </Container>

      <Container className="mt-14 @3xl:mt-16">
        <motion.div
          {...rise(0.3)}
          className="rounded-[1.75rem] bg-surface p-2 @3xl:rounded-[2.25rem] @3xl:p-3"
        >
          <HeroMoment autoplay={autoplay} labels={labels.moments?.hero} />
        </motion.div>
      </Container>
    </section>
  );
}

/* ----------------------------------------------------------------- Logos */

function Logos({ labels }: { labels: HollisLandingLabels }) {
  return (
    <section aria-label={labels.logosAria} className="pt-20 @3xl:pt-28">
      <Container>
        <p className="text-center text-[0.8125rem] text-muted-foreground">
          {labels.logosTitle}
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 @2xl:grid-cols-4">
          {customers.map((name) => (
            <li
              key={name}
              className="flex items-center justify-center gap-2.5 text-foreground/55"
            >
              <span
                aria-hidden="true"
                className="flex size-7 items-center justify-center rounded-lg bg-foreground/[0.07] text-[0.8125rem] font-semibold text-foreground/70"
              >
                {name[0]}
              </span>
              <span className="text-sm font-medium tracking-[-0.01em] @md:text-[0.9375rem]">
                {name}
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/* ----------------------------------------------------------------- Stats */

const statDefs = [
  { value: 74, format: (v: number) => `${v}%`, icon: Check },
  { value: 4, format: (v: number) => `${v}s`, icon: ClockCountdown },
  { value: 4.8, format: (v: number) => v.toFixed(1), icon: Smiley },
];

function Stats({ still, labels }: { still: boolean; labels: HollisLandingLabels }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const shown = still || inView;

  return (
    <section aria-label={labels.statsAria} className="pt-24 @3xl:pt-36">
      <Container>
        <div
          ref={ref}
          className="grid grid-cols-1 gap-2 rounded-[1.75rem] bg-surface p-2 @3xl:grid-cols-3 @3xl:rounded-[2.25rem] @3xl:p-3"
        >
          {statDefs.map((stat, i) => {
            const label = labels.stats[i] ?? defaultLabels.stats[i];
            return (
              <div
                key={stat.value}
                className="flex flex-col gap-6 rounded-[1.25rem] bg-surface-inset p-6 @3xl:gap-10 @3xl:rounded-[1.625rem] @3xl:p-8"
              >
                <stat.icon
                  weight="bold"
                  className="size-5 text-brand"
                  aria-hidden="true"
                />
                <div>
                  <p
                    dir="ltr"
                    className="inline-block text-[3.5rem] leading-none font-semibold tracking-[-0.04em] @5xl:text-[4.5rem]"
                  >
                    <RollingNumber
                      value={shown ? stat.value : 0}
                      format={stat.format}
                      stagger={60}
                    />
                  </p>
                  <p className="mt-3 max-w-[16rem] text-[0.9375rem] text-pretty text-muted-foreground">
                    {label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          {labels.statsFootnote}
        </p>
      </Container>
    </section>
  );
}

/* -------------------------------------------------------------- Features */

function Features({
  autoplay,
  labels,
}: {
  autoplay: boolean;
  labels: HollisLandingLabels;
}) {
  const moments = [
    <VoiceMoment key="voice" autoplay={autoplay} labels={labels.moments?.voice} />,
    <ActionsMoment key="actions" autoplay={autoplay} labels={labels.moments?.actions} />,
    <HandoffMoment key="handoff" autoplay={autoplay} labels={labels.moments?.handoff} />,
    <InsightsMoment
      key="insights"
      autoplay={autoplay}
      labels={labels.moments?.insights}
    />,
  ];

  return (
    <section
      id="hollis-product"
      aria-labelledby="hollis-product-title"
      className="pt-28 @3xl:pt-44"
    >
      <Container>
        <Reveal still={!autoplay} className="mx-auto max-w-[44rem] text-center">
          <Eyebrow>{labels.featuresEyebrow}</Eyebrow>
          <h2
            id="hollis-product-title"
            className="mt-4 text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance @3xl:text-[3.25rem]"
          >
            {labels.featuresTitle}
          </h2>
        </Reveal>

        <div className="mt-20 flex flex-col gap-24 @3xl:mt-28 @3xl:gap-36">
          {labels.features.map((feature, i) => (
            <div
              key={feature.title}
              className="grid grid-cols-1 items-center gap-10 @4xl:grid-cols-2 @4xl:gap-16"
            >
              <Reveal
                still={!autoplay}
                className={cn("max-w-[30rem]", i % 2 === 1 && "@4xl:order-2")}
              >
                <Eyebrow>{feature.eyebrow}</Eyebrow>
                <h3 className="mt-4 text-[1.875rem] leading-[1.1] font-semibold tracking-[-0.03em] text-balance @3xl:text-[2.5rem]">
                  {feature.title}
                </h3>
                <p className="mt-5 text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">
                  {feature.body}
                </p>
                <ul className="mt-7 flex flex-col gap-3">
                  {feature.points.map((point) => (
                    <li key={point} className="flex items-center gap-3 text-[0.9375rem]">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand">
                        <Check weight="bold" className="size-3" aria-hidden="true" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <div
                className={cn(
                  "flex min-h-[25rem] items-center justify-center rounded-[1.75rem] bg-surface-inset px-3 py-10 @md:px-8 @3xl:rounded-[2.25rem] @3xl:py-14",
                  i % 2 === 1 && "@4xl:order-1",
                )}
              >
                {moments[i]}
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

/* ----------------------------------------------------------------- Steps */

const stepIcons = [BookOpenText, ShieldCheck, ArrowsClockwise];

function Steps({ still, labels }: { still: boolean; labels: HollisLandingLabels }) {
  return (
    <section
      id="hollis-how"
      aria-labelledby="hollis-how-title"
      className="pt-28 @3xl:pt-44"
    >
      <Container>
        <Reveal still={still} className="max-w-[40rem]">
          <Eyebrow>{labels.stepsEyebrow}</Eyebrow>
          <h2
            id="hollis-how-title"
            className="mt-4 text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance @3xl:text-[3.25rem]"
          >
            {labels.stepsTitle}
          </h2>
        </Reveal>
        <ol className="mt-14 grid grid-cols-1 gap-2 @3xl:grid-cols-3">
          {labels.steps.map((step, i) => {
            const StepIcon = stepIcons[i] ?? BookOpenText;
            return (
              <li key={step.title}>
                <Reveal
                  still={still}
                  delay={i * 0.08}
                  className="flex h-full flex-col rounded-[1.75rem] bg-surface p-7 @3xl:p-8"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-foreground/[0.06] text-foreground">
                      <StepIcon weight="fill" className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-[2.5rem] leading-none font-semibold tracking-[-0.04em] text-foreground/15 tabular-nums">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-14 text-xl font-semibold tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">
                    {step.body}
                  </p>
                  <p className="mt-auto pt-8 text-[0.8125rem] font-medium text-brand">
                    {step.meta}
                  </p>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/* ----------------------------------------------------------- Testimonial */

const testimonialValues = ["81%", "−63%", "4.9"];

function Testimonial({ still, labels }: { still: boolean; labels: HollisLandingLabels }) {
  return (
    <section
      id="hollis-customers"
      aria-label={labels.testimonialAria}
      className="pt-28 @3xl:pt-44"
    >
      <Container>
        <Reveal still={still}>
          <figure className="grid grid-cols-1 gap-2 rounded-[1.75rem] bg-surface p-2 @3xl:rounded-[2.25rem] @3xl:p-3 @4xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="flex flex-col justify-between gap-12 rounded-[1.25rem] bg-surface-inset p-7 @3xl:rounded-[1.625rem] @3xl:p-12">
              <Sparkle weight="fill" className="size-6 text-brand" aria-hidden="true" />
              <blockquote className="text-[1.5rem] leading-[1.3] font-medium tracking-[-0.02em] text-balance @3xl:text-[2rem]">
                “{labels.testimonialQuote}”
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <Avatar name={labels.testimonialAuthor} size="lg" />
                <div>
                  <p className="font-medium">{labels.testimonialAuthor}</p>
                  <p className="text-sm text-muted-foreground">
                    {labels.testimonialRole}
                  </p>
                </div>
              </figcaption>
            </div>
            <dl className="grid grid-cols-1 gap-2 @2xl:grid-cols-3 @4xl:grid-cols-1">
              {testimonialValues.map((value, i) => {
                const label =
                  labels.testimonialStats[i] ?? defaultLabels.testimonialStats[i];
                return (
                  <div
                    key={value}
                    className={cn(
                      "flex flex-col justify-end rounded-[1.25rem] bg-surface-inset p-6 @3xl:rounded-[1.625rem] @3xl:p-7",
                    )}
                  >
                    <dt className="sr-only">{label}</dt>
                    <dd
                      dir="ltr"
                      className="inline-block self-start text-[2.25rem] leading-none font-semibold tracking-[-0.04em] @3xl:text-[2.75rem]"
                    >
                      {value}
                    </dd>
                    <dd className="mt-2 text-sm text-pretty text-muted-foreground">
                      {label}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </figure>
        </Reveal>
      </Container>
    </section>
  );
}

/* --------------------------------------------------------------- Pricing */

/** Price per resolved conversation, falling with volume. */
const tiers = [
  { upTo: 2_000, rate: 0.9 },
  { upTo: 10_000, rate: 0.7 },
  { upTo: Infinity, rate: 0.5 },
];
const RESOLVE_RATE = 0.74;
const HUMAN_COST = 6.5;

function priceFor(resolutions: number) {
  let left = resolutions;
  let from = 0;
  let total = 0;
  for (const tier of tiers) {
    const n = Math.min(left, tier.upTo - from);
    total += n * tier.rate;
    left -= n;
    from = tier.upTo;
    if (left <= 0) break;
  }
  return total;
}

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

function Pricing({
  still,
  onBookDemo,
  labels,
}: {
  still: boolean;
  onBookDemo?: () => void;
  labels: HollisLandingLabels;
}) {
  const [volume, setVolume] = useState(8_000);
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const resolutions = Math.round(volume * RESOLVE_RATE);
  const price = priceFor(resolutions) * (billing === "annual" ? 0.85 : 1);
  const perResolution = price / Math.max(resolutions, 1);
  const saved = Math.max(resolutions * HUMAN_COST - price, 0);

  return (
    <section
      id="hollis-pricing"
      aria-labelledby="hollis-pricing-title"
      className="pt-28 @3xl:pt-44"
    >
      <Container>
        <Reveal still={still} className="mx-auto max-w-[40rem] text-center">
          <Eyebrow>{labels.pricingEyebrow}</Eyebrow>
          <h2
            id="hollis-pricing-title"
            className="mt-4 text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance @3xl:text-[3.25rem]"
          >
            {labels.pricingTitle}
          </h2>
          <p className="mt-5 text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">
            {labels.pricingBody}
          </p>
        </Reveal>

        <Reveal still={still} className="mt-14">
          <div className="grid grid-cols-1 gap-2 rounded-[1.75rem] bg-surface p-2 @3xl:rounded-[2.25rem] @3xl:p-3 @4xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="flex flex-col rounded-[1.25rem] bg-surface-inset p-6 @3xl:rounded-[1.625rem] @3xl:p-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-[-0.01em]">
                  {labels.usageHeading}
                </h3>
                <Segmented
                  label={labels.billingAria}
                  value={billing}
                  onValueChange={setBilling}
                  options={[
                    { value: "monthly", label: labels.monthly },
                    { value: "annual", label: labels.annual },
                  ]}
                />
              </div>
              <div className="mt-10">
                <Slider
                  label={labels.conversationsLabel}
                  value={volume}
                  defaultValue={8_000}
                  onValueChange={setVolume}
                  min={500}
                  max={50_000}
                  step={500}
                  format={(v) => v.toLocaleString("en-US")}
                  marks={[
                    { value: 500, label: "500" },
                    { value: 25_000, label: "25k" },
                    { value: 50_000, label: "50k" },
                  ]}
                />
              </div>
              <div className="mt-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
                <div>
                  <p className="text-sm text-muted-foreground">
                    {labels.estimatedPerMonth}
                  </p>
                  <p
                    dir="ltr"
                    className="mt-1 inline-block text-[3.25rem] leading-none font-semibold tracking-[-0.04em] @3xl:text-[4rem]"
                  >
                    <RollingNumber value={usd(price)} />
                  </p>
                </div>
                <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
                  <dt className="text-muted-foreground">{labels.resolvedByHollis}</dt>
                  <dd dir="ltr" className="text-end tabular-nums">
                    {resolutions.toLocaleString("en-US")}
                  </dd>
                  <dt className="text-muted-foreground">{labels.perResolution}</dt>
                  <dd dir="ltr" className="text-end tabular-nums">
                    ${perResolution.toFixed(2)}
                  </dd>
                </dl>
              </div>
              <div className="mt-8 flex items-center gap-3 rounded-2xl bg-brand/10 px-4 py-3.5 text-[0.9375rem]">
                <Sparkle
                  weight="fill"
                  className="size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <p className="min-w-0 text-pretty">
                  {labels.savingsText(usd(saved), `$${HUMAN_COST.toFixed(2)}`)}
                </p>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                {labels.pricingFootnote}
              </p>
            </div>

            <div className="flex flex-col rounded-[1.25rem] bg-surface-inset p-6 @3xl:rounded-[1.625rem] @3xl:p-10">
              <h3 className="text-lg font-semibold tracking-[-0.01em]">
                {labels.everythingIncluded}
              </h3>
              <ul className="mt-6 flex flex-col gap-3.5">
                {labels.includedItems.map((line) => (
                  <li key={line} className="flex items-center gap-3 text-[0.9375rem]">
                    <Check
                      weight="bold"
                      className="size-4 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    {line}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-col gap-2 pt-10">
                <Button
                  variant="primary"
                  size="md"
                  onClick={onBookDemo}
                  className="h-12 text-[0.9375rem]"
                >
                  {labels.bookDemo}
                </Button>
                <Button size="md" className="h-12 text-[0.9375rem]">
                  {labels.startPilot}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------------- FAQ */

const faqIds = ["wrong", "actions", "voice", "data", "resolution", "time"];

function Faq({ still, labels }: { still: boolean; labels: HollisLandingLabels }) {
  return (
    <section
      id="hollis-faq"
      aria-labelledby="hollis-faq-title"
      className="pt-28 @3xl:pt-44"
    >
      <Container className="grid grid-cols-1 gap-10 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] @4xl:gap-16">
        <Reveal still={still}>
          <Eyebrow>{labels.faqEyebrow}</Eyebrow>
          <h2
            id="hollis-faq-title"
            className="mt-4 text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance @3xl:text-[3.25rem]"
          >
            {labels.faqTitle}
          </h2>
          <p className="mt-5 max-w-[22rem] text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">
            {labels.faqBody}
          </p>
        </Reveal>
        <Reveal still={still}>
          <div className="rounded-[1.75rem] bg-surface p-2 @3xl:p-3">
            <Accordion
              defaultValue={["wrong"]}
              items={labels.faqs.map((faq, i) => ({
                id: faqIds[i] ?? `faq-${i}`,
                title: (
                  <span className="block py-1 text-[0.9375rem] whitespace-normal">
                    {faq.title}
                  </span>
                ),
                content: (
                  <p className="text-[0.9375rem] leading-relaxed">{faq.content}</p>
                ),
              }))}
              className="[&>div]:px-1 [&>div]:py-1"
            />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ------------------------------------------------------------- Final CTA */

function FinalCta({
  still,
  onBookDemo,
  labels,
}: {
  still: boolean;
  onBookDemo?: () => void;
  labels: HollisLandingLabels;
}) {
  return (
    <section aria-labelledby="hollis-cta-title" className="pt-28 @3xl:pt-44">
      <Container>
        <Reveal still={still}>
          <div className="rounded-[1.75rem] bg-surface px-6 py-20 text-center @3xl:rounded-[2.25rem] @3xl:py-28">
            <div className="mx-auto flex max-w-[48rem] flex-col items-center">
              <h2
                id="hollis-cta-title"
                className="text-[2.25rem] leading-[1.04] font-semibold tracking-[-0.04em] text-balance @3xl:text-[4rem]"
              >
                {labels.finalTitle}
              </h2>
              <p className="mt-6 max-w-[30rem] text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">
                {labels.finalBody}
              </p>
              <div className="mt-9 flex w-full flex-col items-center justify-center gap-2.5 @md:w-auto @md:flex-row">
                <Button
                  variant="primary"
                  size="md"
                  onClick={onBookDemo}
                  className="h-12 w-full px-6 text-[0.9375rem] @md:w-auto"
                >
                  {labels.bookDemo}
                </Button>
                <Button
                  size="md"
                  className="h-12 w-full px-6 text-[0.9375rem] @md:w-auto"
                >
                  {labels.startPilot}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/* ---------------------------------------------------------------- Footer */

function Footer({
  go,
  labels,
}: {
  go: (id: SectionId | "top") => void;
  labels: HollisLandingLabels;
}) {
  return (
    <footer className="pt-28 pb-12 @3xl:pt-40">
      <Container>
        <div className="grid grid-cols-1 gap-12 @3xl:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div className="flex flex-col items-start gap-4">
            <Wordmark onClick={() => go("top")} ariaLabel={labels.homeAria} />
            <p className="max-w-[18rem] text-sm leading-relaxed text-muted-foreground">
              {labels.footerBlurb}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-6 @3xl:contents">
            {labels.footerColumns.map((col) => (
              <div key={col.title}>
                <p className="text-[0.8125rem] font-medium">{col.title}</p>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {col.links.map((link) => (
                    <li key={link}>
                      <button
                        type="button"
                        className="text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
                      >
                        {link}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-2 text-xs text-muted-foreground @2xl:flex-row @2xl:justify-between">
          <p>{labels.copyright}</p>
          <p>{labels.legal}</p>
        </div>
      </Container>
    </footer>
  );
}

// Re-exported so a page can play a single moment on its own.
export { ActionsMoment, HandoffMoment, HeroMoment, InsightsMoment, VoiceMoment };
