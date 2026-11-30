import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { RetrievalInspector } from "@/components/ui/retrieval-inspector";

export function RagDebugCard({ search, onUpdateContext }: Props) {
  return (
    <RetrievalInspector
      query={search.query}
      chunks={search.candidates}
      tokenBudget={1500}
      onApply={(ids, threshold, mode) =>
        onUpdateContext({ chunkIds: ids, threshold, mode })
      }
    />
  );
}`,
  props: [
    {
      name: "query",
      type: "string",
      required: true,
      description: "The search query that retrieved these candidate chunks.",
    },
    {
      name: "chunks",
      type: "RetrievalChunk[]",
      required: true,
      description: "Candidate passages with vector and keyword scores and token counts.",
    },
    {
      name: "mode",
      type: '"hybrid" | "vector" | "keyword"',
      description: "Controlled scoring mode.",
    },
    {
      name: "defaultMode",
      type: '"hybrid" | "vector" | "keyword"',
      default: '"hybrid"',
      description: "Initial scoring mode when uncontrolled.",
    },
    {
      name: "onModeChange",
      type: "(mode: RetrievalMode) => void",
      description: "Called when the user switches between Hybrid, Vector and Keyword.",
    },
    {
      name: "threshold",
      type: "number",
      description: "Controlled minimum score (0..1) required to include a chunk.",
    },
    {
      name: "defaultThreshold",
      type: "number",
      default: "0.72",
      description: "Initial similarity cutoff when uncontrolled.",
    },
    {
      name: "onThresholdChange",
      type: "(threshold: number) => void",
      description: "Called as the user drags or nudges the similarity cutoff handle.",
    },
    {
      name: "tokenBudget",
      type: "number",
      description: "Optional context budget; warns when kept chunks exceed it.",
    },
    {
      name: "onApply",
      type: "(includedIds: string[], threshold: number, mode: RetrievalMode) => void",
      description: "Shows the primary action button and fires with the active chunk IDs.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Retrieval inspector"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      description: "Secondary line under the title. Defaults to the quoted query.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the outer Shell.",
    },
  ],
  types: `type RetrievalMode = "hybrid" | "vector" | "keyword";

type RetrievalChunk = {
  id: string;
  source: string;
  section?: string;
  excerpt: string;
  vectorScore: number;   // 0..1
  keywordScore: number;  // 0..1
  tokens: number;
  highlights?: string[];
};`,
};
