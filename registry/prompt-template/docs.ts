import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { PromptTemplate } from "@/components/ui/prompt-template";

// A saved prompt from the library, opened in the composer.
export function SavedPrompt({ prompt, recentFiles }: Props) {
  const [values, setValues] = useState(prompt.lastValues ?? {});
  return (
    <PromptTemplate
      title={prompt.name} // "Demo follow-up"
      subtitle={\`Saved prompt · used \${prompt.runs} times\`}
      template={prompt.body} // "Write a follow-up to {{contact}} at {{company}}…"
      variables={[
        { name: "contact" },
        { name: "company" },
        { name: "attachment", type: "file", files: recentFiles },
        {
          name: "tone",
          type: "select",
          options: [{ value: "warm" }, { value: "direct" }, { value: "formal" }],
        },
        { name: "length", type: "number", min: 50, max: 400, step: 10, defaultNumber: 150 },
      ]}
      values={values}
      onValuesChange={setValues}
      onSend={(text) => sendMessage(text)}
      onSaveAsNew={(v) => savePrompt({ ...prompt, defaults: v })}
      onUploadFile={(name) => openFilePicker(name)}
    />
  );
}`,
  props: [
    {
      name: "template",
      type: "string",
      required: true,
      description:
        "The saved prompt. Each `{{name}}` with a matching variable becomes an inline pill; line breaks are kept. A slot used twice shares one value.",
    },
    {
      name: "variables",
      type: "PromptVariable[]",
      required: true,
      description:
        "One per slot: `text` types inline, `select` opens a menu of options, `number` turns the pill into a stepper, `file` offers recent files and an upload.",
    },
    {
      name: "values",
      type: "Record<string, string>",
      description: "Controlled values by variable name. Empty strings count as unfilled.",
    },
    {
      name: "defaultValues",
      type: "Record<string, string>",
      default: "{}",
      description: "Starting values when uncontrolled.",
    },
    {
      name: "onValuesChange",
      type: "(values: Record<string, string>) => void",
      description: "Called on every keystroke, pick and step.",
    },
    {
      name: "activeName",
      type: "string | null",
      description:
        "Controlled open slot, e.g. to let an agent fill the template in front of the user. Opened this way, editors never take focus.",
    },
    {
      name: "onActiveChange",
      type: "(name: string | null) => void",
      description:
        "Called when a pill is opened or closed. Tab and Enter jump to the next empty slot; Esc closes the editor.",
    },
    {
      name: "onSend",
      type: "(prompt: string, values: Record<string, string>) => void",
      description:
        "The primary button. Enabled once every slot is filled, and called with the resolved text.",
    },
    {
      name: "onSaveAsNew",
      type: "(values: Record<string, string>) => void",
      description: 'Shows "Save as new template" next to Send.',
    },
    {
      name: "onUploadFile",
      type: "(name: string) => void",
      description: 'Shows "Upload a file…" under the recent files of a `file` slot.',
    },
    {
      name: "countTokens",
      type: "(prompt: string) => number",
      default: "about 4 characters a token",
      description:
        "Token estimate for the resolved text. Attached files add their own `tokens` on top.",
    },
    {
      name: "title",
      type: "string",
      default: '"Prompt template"',
      description: "Header title, usually the template's name.",
    },
    {
      name: "subtitle",
      type: "string",
      description: "Secondary line under the title.",
    },
    {
      name: "icon",
      type: "Icon",
      default: "NotePencil",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "sendLabel",
      type: "string",
      default: '"Send"',
      description: "Label of the primary button.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type PromptVariable = {
  name: string;                 // matches {{name}}
  type?: "text" | "select" | "number" | "file";
  placeholder?: string;         // shown in the empty pill, defaults to name
  options?: { value: string; label?: string; hint?: string }[]; // select
  min?: number;                 // number
  max?: number;
  step?: number;
  defaultNumber?: number;       // where the stepper starts
  files?: PromptFile[];         // file: recent files
};

type PromptFile = {
  name: string;                 // "northwind-call-notes.md"
  meta?: string;                // "PDF · 4 pages"
  tokens?: number;              // added to the token count once attached
};`,
};
