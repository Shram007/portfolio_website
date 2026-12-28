"use client";

import { useEffect, useRef, useState } from "react";
import GoopStage, { type Opened } from "@/components/goop/GoopStage";
import { covered, createPainter, linear, loop, prefersStill } from "@/components/goop/gl";
import { WORD } from "@/components/goop/shaders";
import { makeWord, type Word } from "@/components/goop/word";
import { indexedProjects as items, nameOf } from "@/lib/projectIndex";
import styles from "./goop.module.css";

/** One project's name at a time, made of goop. Point at another and this one melts away to make room. */
export default function Words() {
  const [current, setCurrent] = useState(0);
  const [opened, setOpened] = useState<Opened | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(0);

  useEffect(() => {
    wanted.current = current;
  }, [current]);

  useEffect(() => {
    const view = canvas.current!;
    const painter = createPainter(view, WORD);
    if (!painter) return;
    const still = prefersStill();
    const family = getComputedStyle(view).getPropertyValue("--font-display") || "sans-serif";
    let word: Word | null = null;
    let shown = -1;
    let melt = 0;
    let drop = 1;
    let color = [0, 0, 0];
    let madeFor = "";
    let ready = false;
    let visible = false;
    const cache = new Map<string, Word>();
    const start = () => (ready = true);
    document.fonts.load(`850 80px ${family.split(",")[0]}`).then(start, start);
    const observer = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "0px 0px -20% 0px" });
    observer.observe(view);

    const stop = loop((dt, now) => {
      if (!ready || !visible || covered()) return;
      const [w, h] = painter.resize();
      const above = 0.6 * window.innerHeight; // room to fall from
      const boxH = h - above - 9 * 16;
      const next = wanted.current;
      const key = `${next}/${w}/${boxH}`;
      if (madeFor !== key) {
        if (word && shown !== next && melt < 1 && !still) melt = Math.min(1, melt + dt / 0.42);
        else {
          const resized = shown === next;
          word = cache.get(key) ?? makeWord(nameOf(items[next]), Math.round(w), Math.round(boxH), family);
          cache.set(key, word);
          painter.texture(word.data, word.width, word.height);
          color = linear(items[next].accent);
          shown = next;
          madeFor = key;
          melt = 0;
          drop = resized || still ? 0 : 1;
        }
      } else if (melt > 0) melt = Math.max(0, melt - dt / 0.3); // changed their mind on the way
      else if (drop > 0) drop = Math.max(0, drop - dt / 0.62);
      if (!word) return;
      const runs = word.runs.map((v, i) => (i % 4 === 1 ? v + above : v));
      painter.pace(dt * 1000);
      painter.clear();
      const fall = drop * drop * (3 - 2 * drop);
      painter.paint({
        uTime: still ? 3 : now % 1000,
        uColor: color,
        uWord: 0,
        uBox: [0, above, word.width, word.height],
        uRun: runs,
        uMelt: melt,
        uDrop: fall,
        uR: word.round,
      });
    });
    return () => {
      stop();
      observer.disconnect();
      painter.dispose();
    };
  }, []);

  const open = (index: number, x: number) => setOpened({ index, x: x || window.innerWidth / 2 });

  return (
    <>
      <div className={styles.word}>
        <canvas ref={canvas} aria-hidden />
        <button type="button" aria-haspopup="dialog" aria-label={`Open ${nameOf(items[current])}`} onClick={(e) => open(current, e.clientX)} />
      </div>
      <ul className={styles.picks}>
        {items.map((project, index) => (
          <li key={project.id}>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-current={index === current || undefined}
              style={{ "--pick": project.accent } as React.CSSProperties}
              onPointerEnter={(e) => e.pointerType === "mouse" && setCurrent(index)}
              onFocus={() => setCurrent(index)}
              onClick={(e) => {
                setCurrent(index);
                open(index, e.clientX);
              }}
            >
              {nameOf(project)}
            </button>
          </li>
        ))}
      </ul>
      <GoopStage opened={opened} onClose={() => setOpened(null)} />
    </>
  );
}
