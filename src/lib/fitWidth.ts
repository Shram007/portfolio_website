import metrics from "./typeMetrics.json";

const { widths } = metrics;
const advances: Record<string, number[]> = metrics.advances;

/** Every name is set this many ems wide, so at one size they all end on the same edge. */
export const MEASURE_EM = 9.3;
/** Letter spacing added to every name, in ems. Keeps outlined letters from touching. */
export const TRACKING_EM = 0.02;

/** Width in ems of `text`, in capitals, at one of the measured widths. */
function widthAt(text: string, step: number): number {
  return [...text.toUpperCase()].reduce(
    (sum, char) => sum + (advances[char] ?? advances.N)[step] + TRACKING_EM,
    0
  );
}

/**
 * Picks the width-axis value that makes `text` fill the measure, from the font's own letter widths.
 * Runs at build time, so nothing is measured or moved in the browser.
 * `em` is how wide the text ends up; it only differs from MEASURE_EM when the text is too long or
 * too short for the font's range.
 */
export function fitWidth(text: string): { wdth: number; em: number } {
  const totals = widths.map((_, step) => widthAt(text, step));
  const last = widths.length - 1;
  if (totals[0] >= MEASURE_EM) return { wdth: widths[0], em: totals[0] };
  if (totals[last] <= MEASURE_EM) return { wdth: widths[last], em: MEASURE_EM };

  const upper = totals.findIndex((total) => total >= MEASURE_EM);
  const [from, to] = [totals[upper - 1], totals[upper]];
  const share = (MEASURE_EM - from) / (to - from);
  // round down, so a name can end a hair short of the edge but never past it
  const wdth = Math.floor((widths[upper - 1] + share * (widths[upper] - widths[upper - 1])) * 10) / 10;
  return { wdth, em: MEASURE_EM };
}
