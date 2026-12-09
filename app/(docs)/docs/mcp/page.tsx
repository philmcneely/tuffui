import type { Metadata } from "next";
import { CodeBlock } from "@/components/docs/code-block";
import { DocsPage, DocsSection } from "@/components/site/docs-page";
import { pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "MCP",
  description: `Use ${siteConfig.name} from Claude Code, Cursor, VS Code or Codex: add the @tuffui registry and the shadcn MCP server, then ask your agent to find and install components.`,
  path: "/docs/mcp",
});

const toc = [
  { id: "registry", title: "Add the registry" },
  { id: "server", title: "Connect the MCP server" },
  { id: "prompts", title: "Ask your agent" },
  { id: "cli", title: "Without MCP" },
  { id: "llms", title: "llms.txt" },
];

const registriesConfig = `{
  "registries": {
    "@tuffui": "${siteConfig.url}/r/{name}.json"
  }
}`;

const clients = [
  { name: "Claude Code", client: "claude" },
  { name: "Cursor", client: "cursor" },
  { name: "VS Code", client: "vscode" },
  { name: "Codex", client: "codex" },
];

const prompts = [
  "Show me the components in the tuffui registry",
  "Find a tuffui component for approving tool calls and add it",
  "Build a webhook dashboard with @tuffui/delivery-heatmap and @tuffui/message-log",
];

const code = (text: string) => <code className="font-mono">{text}</code>;

export default function McpPage() {
  return (
    <DocsPage
      eyebrow="Getting started"
      title="MCP"
      description="Let your coding agent browse, search and install components. The shadcn MCP server reads the TUFFUI registry, so Claude Code, Cursor, VS Code and Codex can find the right component and add it for you."
      toc={toc}
      prev={{ href: "/docs/installation", name: "Installation" }}
    >
      <DocsSection
        id="registry"
        title="Add the registry"
        description={
          <>
            In your project&apos;s {code("components.json")}, register the{" "}
            {code("@tuffui")} namespace. Run {code("shadcn init")} first if you don&apos;t
            have the file yet.
          </>
        }
      >
        <CodeBlock lang="json" title="components.json" code={registriesConfig} />
      </DocsSection>
      <DocsSection
        id="server"
        title="Connect the MCP server"
        description="One command writes the MCP config for your client. Restart the client afterwards so it picks the server up."
      >
        <div className="flex flex-col gap-4">
          {clients.map(({ name, client }) => (
            <CodeBlock
              key={client}
              lang="bash"
              title={name}
              code={`pnpm dlx shadcn@latest mcp init --client ${client}`}
            />
          ))}
        </div>
      </DocsSection>
      <DocsSection
        id="prompts"
        title="Ask your agent"
        description="Name the registry or a component and the agent searches, reads the source and installs it with its dependencies and theme tokens."
      >
        <ul className="flex flex-col gap-2">
          {prompts.map((prompt) => (
            <li
              key={prompt}
              className="rounded-2xl bg-surface px-4 py-3 text-sm leading-6 text-foreground"
            >
              {prompt}
            </li>
          ))}
        </ul>
      </DocsSection>
      <DocsSection
        id="cli"
        title="Without MCP"
        description="With the namespace in place, the shadcn CLI takes short names too."
      >
        <div className="flex flex-col gap-4">
          <CodeBlock lang="bash" code="pnpm dlx shadcn@latest search @tuffui -q chart" />
          <CodeBlock
            lang="bash"
            code="pnpm dlx shadcn@latest add @tuffui/delivery-heatmap"
          />
        </div>
      </DocsSection>
      <DocsSection
        id="llms"
        title="llms.txt"
        description={
          <>
            For agents that read docs instead of calling tools, {code("/llms.txt")} lists
            every component with an install command, and {code("/llms-full.txt")} adds
            props, usage and types.
          </>
        }
      >
        <CodeBlock lang="bash" code={`curl ${siteConfig.url}/llms.txt`} />
      </DocsSection>
    </DocsPage>
  );
}
