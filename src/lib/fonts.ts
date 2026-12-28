import localFont from "next/font/local";

/**
 * Anybody (OFL, see src/fonts/Anybody-OFL.txt): one weight, variable width, basic Latin, 15 KB.
 * Preloaded because the first names sit near the fold; without it they swap in late and first paint measures slower.
 */
export const displayFont = localFont({
  src: "../fonts/anybody-wdth.woff2",
  weight: "850",
  display: "swap",
  preload: true,
  variable: "--font-display",
  declarations: [
    // centre the capitals in their line, so rows can be set tight
    { prop: "ascent-override", value: "95%" },
    { prop: "descent-override", value: "27.5%" },
    { prop: "line-gap-override", value: "0%" },
  ],
  fallback: ["Arial Narrow", "system-ui", "sans-serif"],
});
