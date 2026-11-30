import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { HollisLanding } from "@/components/hollis-landing";

export default function Page() {
  return (
    // The landing fills its parent and scrolls inside itself, so give it a height.
    <main className="h-dvh">
      <HollisLanding
        onBookDemo={() => router.push("/demo")}
        onSignIn={() => router.push("/login")}
      />
    </main>
  );
}

// Copy, pricing tiers and FAQ live as constants at the top of each section in
// hollis-landing.tsx; the live product moments are in moments.tsx. Swap the
// scripted data there for your own product, or replace a moment with any node.`,
  props: [
    {
      name: "autoplay",
      type: "boolean",
      default: "true",
      description:
        "Play each product moment once as it scrolls into view. Off shows every moment in its finished state and skips the scroll reveals.",
    },
    {
      name: "onBookDemo",
      type: "() => void",
      description:
        "Every Book a demo button: nav, mobile menu, hero, pricing and the final call to action.",
    },
    {
      name: "onSignIn",
      type: "() => void",
      description: "The Sign in button in the nav and the mobile menu.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the scroll container.",
    },
  ],
  types: `// Sections, in order: nav (sticky, menu below 56rem of width), hero with a live
// chat + refund, customer monograms, outcome stats (RollingNumber), four feature
// rows — VoiceMoment, ActionsMoment, HandoffMoment, InsightsMoment — setup steps,
// testimonial, usage pricing (Slider + Segmented + RollingNumber), FAQ (Accordion),
// final call to action and footer.

// Each moment is exported on its own:
function HeroMoment(props: { autoplay?: boolean }): JSX.Element;
function VoiceMoment(props: { autoplay?: boolean }): JSX.Element;
function ActionsMoment(props: { autoplay?: boolean }): JSX.Element;
function HandoffMoment(props: { autoplay?: boolean }): JSX.Element;
function InsightsMoment(props: { autoplay?: boolean }): JSX.Element;`,
};
