// Shared type definitions for the portfolio website

export interface Project {
  id: number;
  title: string;
  description?: string;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  /** Picture shown when the project is open: a 960x600 screenshot or architecture diagram under /projects (diagrams come from scripts/architecture-diagrams.mjs). */
  image?: string;
  /** Featured projects lead their group. */
  featured?: boolean;
  /** Kind of work; picks the group the project is listed under. */
  category: ProjectCategory;
  /** One-line headline result shown beside the description. */
  highlight: string;
  /** Accent colour (hex) for the project's wire. */
  accent: string;
  /** What the system takes in, what it gives back, and the steps in between, in order. Keep it to what the description says. */
  flow: ProjectFlow;
}

export interface ProjectFlow {
  /** Lower-case phrase, read after "takes in". */
  in: string;
  /** Lower-case phrase, read after "gives back". */
  out: string;
  /** Steps from input to output, in order. */
  steps: string[];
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
  achievements: string[];
  technologies: string[];
  /** Big-number tiles shown above the bullets (values come from the bullets themselves). */
  highlights?: { value: string; label: string }[];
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