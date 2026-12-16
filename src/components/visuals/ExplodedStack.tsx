"use client";

import { useRef, type CSSProperties } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { stackLayers } from "@/lib/data/buildStack";
import styles from "./ExplodedStack.module.css";

/* Isometric slab, drawn once at module load. Top face is a rhombus W wide and H tall, T is the slab's thickness. */
const W = 260;
const H = 130;
const T = 14;

/** Point on the top face: u runs toward the right corner, v toward the left corner, both 0..1. */
function iso(u: number, v: number) {
  return `${Math.round(W / 2 + ((u - v) * W) / 2)} ${Math.round(((u + v) * H) / 2)}`;
}
const line = (pts: [number, number][]) => `M${pts.map(([u, v]) => iso(u, v)).join("L")}`;
const box = (u: number, v: number, du: number, dv: number) =>
  `${line([[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]])}Z`;

/** A small drawing on each plate's top face, in the spirit of the project covers. */
const patterns: string[] = [
  // Interface: a window with panels
  [box(0.2, 0.2, 0.6, 0.6), line([[0.2, 0.32], [0.8, 0.32]]), box(0.28, 0.4, 0.2, 0.32), box(0.54, 0.4, 0.2, 0.14), box(0.54, 0.6, 0.2, 0.12)].join(""),
  // Voice: a sound wave, loudest in the middle
  line(
    Array.from({ length: 41 }, (_, i) => {
      const u = 0.12 + (i / 40) * 0.76;
      const env = Math.exp(-Math.pow((u - 0.5) / 0.18, 2));
      return [u, 0.5 + Math.sin(i * 1.3) * 0.16 * env] as [number, number];
    })
  ),
  // Agents: a hub wired to tools
  [
    [0.25, 0.3],
    [0.75, 0.28],
    [0.78, 0.72],
    [0.3, 0.76],
    [0.5, 0.18],
  ]
    .map(([u, v]) => line([[0.5, 0.5], [u, v]]))
    .join(""),
  // Retrieval: a grid of vectors
  Array.from({ length: 25 }, (_, i) => {
    const u = 0.2 + (i % 5) * 0.15;
    const v = 0.2 + Math.floor(i / 5) * 0.15;
    return line([[u, v], [u + 0.04, v]]);
  }).join(""),
  // Services & data: table rows
  Array.from({ length: 6 }, (_, i) => line([[0.18, 0.2 + i * 0.12], [0.82, 0.2 + i * 0.12]])).join("") +
    line([[0.4, 0.2], [0.4, 0.8]]),
];

const TOP = `M${iso(0, 0)}L${iso(1, 0)}L${iso(1, 1)}L${iso(0, 1)}Z`;
const LEFT = `M0 ${H / 2}L${W / 2} ${H}L${W / 2} ${H + T}L0 ${H / 2 + T}Z`;
const RIGHT = `M${W / 2} ${H}L${W} ${H / 2}L${W} ${H / 2 + T}L${W / 2} ${H + T}Z`;

function Plate({ color, pattern, index }: { color: string; pattern: string; index: number }) {
  const id = `plate-${index}`;
  return (
    <svg className={styles.plate} viewBox={`0 0 ${W} ${H + T}`} aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b0a10" />
          <stop offset="1" stopColor={color} stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <path d={LEFT} fill={color} fillOpacity="0.38" />
      <path d={RIGHT} fill={color} fillOpacity="0.22" />
      <path d={LEFT} fill="#0b0a10" fillOpacity="0.45" />
      <path d={RIGHT} fill="#0b0a10" fillOpacity="0.6" />
      <path d={TOP} fill="url(#plate-bg)" />
      <path d={TOP} fill={`url(#${id})`} stroke={color} strokeOpacity="0.75" strokeWidth="1.2" />
      <path d={pattern} fill="none" stroke={color} strokeOpacity="0.8" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The page's one showcase effect: five layers of an AI product stacked as slabs that
 * come apart as you scroll. With a mouse on a wide screen the stack pins while it opens;
 * on touch screens, narrow screens and with Reduce Motion it is drawn already apart,
 * with no pinning and no scroll link (all decided in the CSS).
 */
export default function ExplodedStack() {
  const band = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: band, offset: ["start start", "end end"] });
  const p = useTransform(scrollYProgress, [0.08, 0.78], [0, 1], { clamp: true });

  return (
    <div ref={band} className={styles.band}>
      <div className={styles.pin}>
        <div className={styles.header}>
          <h2 id="stack-title" className="mb-4 text-3xl font-semibold md:text-4xl">
            How I build
          </h2>
          <p className="text-base text-muted-foreground md:text-lg">Every layer of an AI product, from retrieval to React</p>
        </div>

        <motion.div className={styles.stage} style={{ "--scroll-p": p } as unknown as CSSProperties}>
          <ol className={styles.layers}>
            {stackLayers.map((layer, i) => (
              <li
                key={layer.name}
                className={styles.layer}
                style={{ "--i": i, "--c": layer.color, zIndex: stackLayers.length - i } as CSSProperties}
              >
                <Plate color={layer.color} pattern={patterns[i]} index={i} />
                <span className={styles.leader} aria-hidden />
                <div className={styles.label}>
                  <h3 className={styles.name}>
                    <span className={styles.no} aria-hidden>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {layer.name}
                  </h3>
                  <p className={styles.tools}>{layer.tools.join(" · ")}</p>
                  <p className={styles.seen}>In {layer.seenIn.join(", ")}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className={styles.hint} aria-hidden>
            Scroll to take it apart
          </p>
        </motion.div>
      </div>
      {/* shared dark base for every plate's top face */}
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <defs>
          <linearGradient id="plate-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b0a10" />
            <stop offset="1" stopColor="#14121c" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
