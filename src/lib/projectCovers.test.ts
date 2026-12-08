import { describe, expect, it } from "vitest";
import { coverShapes, coverSvg } from "@/lib/projectCovers";
import { projects } from "@/lib/data/projects";
import { PROJECT_CATEGORIES } from "@/lib/types";

describe("coverShapes", () => {
  it.each(PROJECT_CATEGORIES)("draws a non-empty cover for %s", (category) => {
    expect(coverShapes(category, 3).length).toBeGreaterThan(5);
  });

  it("never produces negative or zero sizes", () => {
    for (const category of PROJECT_CATEGORIES) {
      for (let seed = 1; seed <= 40; seed++) {
        for (const s of coverShapes(category, seed)) {
          if (s.kind === "rect") expect(Math.min(s.w, s.h)).toBeGreaterThan(0);
          if (s.kind === "circle") expect(s.r).toBeGreaterThan(0);
        }
      }
    }
  });

  it("is deterministic for the same seed", () => {
    expect(coverShapes("Voice AI", 7)).toEqual(coverShapes("Voice AI", 7));
  });

  it("differs between seeds", () => {
    expect(coverShapes("Agents", 1)).not.toEqual(coverShapes("Agents", 2));
  });
});

describe("project shelf data", () => {
  it("gives every project a category, highlight and hex accent", () => {
    for (const p of projects) {
      expect(PROJECT_CATEGORIES).toContain(p.category);
      expect(p.highlight.trim()).not.toBe("");
      expect(p.accent).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});

describe("coverSvg", () => {
  it("serialises a standalone SVG in the project's accent", () => {
    const svg = coverSvg("Agents", 4, "#22d3ee");
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain('stroke="#22d3ee"');
    expect(svg.endsWith("</svg>")).toBe(true);
  });
});
