import { describe, expect, it } from "vitest";
import { stackLayers } from "./buildStack";
import { projects } from "./projects";
import { experiences } from "./experience";

// The stack should only claim tools that the projects and roles on this site actually list.
const projectTitles = projects.map((p) => p.title);
const sources: Record<string, string[]> = {
  ...Object.fromEntries(projects.map((p) => [p.title, p.stack ?? []])),
  "NC State research": experiences.find((e) => e.company.startsWith("North Carolina State"))?.technologies ?? [],
  "Orris Care": experiences.find((e) => e.company.startsWith("Orris Care"))?.technologies ?? [],
};

function findSource(name: string) {
  if (name === "this site") return "this site";
  return projectTitles.find((t) => t.startsWith(name)) ?? (name in sources ? name : undefined);
}

describe("build stack", () => {
  it("has five layers with distinct names", () => {
    expect(stackLayers).toHaveLength(5);
    expect(new Set(stackLayers.map((l) => l.name)).size).toBe(5);
  });

  it("names only projects and roles that are on the site", () => {
    for (const layer of stackLayers) {
      for (const name of layer.seenIn) expect(findSource(name), `${layer.name}: ${name}`).toBeDefined();
    }
  });

  it("every tool shows up in a listed project or role, or in this site's own stack", () => {
    const siteStack = ["React", "Next.js", "TypeScript"];
    const known = [...siteStack, ...Object.values(sources).flat()].map((t) => t.toLowerCase());
    const aliases: Record<string, string> = {
      "react loops": "react agents",
      "tool routing": "5-tool agentic orchestration",
      "faster-whisper": "faster-whisper",
      piper: "piper",
      elevenlabs: "elevenlabs api",
      "supabase postgres": "supabase",
      "redis cache": "redis",
    };
    const descriptions = projects.map((p) => `${p.description ?? ""} ${p.stack?.join(" ") ?? ""}`.toLowerCase()).join(" ");
    for (const layer of stackLayers) {
      for (const tool of layer.tools) {
        const t = tool.toLowerCase();
        const hit = known.some((k) => k.includes(aliases[t] ?? t)) || descriptions.includes(aliases[t] ?? t);
        expect(hit, `${layer.name}: ${tool}`).toBe(true);
      }
    }
  });
});
