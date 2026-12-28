// Shared type definitions for the portfolio website

export interface Project {
  id: number;
  title: string;
  /** Short name set in the Projects index; defaults to the title. */
  name?: string;
  description?: string;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  /** Picture shown when the project is open: a 960x600 screenshot or architecture diagram under /projects (diagrams come from scripts/architecture-diagrams.mjs). */
  image?: string;
  /** Featured projects lead their half of the index. */
  featured?: boolean;
  /** Kind of work, listed with the project's details. */
  category: ProjectCategory;
  /** One-line key result, set large. */
  highlight: string;
  /** Colour (hex) that fills the stage when the project is open. Near-black text sits on it, so keep it light. */
  accent: string;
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
  technologies: string[];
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