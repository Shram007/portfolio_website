// Shared type definitions for the portfolio website

export interface Project {
  id: number;
  title: string;
  /** Short name shown in the Projects section; defaults to the title. */
  name?: string;
  description?: string;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  /** For a demo that runs on this site: it turns dark with the visitor's system, so it has a picture for each. */
  demoFollowsTheme?: boolean;
  /** Picture shown when the project is open: a 960x600 screenshot or architecture diagram under /projects (diagrams come from scripts/architecture-diagrams.mjs). */
  image?: string;
  /** Featured projects come first among those that run on this site, and among those that don't. */
  featured?: boolean;
  /** Kind of work, listed with the project's details. */
  category: ProjectCategory;
  /** One-line key result, shown beside the name. */
  highlight: string;
}

export const PROJECT_CATEGORIES = ["Voice AI", "Agents", "Full-stack", "ML research"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export interface SkillsData {
  [category: string]: string[];
}

export interface WorkExperienceItem {
  id: string;
  company: string;
  position: string;
  location: string;
  startDate: string; // YYYY-MM
  endDate?: string;  // YYYY-MM (optional when current=true)
  current: boolean;
  description: string;
  /** One per line of work. `**double asterisks**` mark the part to read first. */
  achievements: string[];
  companyUrl?: string;
}

export interface Education {
  id: string;
  degree: string;
  field: string;
  school: string;
  location: string;
  startMonth?: string;
  startYear: string;
  endMonth?: string;
  endYear: string;
  status: "completed" | "in-progress";
  gpa?: string;
  achievements?: string[];
  coursework?: string[];
  description?: string;
}