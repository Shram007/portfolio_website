"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { createPainter, linear, loop, prefersStill, type Painter } from "@/components/goop/gl";
import { POUR } from "@/components/goop/shaders";
import { indexedProjects as items, nameOf } from "@/lib/projectIndex";
import styles from "./goop.module.css";

export interface Opened {
  index: number;
  /** Where the goop breaks out first, in px from the left. */
  x: number;
}

interface Coat {
  color: number[];
  x: number;
  seed: number;
  pour: number;
}

// goop is slow to let go, then runs
const run = (t: number) => t * t * (2.4 - 1.4 * t);

/** One project over the whole screen. Its goop pours in over the page and runs off the bottom when you close it. */
export default function GoopStage({ opened, onClose }: { opened: Opened | null; onClose: () => void }) {
  return opened && <Stage key="stage" opened={opened} onClose={onClose} />;
}

function Stage({ opened, onClose }: { opened: Opened; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const coats = useRef<Coat[]>([]);
  const closing = useRef(false);
  const drain = useRef(0);
  const [index, setIndex] = useState(opened.index);
  const [phase, setPhase] = useState<"pouring" | "open" | "closing">("pouring");
  const project = items[index];

  const pour = useCallback((next: number, x: number) => {
    coats.current.push({ color: linear(items[next].accent), x, seed: 1 + Math.random() * 60, pour: prefersStill() ? 1 : 0 });
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    setPhase("closing");
    if (prefersStill() || !canvas.current?.dataset.live) onClose();
  }, [onClose]);

  function go(step: number, x: number) {
    if (phase !== "open") return;
    const next = (index + step + items.length) % items.length;
    setPhase("pouring");
    pour(next, x);
    window.setTimeout(() => {
      setIndex(next);
      dialog.current?.scrollTo({ top: 0, behavior: "instant" });
    }, 260);
  }

  useEffect(() => {
    const box = dialog.current!;
    const view = canvas.current!;
    const page = document.documentElement;
    const bar = window.innerWidth - page.clientWidth;
    box.showModal();
    page.style.overflow = "hidden";
    page.style.paddingRight = `${bar}px`;
    pour(opened.index, opened.x);

    const painter: Painter | null = createPainter(view, POUR);
    if (!painter) {
      // no WebGL: the plain colour still fills the screen (see .stage in the stylesheet)
      setPhase("open");
    } else view.dataset.live = "true";

    const point = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (point.z < 0.02) [point.x, point.y] = [e.clientX, e.clientY];
      [point.tx, point.ty, point.tz] = [e.clientX, e.clientY, 1];
    };
    const leave = () => (point.tz = 0);
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);

    let shown = 0;
    let done = false;
    const still = prefersStill();
    const stop = painter
      ? loop((dt, now) => {
          const ms = dt * 1000;
          const list = coats.current;
          const top = list[list.length - 1];
          top.pour = Math.min(1, top.pour + dt / 1.5);
          if (top.pour > 0.8 && !closing.current && shown !== list.length) {
            shown = list.length;
            setPhase("open");
          }
          page.toggleAttribute("data-goop-open", !closing.current && (list.length > 1 || top.pour === 1));
          if (top.pour === 1 && list.length > 1) {
            list.splice(0, list.length - 1);
            shown = 1;
          }
          if (closing.current) {
            drain.current += dt / 1.15;
            if (drain.current >= 1 && !done) {
              done = true;
              onClose();
              return;
            }
          }
          point.x += (point.tx - point.x) * Math.min(1, dt * 7);
          point.y += (point.ty - point.y) * Math.min(1, dt * 7);
          point.z += (point.tz - point.z) * Math.min(1, dt * 3);
          painter.pace(ms);
          const [w] = painter.resize();
          painter.clear();
          const pic = picture.current?.getBoundingClientRect();
          list.forEach((coat, i) => {
            const last = i === list.length - 1;
            painter.paint({
              uTime: still ? 3 : now % 1000,
              uColor: coat.color,
              uSeed: coat.seed,
              uOrigin: Math.min(Math.max(coat.x, 0), w),
              uPour: run(coat.pour),
              uDrain: last ? run(drain.current) : 0,
              uCalm: 0.45,
              uPoint: [point.x, point.y, still ? 0 : point.z],
              uPic: pic && coat.pour > 0.8 && !closing.current ? [pic.x, pic.y, pic.width, pic.height] : [0, 0, 0, 0],
            });
          });
        })
      : () => {};

    return () => {
      stop();
      painter?.dispose();
      page.style.overflow = "";
      page.style.paddingRight = "";
      page.removeAttribute("data-goop-open");
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
    // the stage lives from open to close; later projects arrive through go()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDiagram = project.image?.endsWith("-architecture.svg");
  return (
    <dialog
      ref={dialog}
      className={styles.stage}
      data-phase={phase}
      style={{ "--color": project.accent } as React.CSSProperties}
      aria-labelledby="goop-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1, window.innerWidth * 0.8);
        if (e.key === "ArrowLeft") go(-1, window.innerWidth * 0.2);
      }}
    >
      <canvas ref={canvas} className={styles.coat} aria-hidden />
      <div className={styles.content}>
        <div className={styles.bar}>
          <button type="button" onClick={(e) => go(-1, e.clientX)} aria-label="Previous project">
            <ArrowLeft aria-hidden />
          </button>
          <button type="button" onClick={(e) => go(1, e.clientX)} aria-label="Next project">
            <ArrowRight aria-hidden />
          </button>
          <button type="button" onClick={close} aria-label="Close project">
            <X aria-hidden />
          </button>
        </div>
        <h2 id="goop-title" className={styles.title}>
          {nameOf(project)}
        </h2>
        <div className={styles.columns}>
          <div className={styles.words}>
            <p className={styles.result}>{project.highlight}</p>
            <p>{project.description}</p>
            <p className={styles.stack}>{project.stack?.join(", ")}</p>
            {(project.demoUrl || project.repoUrl) && (
              <div className={styles.links}>
                {project.demoUrl && (
                  <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open demo: ${project.title} (opens in new tab)`}>
                    Open demo
                  </a>
                )}
                {project.repoUrl && (
                  <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" aria-label={`Source code: ${project.title} (opens in new tab)`}>
                    Source code
                  </a>
                )}
              </div>
            )}
          </div>
          {project.image && (
            <div ref={picture} className={styles.picture} data-diagram={isDiagram || undefined}>
              <Image
                src={project.image}
                alt={isDiagram ? `Architecture diagram of ${project.title}` : `Screenshot of ${project.title}`}
                fill
                sizes="(min-width: 900px) 640px, 100vw"
              />
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
