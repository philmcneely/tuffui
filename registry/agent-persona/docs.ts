import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { CalendarBlank, EnvelopeSimple, Globe } from "@phosphor-icons/react";
import { AgentPersona } from "@/components/ui/agent-persona";

export function NewAgentCard({ onCreated }: Props) {
  return (
    <AgentPersona
      voices={[
        { id: "ember", label: "Ember", hint: "Warm · low · unhurried" },
        { id: "slate", label: "Slate", hint: "Even · mid · precise" },
      ]}
      tools={[
        { id: "web", label: "Web search", icon: Globe },
        { id: "calendar", label: "Calendar", icon: CalendarBlank },
        { id: "email", label: "Email", icon: EnvelopeSimple },
      ]}
      maxTools={2}
      defaultValue={{ tone: 70, length: 30, toolIds: ["calendar"] }}
      onSave={(persona) =>
        createAgent({
          name: persona.name,
          avatar: persona.lookId,
          // 0 formal … 100 casual, 0 brief … 100 detailed.
          style: { tone: persona.tone, length: persona.length },
          voice: persona.voiceId,
          tools: persona.toolIds,
        }).then(onCreated)
      }
    />
  );
}`,
  props: [
    {
      name: "voices",
      type: "PersonaVoice[]",
      required: true,
      description:
        "Voices in the segmented picker. The selected voice's `hint` shows beside the label.",
    },
    {
      name: "tools",
      type: "PersonaTool[]",
      required: true,
      description: "Tools as icon chips. Each toggles on or off, up to `maxTools`.",
    },
    {
      name: "maxTools",
      type: "number",
      default: "5",
      description:
        "Most tools on at once. At the cap the other chips dim and a note says to turn one off first.",
    },
    {
      name: "value",
      type: "AgentPersonaValue",
      description: "Controlled persona: name, look, tone, length, voice and tools.",
    },
    {
      name: "defaultValue",
      type: "Partial<AgentPersonaValue>",
      description:
        "Starting persona when uncontrolled. Unset parts default to an empty name, the first look and voice, both sliders in the middle and no tools.",
    },
    {
      name: "onValueChange",
      type: "(value: AgentPersonaValue) => void",
      description:
        "Called on every edit: a keystroke, a look, a slider step, a voice, a tool.",
    },
    {
      name: "looks",
      type: "PersonaLook[]",
      default: "PERSONA_LOOKS",
      description:
        "Avatar looks the avatar button cycles through (Shift+click goes back): a glyph — orb, spark, hex, cube, ring or petal — on a tint.",
    },
    {
      name: "greetings",
      type: "PersonaGreetings",
      default: "PERSONA_GREETINGS",
      description:
        "The preview's greeting for each tone bucket (formal, friendly, casual) × length bucket (brief, balanced, detailed). `{name}` becomes the agent's name. A new bucket crossfades in with a blur.",
    },
    {
      name: "onSave",
      type: "(value: AgentPersonaValue) => void",
      description:
        'Shows the primary "Save agent" button. Disabled while the name is empty.',
    },
    {
      name: "onCancel",
      type: "() => void",
      description: 'Shows a quiet "Cancel" button.',
    },
    {
      name: "icon",
      type: "Icon",
      default: "Robot",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "title",
      type: "ReactNode",
      default: '"New agent"',
      description: "Header title.",
    },
    {
      name: "subtitle",
      type: "ReactNode",
      default: '"Draft · {name}"',
      description: "Secondary line under the title.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type AgentPersonaValue = {
  name: string;      // "Mira"
  lookId: string;    // a PersonaLook id
  tone: number;      // 0 formal … 100 casual
  length: number;    // 0 brief … 100 detailed
  voiceId: string;
  toolIds: string[];
};

type PersonaVoice = { id: string; label: string; hint?: string };
type PersonaTool = { id: string; label: string; icon: Icon };

type PersonaShape = "orb" | "spark" | "hex" | "cube" | "ring" | "petal";
type PersonaLook = { id: string; shape: PersonaShape; tint: string }; // tint: "#0a84ff"

type PersonaGreetings = Record<
  "formal" | "friendly" | "casual",
  Record<"brief" | "balanced" | "detailed", string>
>;

// Also exported: personaAvatarSrc(look) — the look as an SVG data URL for
// <Avatar src> wherever the agent appears — plus toneBucket(v), lengthBucket(v),
// PERSONA_LOOKS and PERSONA_GREETINGS.`,
};
