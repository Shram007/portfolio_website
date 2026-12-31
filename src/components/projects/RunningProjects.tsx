"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { nameOf, runningProjects, shotsOf } from "@/lib/projectIndex";
import type { Project } from "@/lib/types";
import styles from "./projects.module.css";

/** Demos are drawn at this width and scaled to fit, so a laptop shows the whole app, as in its picture. */
const APP_WIDTH = 1280;

/** One picture per screen, and per theme where the app has two. The stylesheet shows the right one, and the browser only fetches that one. */
function Pictures({ project }: { project: Project }) {
  return shotsOf(project).map(({ src, screen, theme }) => (
    <Image
      key={src}
      src={src}
      alt={`${nameOf(project)} in use`}
      fill
      sizes={screen === "wide" ? "(min-width: 1360px) 1280px, 94vw" : "94vw"}
      className={styles.picture}
      data-screen={screen}
      data-theme={theme}
    />
  ));
}

interface ScreenProps {
  project: Project;
  running: boolean;
  onRun: () => void;
  onStop: () => void;
}

/** The project's picture until you press it, then the app itself in the same place. */
function Screen({ project, running, onRun, onStop }: ScreenProps) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const starter = useRef<HTMLButtonElement>(null);
  const wasRunning = useRef(false);
  const [loaded, setLoaded] = useState(false);
  const name = nameOf(project);

  useEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(() => el.style.setProperty("--fit", String(el.clientWidth / APP_WIDTH)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (running) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.current!.scrollIntoView({ block: "center", behavior: still ? "instant" : "smooth" });
    } else if (wasRunning.current) {
      setLoaded(false);
      starter.current?.focus({ preventScroll: true });
    }
    wasRunning.current = running;
  }, [running]);

  return (
    <div className={styles.place}>
      <div ref={box} className={styles.screen} data-loaded={(running && loaded) || undefined}>
        {running && (
          <iframe
            ref={frame}
            src={project.demoUrl}
            title={`${name}, running with made-up data`}
            className={styles.app}
            onLoad={() => {
              setLoaded(true);
              frame.current?.focus({ preventScroll: true });
            }}
          />
        )}
        <div className={styles.cover}>
          <Pictures project={project} />
        </div>
        {!running && (
          <button ref={starter} type="button" className={styles.run} onClick={onRun} aria-label={`Use ${name} here`}>
            <span>Use it here</span>
          </button>
        )}
        {/* phones: the app needs the whole screen, so it opens on its own page */}
        <a className={styles.open} href={project.demoUrl} target="_blank" rel="noopener noreferrer" aria-label={`Use ${name} (opens in new tab)`}>
          <span>Use it</span>
        </a>
      </div>
      {running && (
        <button type="button" className={styles.stop} onClick={onStop}>
          <X aria-hidden className="h-4 w-4" />
          Close {name}
        </button>
      )}
    </div>
  );
}

/** Projects you can use without leaving the page. One runs at a time. */
export default function RunningProjects() {
  const [runningId, setRunningId] = useState<number | null>(null);
  return (
    <ul className={styles.running}>
      {runningProjects.map((project) => (
        <li key={project.id} className={styles.project}>
          <div className={styles.head}>
            <h3>{nameOf(project)}</h3>
            <p>{project.highlight}</p>
          </div>
          <Screen
            project={project}
            running={runningId === project.id}
            onRun={() => setRunningId(project.id)}
            onStop={() => setRunningId(null)}
          />
          <div className={styles.about}>
            <p>{project.description}</p>
            <div>
              <p className={styles.stack}>
                <span className="sr-only">Built with </span>
                {project.stack?.join(", ")}
              </p>
              <a className={styles.link} href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                Open full page
                <span className="sr-only">: {nameOf(project)} (opens in new tab)</span>
              </a>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
