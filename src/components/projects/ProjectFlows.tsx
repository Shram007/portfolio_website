"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { projects } from "@/lib/data/projects";
import { PROJECT_CATEGORIES, type Project } from "@/lib/types";
import styles from "./ProjectFlows.module.css";

/** Projects grouped by kind of work, featured ones first inside each group. */
const groups = PROJECT_CATEGORIES.map((category) => ({
  category,
  items: projects
    .filter((p) => p.category === category)
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured)),
})).filter((g) => g.items.length > 0);

const firstOpen = groups[0].items[0].id;

function kindOf(p: Project) {
  if (p.demoUrl) return "Live demo";
  if (p.repoUrl) return "Code on GitHub";
  return "Research";
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function Row({ project, open, onToggle }: { project: Project; open: boolean; onToggle: () => void }) {
  const { flow } = project;
  const panelId = `project-${project.id}`;
  const titleId = `${panelId}-title`;

  return (
    <li
      className={styles.row}
      data-open={open || undefined}
      style={{ "--pc": project.accent, "--n": flow.steps.length } as CSSProperties}
      data-project-row
    >
      <h4 className={styles.head}>
        <button
          type="button"
          className={styles.trigger}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className={styles.name}>
            <span id={titleId}>{project.title}</span>
            <span className={styles.kind}>{kindOf(project)}</span>
          </span>
          <span className={styles.in}>
            <span className={styles.sr}>takes in </span>
            {flow.in}
          </span>
          <span className={styles.wire} aria-hidden>
            {flow.steps.map((s, i) => (
              <i key={s} style={{ "--i": i } as CSSProperties} />
            ))}
          </span>
          <span className={styles.out}>
            <span className={styles.sr}>, gives back </span>
            {flow.out}
          </span>
        </button>
      </h4>

      <div id={panelId} role="region" aria-labelledby={titleId} className={styles.panel} inert={!open}>
        <div className={styles.panelInner}>
          <div className={styles.body}>
            <div className={styles.path}>
              <p className={styles.pathIn}>
                <span className={styles.pathLabel}>Takes in</span>
                {flow.in}
              </p>
              <ol className={styles.steps} aria-label={`How ${project.title} works, step by step`}>
                {flow.steps.map((s, i) => (
                  <li key={s} style={{ "--i": i } as CSSProperties}>
                    {s}
                  </li>
                ))}
              </ol>
              <p className={styles.pathOut}>
                <span className={styles.pathLabel}>Gives back</span>
                {flow.out}
              </p>
            </div>

            <div className={styles.detail}>
              {project.image && (
                <figure className={styles.shot}>
                  <Image
                    src={project.image}
                    alt={project.image.endsWith("-architecture.svg") ? `Architecture diagram of ${project.title}` : `Screenshot of ${project.title}`}
                    width={960}
                    height={600}
                    sizes="(min-width: 1024px) 560px, 100vw"
                  />
                </figure>
              )}
              {project.description && <p className={styles.description}>{project.description}</p>}
              <dl className={styles.facts}>
                <div>
                  <dt>Result</dt>
                  <dd className={styles.result}>{project.highlight}</dd>
                </div>
                {!!project.stack?.length && (
                  <div>
                    <dt>Built with</dt>
                    <dd>{project.stack.join(", ")}</dd>
                  </div>
                )}
              </dl>
              {(project.demoUrl || project.repoUrl) && (
                <p className={styles.links}>
                  {project.demoUrl && (
                    <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                      Try the live demo<span className={styles.sr}> of {project.title} (opens in new tab)</span>
                    </a>
                  )}
                  {project.repoUrl && (
                    <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                      Read the code<span className={styles.sr}> for {project.title} (opens in new tab)</span>
                    </a>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/**
 * Projects as an index of systems: each row reads as what the project takes in,
 * a wire with one bead per step, and what it gives back. Opening a row lights the
 * beads in order and draws the full path, in to out, beside the screen and the links.
 */
export default function ProjectFlows() {
  const [openId, setOpenId] = useState<number | null>(firstOpen);

  return (
    <div className={styles.root}>
      {groups.map((g) => (
        <section key={g.category} className={styles.group} aria-labelledby={`group-${slug(g.category)}`}>
          <h3 id={`group-${slug(g.category)}`} className={styles.groupTitle}>
            {g.category}
          </h3>
          <ul className={styles.rows}>
            {g.items.map((p) => (
              <Row
                key={p.id}
                project={p}
                open={openId === p.id}
                onToggle={() => setOpenId((cur) => (cur === p.id ? null : p.id))}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
