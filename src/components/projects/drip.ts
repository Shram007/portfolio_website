/**
 * The colour that drips down the Projects section when a project is opened.
 *
 * A sheet of colour falls with fingers of paint running ahead of it. Every sheet ends in the same shape,
 * flat with short drips hanging below the section, so each new colour covers the last one exactly.
 */

/** Drips across one repeat of the pattern: centre and half-width in px, how far each hangs at rest, how far it runs ahead. */
const REPEAT = 1440;
const FINGERS = [
  { x: 52, half: 13, rest: 34, ahead: 0.3 },
  { x: 138, half: 20, rest: 52, ahead: 0.62 },
  { x: 226, half: 10, rest: 20, ahead: 0.24 },
  { x: 318, half: 16, rest: 44, ahead: 0.5 },
  { x: 447, half: 24, rest: 30, ahead: 0.78 },
  { x: 548, half: 11, rest: 54, ahead: 0.36 },
  { x: 655, half: 17, rest: 24, ahead: 0.55 },
  { x: 742, half: 12, rest: 40, ahead: 0.27 },
  { x: 861, half: 22, rest: 56, ahead: 0.7 },
  { x: 968, half: 14, rest: 28, ahead: 0.42 },
  { x: 1049, half: 10, rest: 46, ahead: 0.22 },
  { x: 1163, half: 23, rest: 34, ahead: 0.66 },
  { x: 1274, half: 15, rest: 50, ahead: 0.38 },
  { x: 1378, half: 18, rest: 22, ahead: 0.58 },
];

export interface Finger {
  x: number;
  half: number;
  length: number;
}

function fingersAcross(width: number) {
  const fingers = [];
  for (let start = 0; start < width; start += REPEAT) {
    for (const finger of FINGERS) if (start + finger.x < width) fingers.push({ ...finger, x: start + finger.x });
  }
  return fingers;
}

/** SVG path for a sheet from the top down to `edge`, with rounded fingers hanging off it. */
export function sheetPath(width: number, edge: number, fingers: Finger[]): string {
  const n = (value: number) => value.toFixed(1);
  let d = `M0 0V${n(edge)}`;
  for (const { x, half, length } of fingers) {
    if (length < 1) continue;
    // the curve where paint leaves the sheet, then the straight run, then the round end
    const flare = Math.min(half * 0.9, length * 0.5);
    const tip = edge + length;
    const straight = Math.max(edge + flare, tip - half);
    d +=
      `H${n(x - half - flare)}Q${n(x - half)} ${n(edge)} ${n(x - half)} ${n(edge + flare)}V${n(straight)}` +
      `C${n(x - half)} ${n(tip + half * 0.33)} ${n(x + half)} ${n(tip + half * 0.33)} ${n(x + half)} ${n(straight)}` +
      `V${n(edge + flare)}Q${n(x + half)} ${n(edge)} ${n(x + half + flare)} ${n(edge)}`;
  }
  return `${d}H${n(width)}V0Z`;
}

/** The fingers at rest, hanging below the section. */
export const restingFingers = (width: number): Finger[] =>
  fingersAcross(width).map(({ x, half, rest }) => ({ x, half, length: rest }));

/** Where the sheet and its fingers are at `progress` (0 to 1) of a fall `distance` px long. */
export function fallAt(progress: number, width: number, distance: number, jitter: (i: number) => number) {
  // thick paint: slow to let go, then steady
  const edge = distance * progress ** 1.6;
  const fingers = fingersAcross(width).map(({ x, half, rest, ahead }, i) => {
    const run = Math.sin(Math.PI * progress ** 0.8) ** 1.2;
    return { x, half, length: distance * ahead * jitter(i) * run * 0.75 + rest * progress };
  });
  return { edge, fingers };
}
