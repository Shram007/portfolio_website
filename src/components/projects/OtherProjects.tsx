import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { nameOf, otherProjects } from "@/lib/projectIndex";
import styles from "./projects.module.css";

/** The rest of the work, one quiet line each. The browser opens and closes them, no script needed. */
export default function OtherProjects() {
  return (
    <ul className={styles.others}>
      {otherProjects.map((project) => {
        const isDiagram = project.image?.endsWith("-architecture.svg");
        const links = [
          { href: project.demoUrl, text: "Demo", label: `Open demo: ${project.title}` },
          { href: project.repoUrl, text: "Code", label: `Source code: ${project.title}` },
        ].filter((link) => link.href);
        return (
          <li key={project.id}>
            <details>
              <summary>
                <h4>{nameOf(project)}</h4>
                <p>{project.highlight}</p>
                <ChevronDown aria-hidden className={styles.chevron} />
              </summary>
              <div className={styles.more}>
                {project.image && (
                  <div className={styles.small} data-diagram={isDiagram || undefined}>
                    <Image
                      src={project.image}
                      alt={isDiagram ? `Architecture diagram of ${project.title}` : `Screenshot of ${project.title}`}
                      fill
                      sizes="(min-width: 768px) 420px, 94vw"
                    />
                  </div>
                )}
                <div className="space-y-3">
                  {project.title !== nameOf(project) && <p className="font-semibold">{project.title}</p>}
                  <p className="max-w-[65ch]">{project.description}</p>
                  <p className={styles.stack}>
                    <span className="sr-only">Built with </span>
                    {project.stack?.join(", ")}
                  </p>
                </div>
              </div>
            </details>
            {links.length > 0 && (
              <p className={styles.links}>
                {links.map(({ href, text, label }) => (
                  <a key={text} className={styles.link} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in new tab)`}>
                    {text}
                  </a>
                ))}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
