import { projects } from "@/lib/data/projects";
import type { Project } from "@/lib/types";

/** True when the demo is one of the static builds served from /demos on this site. */
export const isOnSite = (project: Project) => !!project.demoUrl?.startsWith("/");

export const nameOf = (project: Project) => project.name ?? project.title;

/** Projects that run on this site first, featured ones leading each half, otherwise in their listed order. */
export const indexedProjects: Project[] = [...projects].sort(
  (a, b) => Number(isOnSite(b)) - Number(isOnSite(a)) || Number(!!b.featured) - Number(!!a.featured)
);
