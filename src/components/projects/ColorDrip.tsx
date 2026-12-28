"use client";

import { useEffect, useRef } from "react";
import { fallAt, restingFingers, sheetPath } from "./drip";
import styles from "./ProjectIndex.module.css";

const SVG = "http://www.w3.org/2000/svg";

/**
 * Fills the section around it with `color`, edge to edge. A change of colour drips down from the top of the screen
 * over the old one; pressing through projects quickly just sends the next colour after the last.
 */
export default function ColorDrip({ color }: { color: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const settled = useRef<HTMLDivElement>(null);
  const hanging = useRef<SVGPathElement>(null);
  const falling = useRef<SVGSVGElement>(null);

  // The resting drips are drawn in px, so redraw them when the width changes.
  useEffect(() => {
    const box = root.current!;
    const draw = () =>
      hanging.current!.setAttribute("d", sheetPath(box.clientWidth, 1, restingFingers(box.clientWidth)));
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!color) return;
    const box = root.current!;
    const layer = falling.current!;
    const settle = () => {
      settled.current!.style.backgroundColor = color;
      hanging.current!.style.fill = color;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return settle();

    const { top, height, width } = box.getBoundingClientRect();
    // Start at the top of the screen, not the top of a section that may be scrolled far above it.
    const start = Math.max(0, -top);
    const distance = Math.max(200, Math.min(height - start, window.innerHeight * 1.1));
    const duration = Math.min(1700, 900 + distance * 0.75);
    const seed = Math.random() * 100;
    const jitter = (i: number) => 0.7 + 0.6 * Math.abs(Math.sin(seed + i * 12.9898));

    const path = document.createElementNS(SVG, "path");
    path.style.fill = color;
    layer.append(path);

    let began: number | null = null;
    const tick = (now: number) => {
      if (!path.isConnected) return; // a later colour already covered this one
      began ??= now;
      const progress = Math.min(1, (now - began) / duration);
      if (progress === 1) {
        settle();
        while (layer.firstChild && layer.firstChild !== path) layer.firstChild.remove();
        path.remove();
        return;
      }
      const { edge, fingers } = fallAt(progress, width, distance, jitter);
      path.setAttribute("d", sheetPath(width, start + edge, fingers));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [color]);

  // While the coloured section is under the site's bar, the bar takes the colour too (see globals.css).
  useEffect(() => {
    if (!color) return;
    const page = document.documentElement;
    page.style.setProperty("--drip", color);
    const observer = new IntersectionObserver(
      (entries) => page.toggleAttribute("data-drip", entries[entries.length - 1].isIntersecting),
      { rootMargin: "-32px 0px -90% 0px" },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, [color]);
  useEffect(() => () => document.documentElement.removeAttribute("data-drip"), []);

  return (
    <div ref={root} className={styles.drip} aria-hidden>
      <div ref={settled} data-settled />
      <svg className={styles.hanging}>
        <path ref={hanging} />
      </svg>
      <svg ref={falling} data-falling />
    </div>
  );
}
