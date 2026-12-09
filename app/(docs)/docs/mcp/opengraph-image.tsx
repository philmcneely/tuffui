import { ogImage, ogSize } from "@/lib/og/card";

export const dynamic = "force-static";

export const alt = "MCP";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "Getting started",
    title: "MCP",
    description:
      "Let Claude Code, Cursor, VS Code or Codex find and install components through the shadcn MCP server.",
  });
}
