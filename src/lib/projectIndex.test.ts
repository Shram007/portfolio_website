import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { projects } from "@/lib/data/projects";
import { isOnSite, nameOf, otherProjects, runningProjects, shotsOf } from "./projectIndex";

describe("projects section", () => {
  it("shows every project once: the ones that run here, then the rest", () => {
    expect(runningProjects.every(isOnSite)).toBe(true);
    expect(runningProjects.length).toBeGreaterThan(0);
    const shown = [...runningProjects, ...otherProjects].map((p) => p.id).sort((a, b) => a - b);
    expect(shown).toEqual(projects.map((p) => p.id));
  });

  it("puts projects with something to open before those without", () => {
    const rank = otherProjects.map((p) => (p.demoUrl ? 2 : p.repoUrl ? 1 : 0));
    expect(rank).toEqual([...rank].sort((a, b) => b - a));
  });

  it.each(runningProjects.map((p) => [nameOf(p), p] as const))("%s has its demo and every picture", (_, project) => {
    for (const { src } of shotsOf(project)) expect(existsSync(`public${src}`), src).toBe(true);
    expect(existsSync(`public${project.demoUrl}`)).toBe(true);
  });
});
