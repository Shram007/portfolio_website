"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { ProjectCover } from "@/components/projects/ProjectCover";
import { projects } from "@/lib/data/projects";
import { SITE_URL } from "@/lib/site";
import { PROJECT_CATEGORIES, type Project, type ProjectCategory } from "@/lib/types";
import { cn } from "@/lib/utils";
import styles from "./ProjectShelf.module.css";

// Featured projects open first; the rest keep their listed order.
const ordered = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
const shelfNumber = new Map(ordered.map((p, i) => [p.id, String(i + 1).padStart(2, "0")]));

type Filter = "All" | ProjectCategory;
const FILTERS: Filter[] = ["All", ...PROJECT_CATEGORIES];

function kindOf(p: Project) {
  if (p.demoUrl) return "Live demo";
  if (p.repoUrl) return "Source only";
  return "Research";
}

/** Address shown in the window's bar: the demo, else the repo, else a research label. */
function addressOf(p: Project) {
  const strip = (u: string) => u.replace(/^https?:\/\//, "").replace(/\.git$/, "").replace(/\/(index\.html)?$/, "");
  if (p.demoUrl) return strip(p.demoUrl.startsWith("/") ? SITE_URL + p.demoUrl : p.demoUrl);
  if (p.repoUrl) return strip(p.repoUrl);
  return `Research · ${p.stack?.[0] ?? "notebook"}`;
}

const accentStyle = (p: Project) => ({ "--pc": p.accent }) as CSSProperties;

function Detail({ project, headingId }: { project: Project; headingId?: string }) {
  return (
    <>
      <div className={styles.detailMain}>
        <p className={styles.eyebrow}>
          <b>{project.category}</b>
          <span aria-hidden>·</span>
          <span>{kindOf(project)}</span>
        </p>
        <h3 id={headingId} className={styles.detailTitle}>{project.title}</h3>
        {project.description && <p className={styles.detailText}>{project.description}</p>}
      </div>
      <div className={styles.detailSide}>
        <div className={styles.highlight}>
          <span>Key result</span>
          <strong>{project.highlight}</strong>
        </div>
        {!!project.stack?.length && (
          <ul className={styles.tags} aria-label="Tech stack">
            {project.stack.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {(project.demoUrl || project.repoUrl) && (
          <div className={styles.buttons}>
            {project.demoUrl && (
              <a
                className={cn(styles.button, styles.primary)}
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Live demo: ${project.title} (opens in new tab)`}
              >
                Live demo <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            )}
            {project.repoUrl && (
              <a
                className={styles.button}
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Source code: ${project.title} (opens in new tab)`}
              >
                Source <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default function ProjectShelf() {
  const [filter, setFilter] = useState<Filter>("All");
  const [activeId, setActiveId] = useState(ordered[0].id);
  const spines = useRef(new Map<number, HTMLButtonElement>());

  const visible = filter === "All" ? ordered : ordered.filter((p) => p.category === filter);
  const active = visible.find((p) => p.id === activeId) ?? visible[0];
  const position = visible.indexOf(active);

  function open(id: number, focus = false) {
    setActiveId(id);
    if (focus) spines.current.get(id)?.focus();
  }

  function step(delta: number, focus = false) {
    const next = visible[(position + delta + visible.length) % visible.length];
    open(next.id, focus);
  }

  function onSpineKey(e: KeyboardEvent<HTMLButtonElement>) {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!delta) return;
    e.preventDefault();
    step(delta, true);
  }

  function chooseFilter(f: Filter) {
    setFilter(f);
    const list = f === "All" ? ordered : ordered.filter((p) => p.category === f);
    if (!list.some((p) => p.id === activeId)) open(list[0].id);
  }

  return (
    <div className={styles.root}>
      <div className={styles.controls}>
        <div className={styles.filters} role="group" aria-label="Filter projects by kind">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => chooseFilter(f)}>
              {f}
              <sup>{f === "All" ? ordered.length : ordered.filter((p) => p.category === f).length}</sup>
            </button>
          ))}
        </div>
        <div className={styles.nav}>
          <button type="button" onClick={() => step(-1)} aria-label="Previous project">
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </button>
          <span aria-live="polite">
            <b>{String(position + 1).padStart(2, "0")}</b> / {String(visible.length).padStart(2, "0")}
          </span>
          <button type="button" onClick={() => step(1)} aria-label="Next project">
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      <ul className={styles.shelf} aria-label="Projects">
        {visible.map((p) => {
          const on = p.id === active.id;
          return (
            <li key={p.id} className={cn(styles.slice, on && styles.on)} style={accentStyle(p)} data-shelf-item>
              <ProjectCover id={p.id} className={styles.cover} />

              <button
                ref={(el) => {
                  if (el) spines.current.set(p.id, el);
                  else spines.current.delete(p.id);
                }}
                type="button"
                className={styles.spine}
                aria-expanded={on}
                aria-controls="project-detail"
                tabIndex={on ? 0 : -1}
                onClick={() => open(p.id)}
                onKeyDown={onSpineKey}
                data-shelf-spine
              >
                <span className={styles.no} aria-hidden>{shelfNumber.get(p.id)}</span>
                <span className={styles.name}>{p.title}</span>
                <span className={cn(styles.dot, p.demoUrl && styles.live)} aria-hidden />
              </button>

              {on && (
                <div className={styles.screen}>
                  <div className={styles.meta} aria-hidden>
                    <span className={styles.big}>{shelfNumber.get(p.id)}</span>
                    <span className={styles.metaText}>
                      <b>{p.category}</b>
                      <span>{p.title}</span>
                    </span>
                  </div>
                  <div className={styles.window}>
                    <div className={styles.chrome}>
                      <i />
                      <i />
                      <i />
                      <span className={styles.url}>{addressOf(p)}</span>
                      <span className={cn(styles.kind, p.demoUrl && styles.live)}>{kindOf(p)}</span>
                    </div>
                    <div className={styles.viewport}>
                      {p.image && (
                        <Image
                          src={p.image}
                          alt={p.image.endsWith("-architecture.svg") ? `Architecture diagram of ${p.title}` : `Screenshot of ${p.title}`}
                          fill
                          sizes="(min-width: 1024px) 720px, 100vw"
                          className={styles.shot}
                        />
                      )}
                    </div>
                  </div>
                  <div className={styles.inlineDetail}>
                    <Detail project={p} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <section
        id="project-detail"
        className={styles.detail}
        style={accentStyle(active)}
        aria-labelledby="project-detail-title"
        key={active.id}
      >
        <Detail project={active} headingId="project-detail-title" />
      </section>
    </div>
  );
}
