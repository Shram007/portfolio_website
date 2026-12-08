import type { ProjectCategory } from "@/lib/types";

/** Every cover is drawn on this canvas; the SVG scales it with `slice` so a thin spine shows the centre strip. */
export const COVER_W = 1200;
export const COVER_H = 560;

export type CoverShape =
  | { kind: "path"; d: string; opacity: number }
  | { kind: "circle"; cx: number; cy: number; r: number; opacity: number; fill: boolean }
  | { kind: "rect"; x: number; y: number; w: number; h: number; opacity: number; fill: boolean };

/** Small deterministic generator so a project's cover never changes between renders. */
function rng(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const round = (n: number) => Math.round(n);

/** Sound-wave bands, loudest in the middle (Voice AI). */
function waves(R: () => number): CoverShape[] {
  const out: CoverShape[] = [];
  const rows = 26;
  for (let row = 0; row < rows; row++) {
    const y0 = 50 + row * 18;
    const f = 0.008 + R() * 0.02;
    const ph = R() * 6.28;
    const pts: string[] = [];
    for (let x = 0; x <= COVER_W; x += 16) {
      const env = Math.exp(-Math.pow((x - COVER_W / 2) / 260, 2));
      const y = y0 + Math.sin(x * f + ph) * 12 * env + Math.sin(x * f * 3.1 + ph) * 6 * env;
      pts.push(`${x} ${round(y)}`);
    }
    out.push({ kind: "path", d: `M${pts.join("L")}`, opacity: 0.15 + 0.6 * Math.sin((row / rows) * Math.PI) });
  }
  return out;
}

/** Nodes wired to their neighbours, with a few hubs (Agents). */
function graph(R: () => number): CoverShape[] {
  const nodes = Array.from({ length: 60 }, () => ({ x: R() * COVER_W, y: R() * COVER_H, hub: R() > 0.86 }));
  const buckets: [number, number, string[]][] = [
    [60, 0.45, []],
    [105, 0.28, []],
    [150, 0.14, []],
  ];
  nodes.forEach((a, i) =>
    nodes.slice(i + 1).forEach((b) => {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const bucket = buckets.find(([max]) => d < max);
      if (bucket) bucket[2].push(`M${round(a.x)} ${round(a.y)}L${round(b.x)} ${round(b.y)}`);
    })
  );
  const out: CoverShape[] = buckets
    .filter(([, , segs]) => segs.length)
    .map(([, opacity, segs]) => ({ kind: "path", d: segs.join(""), opacity }));
  nodes.forEach((n) => {
    const cx = round(n.x), cy = round(n.y);
    out.push({ kind: "circle", cx, cy, r: n.hub ? 5 : 2.2, opacity: n.hub ? 1 : 0.55, fill: true });
    if (n.hub) out.push({ kind: "circle", cx, cy, r: 14, opacity: 0.35, fill: false });
  });
  return out;
}

/** Wireframe layout blocks with text lines (Full-stack). */
function blocks(R: () => number): CoverShape[] {
  const out: CoverShape[] = [];
  let y = 30;
  while (y < COVER_H - 20) {
    const h = 26 + R() * 70;
    let x = 30;
    while (x < COVER_W - 30) {
      const w = Math.min(60 + R() * 220, COVER_W - 30 - x);
      const filled = R() > 0.78;
      const lines = R() > 0.6;
      if (w < 12) break;
      out.push({ kind: "rect", x: round(x), y: round(y), w: round(w), h: round(h), opacity: filled ? 0.22 : 0.45, fill: filled });
      if (lines && w > 40) {
        for (let l = 0; l < 3 && 10 + l * 9 < h - 4; l++) {
          out.push({ kind: "rect", x: round(x + 10), y: round(y + 10 + l * 9), w: round((w - 20) * (0.3 + R() * 0.6)), h: 2, opacity: 0.5, fill: true });
        }
      }
      x += w + 10;
    }
    y += h + 10;
  }
  return out;
}

/** Contour lines around a minimum, like a loss landscape (ML research). */
function contours(R: () => number, seed: number): CoverShape[] {
  const out: CoverShape[] = [];
  const cx = COVER_W * (0.35 + R() * 0.3);
  const cy = COVER_H * (0.3 + R() * 0.4);
  for (let r = 14; r < 760; r += 20) {
    const pts: string[] = [];
    for (let t = 0; t < 6.28; t += 0.1) {
      const rr = r * (1 + 0.18 * Math.sin(t * 3 + seed) + 0.08 * Math.sin(t * 5 + r * 0.02));
      pts.push(`${round(cx + Math.cos(t) * rr * 1.4)} ${round(cy + Math.sin(t) * rr * 0.8)}`);
    }
    out.push({ kind: "path", d: `M${pts.join("L")}Z`, opacity: Math.max(0.06, 0.7 - r / 900) });
  }
  return out;
}

export function coverShapes(category: ProjectCategory, seed: number): CoverShape[] {
  const R = rng(seed * 7919 + 13);
  switch (category) {
    case "Voice AI":
      return waves(R);
    case "Agents":
      return graph(R);
    case "Full-stack":
      return blocks(R);
    case "ML research":
      return contours(R, seed);
  }
}

/** Opacity to two decimals keeps the files small. */
const op = (n: number) => Math.round(n * 100) / 100;

function shapeToSvg(s: CoverShape, accent: string): string {
  if (s.kind === "path") return `<path d="${s.d}" stroke-opacity="${op(s.opacity)}"/>`;
  if (s.kind === "circle")
    return s.fill
      ? `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" fill="${accent}" fill-opacity="${op(s.opacity)}" stroke="none"/>`
      : `<circle cx="${s.cx}" cy="${s.cy}" r="${s.r}" stroke-opacity="${op(s.opacity)}"/>`;
  return s.fill
    ? `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${accent}" fill-opacity="${op(s.opacity)}" stroke="none"/>`
    : `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" stroke-opacity="${op(s.opacity)}"/>`;
}

/**
 * The whole cover as a standalone SVG document. Served as a static file at build time,
 * so the browser paints it as an image and no JavaScript runs for it.
 */
export function coverSvg(category: ProjectCategory, seed: number, accent: string): string {
  const shapes = coverShapes(category, seed).map((s) => shapeToSvg(s, accent)).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COVER_W} ${COVER_H}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a10"/><stop offset="1" stop-color="${accent}" stop-opacity="0.2"/></linearGradient>` +
    `<radialGradient id="v" cx="0.5" cy="0.5" r="0.65"><stop offset="0.2" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient></defs>` +
    `<rect width="${COVER_W}" height="${COVER_H}" fill="#0b0a10"/><rect width="${COVER_W}" height="${COVER_H}" fill="url(#t)"/>` +
    `<g stroke="${accent}" fill="none" stroke-width="1.2" stroke-linejoin="round">${shapes}</g>` +
    `<rect width="${COVER_W}" height="${COVER_H}" fill="url(#v)"/></svg>`
  );
}
