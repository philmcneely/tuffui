import type { ComponentDocs } from "@/lib/docs/types";

export const docs: ComponentDocs = {
  usage: `import { ApiKeyCard, type ApiKey } from "@/components/ui/api-key-card";

// Rendered when an agent asks for access to a service it isn't connected to.
export function GrantAccess({ request }: Props) {
  const [key, setKey] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <ApiKeyCard
      service="Linear"
      requester={request.agent} // "triage-agent"
      reason={request.reason}
      scopes={[
        { value: "read", label: "read", description: "Issues, projects and comments." },
        { value: "write", label: "write", description: "Create and edit issues." },
        { value: "admin", label: "admin", description: "Members and webhooks.", elevated: true },
      ]}
      defaultDraft={{ scopes: ["read"], lifetime: "30d" }}
      apiKey={key}
      creating={busy}
      onCreate={async (draft) => {
        setBusy(true);
        // The secret comes back once; keep only last4 after it is shown.
        setKey(await api.keys.create(draft));
        setBusy(false);
      }}
      onSecretHidden={() => setKey((k) => k && { ...k, secret: undefined })}
      onRotate={async (k) => setKey(await api.keys.rotate(k.id))}
      onRevoke={async (k) => setKey(await api.keys.revoke(k.id))}
    />
  );
}`,
  props: [
    {
      name: "service",
      type: "string",
      required: true,
      description: 'The service the key is for, used in the title: "Linear API key".',
    },
    {
      name: "serviceIcon",
      type: "Icon",
      default: "Key",
      description: "Phosphor icon in the header tile.",
    },
    {
      name: "requester",
      type: "string",
      description:
        "Who asked for access, usually the agent. Also seeds the default key name.",
    },
    {
      name: "reason",
      type: "ReactNode",
      description: "Why access is needed, shown above the form.",
    },
    {
      name: "scopes",
      type: "ApiKeyScope[]",
      required: true,
      description:
        "Scopes as check chips. A checked scope shows its description below; `elevated` ones turn warning.",
    },
    {
      name: "lifetimes",
      type: "ApiKeyLifetime[]",
      default: "7 days / 30 days / Never",
      description: "Segmented lifetime options. A `hint` shows next to the selected one.",
    },
    {
      name: "draft",
      type: "ApiKeyDraft",
      description: "Controlled form: name, scopes and lifetime.",
    },
    {
      name: "defaultDraft",
      type: "Partial<ApiKeyDraft>",
      description:
        'Starting form when uncontrolled. The name defaults to "requester · service", the lifetime to the second option.',
    },
    {
      name: "onDraftChange",
      type: "(draft: ApiKeyDraft) => void",
      description: "Called on every edit of the form.",
    },
    {
      name: "apiKey",
      type: "ApiKey | null",
      default: "null",
      description:
        "The issued key. With a `secret` it is revealed once; without, it shows masked with usage, Rotate and Revoke. `null` shows the form.",
    },
    {
      name: "creating",
      type: "boolean",
      default: "false",
      description: "Spinner on Create key.",
    },
    {
      name: "rotating",
      type: "boolean",
      default: "false",
      description: "Spinner on Rotate.",
    },
    {
      name: "onCreate",
      type: "(draft: ApiKeyDraft) => void",
      description:
        "Create key was pressed. Disabled until a scope is picked and the name is set.",
    },
    {
      name: "onCopy",
      type: "(secret: string) => void",
      description: "Called after the secret is written to the clipboard.",
    },
    {
      name: "copied",
      type: "boolean",
      description: "Controlled copied state of the revealed secret.",
    },
    {
      name: "onSecretHidden",
      type: "(key: ApiKey) => void",
      description:
        "The secret was masked, by Done or after a copy. Drop it from your state here.",
    },
    {
      name: "hideAfterCopyMs",
      type: "number",
      default: "1400",
      description: "Masks the secret this long after it is copied. 0 waits for Done.",
    },
    {
      name: "onRotate",
      type: "(key: ApiKey) => void",
      description:
        "Shows Rotate. Pass back a key with a new `id` and `secret` to reveal it.",
    },
    {
      name: "onRevoke",
      type: "(key: ApiKey) => void",
      description:
        'Shows Hold to revoke. Called once it has been held for `revokeHoldMs`; pass back the key with `status: "revoked"`.',
    },
    {
      name: "revokeHoldMs",
      type: "number",
      default: "1200",
      description: "How long Revoke must be held, with the pointer or Enter / Space.",
    },
    {
      name: "usageLabel",
      type: "string",
      default: '"requests · 24 h"',
      description: "Label next to the usage total above the sparkline.",
    },
    {
      name: "className",
      type: "string",
      description: "Extra classes for the root element.",
    },
  ],
  types: `type ApiKeyScope = {
  value: string;
  label: string;        // "write"
  description?: string; // "Create and edit issues."
  elevated?: boolean;   // admin-like: warning tone when checked
};

type ApiKeyLifetime = { value: string; label: string; hint?: string };

type ApiKeyDraft = { name: string; scopes: string[]; lifetime: string };

type ApiKey = {
  id: string;
  name: string;
  secret?: string;   // full key, revealed once
  prefix?: string;   // "sk-lin-"
  last4: string;     // "a91f" → sk-lin-…a91f
  scopes: string[];
  expires?: string;  // "Expires Dec 13, 2026"
  lastUsed?: string; // "2 min ago"
  usage?: number[];  // requests per bucket, oldest first
  status?: "active" | "revoked";
};`,
};
