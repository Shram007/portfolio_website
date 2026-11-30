"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowUpRight, Code2, Github } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProjectCardProps } from "@/lib/types";

/** True while the element's text is cut off by line-clamp. */
function useIsClamped<T extends HTMLElement>(ref: React.RefObject<T | null>, enabled: boolean) {
  const [clamped, setClamped] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const check = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, enabled]);
  return clamped;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500";

const action = `inline-flex min-h-11 items-center gap-1.5 rounded-md px-4 text-sm font-medium transition-colors ${focusRing}`;

export function ProjectCard({ title, description, stack = [], repoUrl, demoUrl, image, className }: ProjectCardProps) {
  const [expanded, setExpanded] = React.useState(false);
  const descriptionId = React.useId();
  const descriptionRef = React.useRef<HTMLParagraphElement>(null);
  const clamped = useIsClamped(descriptionRef, !expanded);

  const MAX_TAGS = 3;
  const shownTags = stack.slice(0, MAX_TAGS);
  const hiddenTags = stack.slice(MAX_TAGS);

  const picture = image ? (
    <Image
      src={image}
      // decorative: the title and description right below say what it is
      alt=""
      fill
      sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
      className="object-cover object-top transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
    />
  ) : (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-neutral-500 dark:text-neutral-400">
      <Code2 className="h-7 w-7" aria-hidden />
      <span className="text-xs font-medium">Source code only</span>
    </div>
  );

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-[box-shadow,border-color,translate] duration-200 hover:border-neutral-300 hover:shadow-lg motion-safe:hover:-translate-y-0.5 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700 dark:hover:shadow-black/40",
        className
      )}
    >
      {/* Preview: clicking the screenshot opens the demo as a mouse shortcut; the button below is the real link */}
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden border-b border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900">
        {image && demoUrl ? (
          <a href={demoUrl} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
            {picture}
          </a>
        ) : (
          picture
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-semibold leading-7 tracking-tight">{title}</h3>

        {description && (
          <>
            <p
              id={descriptionId}
              ref={descriptionRef}
              className={cn(
                "mt-1 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300",
                !expanded && "line-clamp-3 h-[4.3rem]"
              )}
            >
              {description}
            </p>
            {/* the row is kept even when empty so every card's tags line up */}
            {clamped || expanded ? (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                aria-controls={descriptionId}
                className={cn(
                  "mt-0.5 block h-6 cursor-pointer self-start rounded-sm text-xs font-medium leading-6 text-violet-700 underline underline-offset-4 hover:no-underline dark:text-violet-300",
                  focusRing
                )}
              >
                {expanded ? "Show less" : "Read more"}
                <span className="sr-only"> about {title}</span>
              </button>
            ) : (
              <div className="mt-0.5 h-6" aria-hidden />
            )}
          </>
        )}

        {!!stack.length && (
          <ul
            className={cn("mt-3 flex gap-2", expanded ? "flex-wrap" : "h-6 flex-nowrap overflow-hidden")}
            aria-label="Tech stack"
          >
            {(expanded ? stack : shownTags).map((tag) => (
              <li
                key={tag}
                className="shrink-0 whitespace-nowrap rounded-md bg-neutral-100 px-2 py-0.5 text-xs leading-5 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
              >
                {tag}
              </li>
            ))}
            {hiddenTags.length > 0 && (
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  aria-expanded={expanded}
                  aria-label={expanded ? "Show fewer details" : `Show ${hiddenTags.length} more: ${hiddenTags.join(", ")}`}
                  className={cn(
                    "cursor-pointer whitespace-nowrap rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium leading-5 text-violet-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-violet-300 dark:hover:bg-neutral-700",
                    focusRing
                  )}
                >
                  {expanded ? "Less" : `+${hiddenTags.length}`}
                </button>
              </li>
            )}
          </ul>
        )}

        {(repoUrl || demoUrl) && (
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            {demoUrl && (
              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  action,
                  "bg-neutral-900 text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                )}
                aria-label={`Live demo: ${title} (opens in new tab)`}
              >
                Live demo <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            )}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(action, "border border-neutral-500/50 hover:bg-neutral-500/10")}
                aria-label={`Code: ${title} on GitHub (opens in new tab)`}
              >
                <Github className="h-4 w-4" aria-hidden /> Code
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
