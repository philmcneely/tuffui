import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { ContextPicker } from "@/components/ui/context-picker";

// Opened from the composer's paperclip, before the question is sent.
export function ComposerContext({ sources, used }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ContextPicker
      items={sources.map((s) => ({
        id: s.id,
        name: s.title, // "Chargeback policy v3"
        type: s.kind, // "file" | "doc" | "chat"
        detail: s.meta, // "Policy wiki · 38 pages"
        tokens: s.tokenCount, // 18_400
        // Suggested by a retrieval pass over the question:
        excerpt: s.excerpt && { tokens: s.excerpt.tokens, note: s.excerpt.sections },
      }))}
      limit={128_000}
      reserved={{ label: "System + chat", tokens: used }}
      selectedIds={selected}
      onSelectedChange={setSelected}
      onAttach={(ids, modes) => attachContext(ids, modes)}
    />
  );
}`,
  props: [
    {
      name: "items",
      type: "ContextItem[]",
      required: true,
      description:
        "Every source that can go into context: files, docs and past chats, with their token cost.",
    },
    {
      name: "limit",
      type: "number",
      required: true,
      description:
        "The model's context window in tokens. Past it the bar's scale stretches, the limit becomes a marker and the overflow is hatched.",
    },
    {
      name: "reserved",
      type: "{ label: string; tokens: number }",
      description:
        "Tokens already spoken for, such as the system prompt and the chat so far. Drawn grey at the start of the bar.",
    },
    {
      name: "selectedIds",
      type: "string[]",
      description:
        "Controlled selection, in the order sources were picked. The bar fills in that order.",
    },
    {
      name: "defaultSelectedIds",
      type: "string[]",
      default: "[]",
      description: "Starting selection when uncontrolled.",
    },
    {
      name: "onSelectedChange",
      type: "(ids: string[]) => void",
      description:
        "Called when a source is checked or unchecked, or the selection is cleared.",
    },
    {
      name: "modes",
      type: "Record<string, ContextMode>",
      description:
        "Controlled Full / Excerpts choice per source. Sources left out go in full. Only sources with an `excerpt` show the toggle.",
    },
    {
      name: "defaultModes",
      type: "Record<string, ContextMode>",
      default: "{}",
      description: "Starting modes when uncontrolled.",
    },
    {
      name: "onModesChange",
      type: "(modes: Record<string, ContextMode>) => void",
      description: "Called when a source switches between Full and Excerpts.",
    },
    {
      name: "highlightedId",
      type: "string | null",
      description:
        "The source the agent points at: its segment stays lit, the rest dim, until someone hovers another.",
    },
    {
      name: "onAttach",
      type: "(ids: string[], modes: Record<string, ContextMode>) => void",
      description:
        'Shows the primary "Attach N" button. Disabled when nothing is picked or the picks overflow the window.',
    },
    {
      name: "searchable",
      type: "boolean",
      default: "true",
      description: "Shows the search field and the type filter above the list.",
    },
    {
      name: "typeLabels",
      type: "Partial<Record<ContextItemType, string>>",
      default: '{ file: "Files", doc: "Docs", chat: "Chats" }',
      description: "Labels in the type filter.",
    },
    {
      name: "model",
      type: "string",
      description: "Model name in a tag at the right of the header.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "Stack",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"Add context"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      default: '"8 sources · 128k token window"',
      description: "Secondary line under the title.",
    },
    {
      name: "formatTokens",
      type: "(tokens: number) => string",
      default: '"18.4k"',
      description: "Token counts in the readout, the list and the footer.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type ContextItemType = "file" | "doc" | "chat";
type ContextMode = "full" | "excerpts";

type ContextItem = {
  id: string;
  name: string;     // "Chargeback policy v3"
  type: ContextItemType;
  detail?: string;  // "Policy wiki · 38 pages"
  tokens: number;   // 18_400, the whole source
  excerpt?: {
    tokens: number; // 3_200
    note?: string;  // "§4 Win-back window, §7 Evidence rules"
  };
  color?: string;   // segment color, defaults to the palette by position
};

// Also exported: formatContextTokens(n) => "18.4k"`,
};
