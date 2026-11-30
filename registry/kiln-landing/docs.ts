import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { KilnLanding } from "@/components/kiln-landing";
import { CodingAgent } from "@/components/coding-agent";
import { PlanEditor } from "@/components/plan-editor";
import { RunReceipt } from "@/components/run-receipt";

export default function Home({ session, plan, receipt }: HomeProps) {
  return (
    // The landing scrolls inside its own box, so give it a height.
    <div className="h-dvh">
      <KilnLanding
        product={<CodingAgent data={session} />}
        features={[
          {
            id: "plan",
            tag: "plan",
            title: "Edit the plan before a single file changes",
            caption: "Reorder, switch off or mark steps Ask first, then run.",
            preview: <PlanEditor {...plan} />,
            span: 4, // columns out of 6 at wide widths
          },
          {
            id: "receipt",
            tag: "receipts",
            title: "A receipt on every PR",
            caption: "Model calls, sandbox time and tests, itemised.",
            preview: <RunReceipt {...receipt} />,
            span: 2,
          },
        ]}
        onStart={(plan) => router.push(plan ? \`/signup?plan=\${plan}\` : "/signup")}
        onSignIn={() => router.push("/login")}
        onDocs={() => router.push("/docs")}
      />
    </div>
  );
}

// Copy, pricing, FAQ and testimonials live as constants at the top of
// kiln-sections.tsx — edit them there.`,
  props: [
    {
      name: "product",
      type: "React.ReactNode",
      required: true,
      description:
        "The live product shot under the hero, framed as a session window about 36rem tall. Anything that fills its parent works.",
    },
    {
      name: "features",
      type: "KilnFeature[]",
      required: true,
      description:
        "Bento tiles. Each preview mounts the first time its tile scrolls into view, so live demos start when someone can see them.",
    },
    {
      name: "onStart",
      type: "(plan?: string) => void",
      description: "Every Start free and trial button. Pricing cards pass their plan id.",
    },
    {
      name: "onSignIn",
      type: "() => void",
      description: "The nav's Sign in.",
    },
    {
      name: "onDocs",
      type: "() => void",
      description: "Docs links and the Read the docs buttons.",
    },
    {
      name: "className",
      type: "string",
      description:
        "Extra classes for the root. The landing fills its parent and scrolls inside it; anchor links scroll only that box.",
    },
  ],
  types: `type KilnFeature = {
  id: string;
  tag: string;          // mono label above the title
  title: string;
  caption: string;
  preview: React.ReactNode;
  span: 2 | 3 | 4;      // columns out of 6 at wide widths
};`,
};
