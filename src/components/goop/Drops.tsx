"use client";

import { useEffect, useRef, useState } from "react";
import GoopStage, { type Opened } from "@/components/goop/GoopStage";
import { covered, createPainter, linear, loop, prefersStill } from "@/components/goop/gl";
import { DROPS } from "@/components/goop/shaders";
import { indexedProjects as items, nameOf } from "@/lib/projectIndex";
import styles from "./goop.module.css";

const LABEL = 48;
const EDGE = 34;

interface Spot {
  x: number;
  y: number;
  length: number;
  bead: number;
  cell: number;
}

/** Where each drop hangs: one ledge when there is room, more on narrow screens. */
function layout(width: number): { spots: Spot[]; height: number } {
  const perRow = width >= 1100 ? 14 : width >= 700 ? 7 : width >= 480 ? 4 : 3;
  const lengths = perRow === 14 ? [130, 345, 238] : perRow === 7 ? [120, 250] : perRow === 4 ? [90, 170] : [80, 150];
  const longest = Math.max(...lengths);
  const ledge = longest + LABEL + 95;
  const cell = width / perRow;
  const spots = items.map((_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, items.length - row * perRow);
    const column = i % perRow;
    return {
      x: EDGE + ((column + 0.5) * (width - 2 * EDGE)) / inRow,
      y: row * ledge,
      length: lengths[column % lengths.length] + ((i * 37) % 34),
      bead: Math.min(38, cell * 0.3) * (0.86 + ((i * 7) % 5) * 0.06),
      cell: width / inRow,
    };
  });
  return { spots, height: Math.ceil(items.length / perRow) * ledge };
}

/** Every project is a drop of its own colour. Pull towards one and it stretches; press it and it lets go. */
export default function Drops() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [width, setWidth] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hot = useRef(-1);
  const burst = useRef(-1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { spots, height } = layout(width || 1200);
  const plan = useRef(spots);
  useEffect(() => {
    plan.current = spots;
  });

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const painter = createPainter(canvas.current!, DROPS);
    if (!painter) return;
    const still = prefersStill();
    const colors = new Float32Array(items.flatMap((p) => linear(p.accent)));
    const state = items.map(() => ({ grow: still ? 1 : 0, v: 0, swing: 0, sv: 0, swell: 0 }));
    const drops = new Float32Array(items.length * 4);
    const moves = new Float32Array(items.length * 2);
    const mouse = { x: -1e4, y: -1e4, vx: 0 };
    let seen = still ? 10 : 0;
    let visible = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const at = canvas.current!.getBoundingClientRect();
      mouse.vx = mouse.x < -999 ? 0 : e.clientX - at.x - mouse.x;
      mouse.x = e.clientX - at.x;
      mouse.y = e.clientY - at.y;
    };
    window.addEventListener("pointermove", move);
    const observer = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "0px 0px -15% 0px" });
    observer.observe(canvas.current!);

    const stop = loop((dt, now) => {
      if (!visible || covered()) return;
      seen += dt;
      plan.current.forEach((spot, i) => {
        const s = state[i];
        const isHot = hot.current === i;
        if (seen > i * 0.055) {
          const target = isHot ? 1.2 : 1 + 0.025 * Math.sin(now * 0.8 + i * 1.7);
          s.v += ((target - s.grow) * 46 - s.v * 7) * dt;
          if (!still) s.grow = Math.max(0, s.grow + s.v * dt);
        }
        const near = Math.abs(mouse.x - spot.x) < 60 && mouse.y > spot.y && mouse.y < spot.y + spot.length + 40;
        s.sv += (-s.swing * 38 - s.sv * 3.2) * dt + (near ? mouse.vx * 5 : 0) * dt * 6;
        if (!still) s.swing = Math.max(-46, Math.min(46, s.swing + s.sv * dt));
        s.swell += ((burst.current === i ? 0.9 : isHot ? 0.22 : 0) - s.swell) * Math.min(1, dt * 6);
        const length = Math.max(4, spot.length * s.grow);
        drops.set([spot.x, spot.y, length, spot.bead * Math.min(1, 0.35 + 0.65 * s.grow)], i * 4);
        moves.set([s.swing, s.swell], i * 2);
        // the label rides on its drop
        const label = buttons.current[i]?.firstElementChild as HTMLElement | null;
        if (label) label.style.transform = `translate(${s.swing * 0.8}px, ${length - spot.length + spot.bead * s.swell}px)`;
      });
      mouse.vx *= 0.8;
      painter.pace(dt * 1000);
      painter.resize();
      painter.clear();
      painter.paint({ uTime: now % 1000, uDrop: drops, uMove: moves, uColors: colors, uLedge: 21, uReach: plan.current[0].cell * 1.8 });
    });
    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      painter.dispose();
    };
  }, []);

  return (
    <>
      <div ref={box} className={styles.drops} style={{ height }}>
        <canvas ref={canvas} aria-hidden />
        <ul>
          {items.map((project, index) => {
            const spot = spots[index];
            return (
              <li key={project.id}>
                <h3>
                  <button
                    ref={(el) => {
                      buttons.current[index] = el;
                    }}
                    type="button"
                    aria-haspopup="dialog"
                    style={{
                      left: spot.x - spot.cell * 0.46,
                      top: spot.y + 12,
                      width: spot.cell * 0.92,
                      height: spot.length + spot.bead + LABEL,
                    }}
                    onPointerEnter={() => (hot.current = index)}
                    onPointerLeave={() => (hot.current = -1)}
                    onFocus={() => (hot.current = index)}
                    onBlur={() => (hot.current = -1)}
                    onClick={() => {
                      const left = box.current!.getBoundingClientRect().x;
                      burst.current = index;
                      window.setTimeout(() => setOpened({ index, x: left + spot.x }), prefersStill() ? 0 : 140);
                    }}
                  >
                    <span>{nameOf(project)}</span>
                  </button>
                </h3>
              </li>
            );
          })}
        </ul>
      </div>
      <GoopStage
        opened={opened}
        onClose={() => {
          burst.current = -1;
          setOpened(null);
        }}
      />
    </>
  );
}
