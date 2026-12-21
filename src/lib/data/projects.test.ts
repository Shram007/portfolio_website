import { describe, expect, it } from "vitest";
import { projects } from "@/lib/data/projects";

describe("project flows", () => {
  it("every project says what it takes in, what it gives back and how", () => {
    for (const p of projects) {
      expect(p.flow.in.trim(), p.title).not.toBe("");
      expect(p.flow.out.trim(), p.title).not.toBe("");
      expect(p.flow.steps.length, p.title).toBeGreaterThanOrEqual(2);
      expect(p.flow.steps.length, p.title).toBeLessThanOrEqual(6);
    }
  });

  it("keeps the in and out phrases short enough to read on one row", () => {
    for (const p of projects) {
      expect(p.flow.in.length, p.title).toBeLessThanOrEqual(60);
      expect(p.flow.out.length, p.title).toBeLessThanOrEqual(60);
    }
  });

  it("has no repeated step inside one project", () => {
    for (const p of projects) {
      expect(new Set(p.flow.steps).size, p.title).toBe(p.flow.steps.length);
    }
  });
});
