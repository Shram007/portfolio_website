"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { indexedProjects as items, isOnSite, nameOf } from "@/lib/projectIndex";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import styles from "./ProjectIndex.module.css";

/** Matches the media query in the stylesheet: from here up, the details sit beside the names. */
const BESIDE = "(min-width: 1024px)";

export interface ProjectIndexProps {
  /** Width-axis value and resulting width for each project's name, keyed by project id. */
  measures: Record<number, { wdth: number; em: number }>;
}

function Details({ project }: { project: Project }) {
  const isDiagram = project.image?.endsWith("-architecture.svg");
  return (
    <>
      {project.image && (
        <div className={cn(styles.picture, isDiagram && styles.diagram)}>
          <Image
            src={project.image}
            alt={isDiagram ? `Architecture diagram of ${project.title}` : `Screenshot of ${project.title}`}
            fill
            sizes="(min-width: 1024px) 660px, 100vw"
          />
        </div>
      )}
      <p className={styles.result}>{project.highlight}</p>
      <div className={styles.about}>
        {project.title !== nameOf(project) && <p className={styles.fullTitle}>{project.title}</p>}
        <p>{project.description}</p>
      </div>
      <div className={styles.foot}>
        <dl className={styles.facts}>
          <dt>Kind</dt>
          <dd>{project.category}</dd>
          <dt>Built with</dt>
          <dd>{project.stack?.join(", ")}</dd>
        </dl>
        {(project.demoUrl || project.repoUrl) && (
          <div className={styles.links}>
            {project.demoUrl && (
              <a
                className={styles.primary}
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open demo: ${project.title} (opens in new tab)`}
              >
                Open demo
              </a>
            )}
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Source code: ${project.title} (opens in new tab)`}
              >
                Source code
              </a>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/**
 * Every project name set to one measure, with the open project's colour running from its name into the stage.
 * One list for all screens: the details follow their name in the markup and are placed beside the names when there is room.
 */
export default function ProjectIndex({ measures }: ProjectIndexProps) {
  const [openId, setOpenId] = useState<number | null>(items[0].id);
  // The colour the new one flows over. Null until the visitor opens something, so nothing animates on load.
  const [previousAccent, setPreviousAccent] = useState<string | null>(null);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const pressed = useRef<{ button: HTMLButtonElement; top: number } | null>(null);

  function toggle(project: Project, event: MouseEvent<HTMLButtonElement>) {
    const isOpen = project.id === openId;
    // Beside the names there is always one project on stage; stacked, a second press closes it.
    if (isOpen && window.matchMedia(BESIDE).matches) return;
    pressed.current = { button: event.currentTarget, top: event.currentTarget.getBoundingClientRect().top };
    setPreviousAccent(items.find((p) => p.id === openId)?.accent ?? project.accent);
    setOpenId(isOpen ? null : project.id);
  }

  // Closing a project above the pressed name would pull that name off screen, so hold it where it was.
  useLayoutEffect(() => {
    if (!pressed.current) return;
    const { button, top } = pressed.current;
    pressed.current = null;
    const moved = button.getBoundingClientRect().top - top;
    if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: "instant" });
  }, [openId]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = items.length - 1;
    const target = {
      ArrowDown: Math.min(index + 1, last),
      ArrowUp: Math.max(index - 1, 0),
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    names.current[target]?.focus();
  }

  return (
    <ul
      className={styles.index}
      data-moved={previousAccent !== null || undefined}
      style={{ "--count": items.length, "--previous": previousAccent ?? "transparent" } as CSSProperties}
    >
      {items.map((project, index) => {
        const isOpen = project.id === openId;
        const { wdth, em } = measures[project.id];
        return (
          <li
            key={project.id}
            className={cn(styles.item, isOpen && styles.open)}
            style={{ "--accent": project.accent, "--row": index } as CSSProperties}
          >
            <h3>
              <button
                ref={(el) => {
                  names.current[index] = el;
                }}
                type="button"
                className={styles.name}
                aria-expanded={isOpen}
                aria-controls={isOpen ? `project-${project.id}` : undefined}
                onClick={(event) => toggle(project, event)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span
                  className={cn(!isOnSite(project) && styles.outlined)}
                  style={{ "--wdth": wdth, "--em": em } as CSSProperties}
                >
                  {nameOf(project)}
                </span>
              </button>
            </h3>
            {isOpen && (
              <div id={`project-${project.id}`} className={styles.stage}>
                <Details project={project} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
