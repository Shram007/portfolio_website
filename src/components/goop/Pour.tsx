"use client";

import { useEffect, useRef, useState } from "react";
import GoopStage, { type Opened } from "@/components/goop/GoopStage";
import { covered, createPainter, linear, loop, prefersStill } from "@/components/goop/gl";
import { POUR } from "@/components/goop/shaders";
import { indexedProjects as items, nameOf } from "@/lib/projectIndex";
import styles from "./goop.module.css";

/** Point at a name and its goop starts to ooze from the top of the screen. Press and it all comes down. */
export default function Pour() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const aim = useRef<{ index: number; x: number } | null>(null);

  useEffect(() => {
    if (prefersStill()) return;
    const painter = createPainter(canvas.current!, POUR);
    if (!painter) return;
    let pour = 0;
    let shown: { index: number; x: number } | null = null;
    let color = [0, 0, 0];
    const stop = loop((dt, now) => {
      const want = aim.current;
      if (want && (!shown || pour < 0.01)) [shown, color] = [want, linear(items[want.index].accent)];
      if (!shown || covered()) return;
      if (want) {
        // a new colour bleeds into what is already hanging
        const to = linear(items[want.index].accent);
        color = color.map((c, i) => c + (to[i] - c) * Math.min(1, dt * 7));
        shown = { index: want.index, x: shown.x + (want.x - shown.x) * Math.min(1, dt * 3) };
      }
      pour += ((want ? 0.235 : 0) - pour) * Math.min(1, dt * (want ? 2.6 : 5));
      painter.pace(dt * 1000);
      painter.resize();
      painter.clear();
      if (!want && pour < 0.012) {
        shown = null;
        pour = 0;
        return;
      }
      painter.paint({
        uTime: now % 1000,
        uColor: color,
        uSeed: 7.3,
        uOrigin: shown.x,
        uPour: pour,
        uDrain: 0,
        uCalm: 0.6,
        uPoint: [0, 0, 0],
        uPic: [0, 0, 0, 0],
      });
    });
    return () => {
      stop();
      painter.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className={styles.ooze} aria-hidden />
      <ul className={styles.names}>
        {items.map((project, index) => (
          <li key={project.id}>
            <h3>
              <button
                type="button"
                aria-haspopup="dialog"
                onPointerMove={(e) => e.pointerType === "mouse" && (aim.current = { index, x: e.clientX })}
                onPointerLeave={() => (aim.current = null)}
                onClick={(e) => {
                  aim.current = null;
                  setOpened({ index, x: e.clientX || window.innerWidth / 2 });
                }}
              >
                <span>{nameOf(project)}</span>
                <span>{project.highlight}</span>
              </button>
            </h3>
          </li>
        ))}
      </ul>
      <GoopStage opened={opened} onClose={() => setOpened(null)} />
    </>
  );
}
