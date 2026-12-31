import { projects } from "@/lib/data/projects";
import type { Project } from "@/lib/types";

/** True when the demo is one of the static builds served from /demos on this site. */
export const isOnSite = (project: Project) => !!project.demoUrl?.startsWith("/");

export const nameOf = (project: Project) => project.name ?? project.title;

const featuredFirst = (a: Project, b: Project) => Number(!!b.featured) - Number(!!a.featured);

/** Projects whose demo runs inside the page. */
export const runningProjects = projects.filter(isOnSite).sort(featuredFirst);

/** Everything else: the ones you can open somewhere first, then those with code to read. */
export const otherProjects = projects
  .filter((project) => !isOnSite(project))
  .sort((a, b) => Number(!!b.demoUrl) - Number(!!a.demoUrl) || Number(!!b.repoUrl) - Number(!!a.repoUrl) || featuredFirst(a, b));

export interface Shot {
  src: string;
  screen: "wide" | "phone";
  /** Only set when the app has a dark look of its own. */
  theme?: "light" | "dark";
}

/** Large pictures of a demo that runs here, for laptops and phones (public/projects/live). */
export function shotsOf(project: Project): Shot[] {
  const file = `/projects/live/${project.demoUrl!.split("/")[2]}`;
  return (["wide", "phone"] as const).flatMap((screen): Shot[] =>
    project.demoFollowsTheme
      ? [
          { src: `${file}-${screen}.jpg`, screen, theme: "light" },
          { src: `${file}-${screen}-dark.jpg`, screen, theme: "dark" },
        ]
      : [{ src: `${file}-${screen}.jpg`, screen }]
  );
}
