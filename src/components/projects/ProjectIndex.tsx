"use client";

import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import ColorDrip from "@/components/projects/ColorDrip";
import Section from "@/components/ui/Section";
import { indexedProjects as items, isOnSite, nameOf } from "@/lib/projectIndex";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import styles from "./ProjectIndex.module.css";

/** Matches the media query in the stylesheet: from here up, the details sit beside the names. */
const BESIDE = "(min-width: 1024px)";

export interface ProjectIndexProps {
  /** The section's heading, passed in so it takes the colour with everything else. */
  children?: ReactNode;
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
 * Every project name set to one measure, over the open project's colour.
 * One list for all screens: the details follow their name in the markup and are placed beside the names when there is room.
 */
export default function ProjectIndex({ measures, children }: ProjectIndexProps) {
  const [openId, setOpenId] = useState<number | null>(items[0].id);
  // No colour until the section comes into view. After that it is the last project opened.
  const [color, setColor] = useState<string | null>(null);
  // The first colour arrives by itself, and only then does the text change with it row by row.
  const [touched, setTouched] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const pressed = useRef<{ button: HTMLButtonElement; top: number } | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setColor((current) => current ?? items[0].accent);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -45% 0px" },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  function toggle(project: Project, event: MouseEvent<HTMLButtonElement>) {
    const isOpen = project.id === openId;
    // Beside the names there is always one project on stage; stacked, a second press closes it.
    if (isOpen && window.matchMedia(BESIDE).matches) return;
    pressed.current = { button: event.currentTarget, top: event.currentTarget.getBoundingClientRect().top };
    setOpenId(isOpen ? null : project.id);
    if (!isOpen) setColor(project.accent);
    setTouched(true);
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
    <div
      ref={root}
      className={cn(styles.section, color && styles.colored, color && !touched && styles.arriving)}
      style={color ? ({ "--color": color } as CSSProperties) : undefined}
    >
      <ColorDrip color={color} />
      {/* A little wider than other sections so the details have room beside the names. */}
      <Section ariaLabelledby="projects-title" className="max-w-7xl">
        {children}
        <ul className={styles.index}>
          {items.map((project, index) => {
            const isOpen = project.id === openId;
            const { wdth, em } = measures[project.id];
            return (
              <li
                key={project.id}
                className={cn(styles.item, isOpen && styles.open)}
                style={{ "--row": index } as CSSProperties}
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
      </Section>
    </div>
  );
}
