import { describe, expect, it } from "vitest";
import { fallAt, restingFingers, sheetPath } from "@/components/projects/drip";
import { fitWidth, MEASURE_EM } from "./fitWidth";
import { indexedProjects, isOnSite, nameOf } from "./projectIndex";

const INK = "#0b0a10";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("projects index", () => {
  it("puts every project that runs on this site before the rest", () => {
    const onSite = indexedProjects.map(isOnSite);
    expect(onSite).toEqual([...onSite].sort((a, b) => Number(b) - Number(a)));
    expect(onSite).toContain(true);
  });

  it.each(indexedProjects.map((p) => [nameOf(p), p] as const))("%s fills the measure and has readable text on its colour", (name, project) => {
    const { wdth, em } = fitWidth(name);
    // a name outside the font's range would be set smaller, or stop short of the edge
    expect(em).toBe(MEASURE_EM);
    expect(wdth).toBeGreaterThan(50);
    expect(wdth).toBeLessThan(150);
    expect((luminance(project.accent) + 0.05) / (luminance(INK) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("fitWidth", () => {
  it("shrinks a name too long for the narrowest width instead of letting it overflow", () => {
    const { wdth, em } = fitWidth("A name that is much too long for one line of the index");
    expect(wdth).toBe(50);
    expect(em).toBeGreaterThan(MEASURE_EM);
  });
});

describe("colour drip", () => {
  const flat = (width: number) => sheetPath(width, 1000, restingFingers(width));

  it("ends every fall in the shape it rests in, so a new colour covers the last one", () => {
    const { edge, fingers } = fallAt(1, 1440, 1000, () => 1.3);
    expect(sheetPath(1440, edge, fingers)).toBe(flat(1440));
  });

  it("draws a clean path at every point of the fall", () => {
    for (let progress = 0; progress <= 1; progress += 0.05) {
      const { edge, fingers } = fallAt(progress, 390, 900, () => 1);
      expect(sheetPath(390, edge, fingers)).not.toMatch(/NaN|Infinity/);
      expect(Math.max(...fingers.map((f) => edge + f.length))).toBeLessThanOrEqual(1100);
    }
  });
});
