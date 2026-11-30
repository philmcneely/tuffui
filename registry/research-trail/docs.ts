import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { ResearchTrail } from "@/components/ui/research-trail";

// Rendered above the answer while a deep-research run streams in.
export function ResearchProgress({ run }: Props) {
  return (
    <ResearchTrail
      subtitle={run.question}
      status={run.finished ? "done" : "running"}
      queries={run.searches.map((search) => ({
        id: search.id,
        query: search.query, // "Minnesota heat pump rebate 2026"
        status: search.results ? "done" : "searching",
        pages: search.visits.map((visit) => ({
          id: visit.id,
          domain: new URL(visit.url).hostname, // "mn.gov"
          title: visit.title,
          url: visit.url,
          status: visit.state, // "reading" | "used" | "skipped"
          facts: visit.extracted?.length, // 3 → "+3 facts"
          reason: visit.skipReason, // "Paywalled"
        })),
      }))}
    />
  );
}`,
  props: [
    {
      name: "queries",
      type: "ResearchQuery[]",
      required: true,
      description:
        "Search queries in the order they ran, each with the pages it opened. Append to it as the run streams.",
    },
    {
      name: "status",
      type: '"running" | "done"',
      default: '"running"',
      description:
        "Running keeps the newest query open. Done shows a collapse button and, with `autoCollapse`, folds the trail into its chip.",
    },
    {
      name: "collapsed",
      type: "boolean",
      description:
        'Controlled: the trail folded into a single "Researched N pages · cited N" chip.',
    },
    {
      name: "defaultCollapsed",
      type: "boolean",
      default: "false",
      description: "Starting state when uncontrolled.",
    },
    {
      name: "onCollapsedChange",
      type: "(collapsed: boolean) => void",
      description:
        "Called when the chip is opened, the trail is collapsed, or it folds on finishing.",
    },
    {
      name: "autoCollapse",
      type: "boolean",
      default: "true",
      description: 'Folds the trail into its chip when `status` turns "done".',
    },
    {
      name: "onPageClick",
      type: "(page: ResearchPage) => void",
      description:
        "Called when a page title is clicked. Without it, pages with a `url` open in a new tab.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "Binoculars",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Deep research"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: "Secondary line under the title, usually the research question.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type ResearchQuery = {
  id: string;
  query: string;                    // "Minnesota heat pump rebate 2026"
  status: "searching" | "done";     // searching shimmers the query
  pages: ResearchPage[];
};

type ResearchPage = {
  id: string;
  domain: string;                   // "mn.gov", its first letter is the monogram
  title: string;
  url?: string;
  status: "reading" | "used" | "skipped";
  facts?: number;                   // used: "+3 facts"
  reason?: string;                  // skipped: shown on hover or focus
};`,
};
