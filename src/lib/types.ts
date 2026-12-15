// Shared type definitions for the portfolio website

export interface Project {
  id: number;
  title: string;
  description?: string;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  /** Picture shown in the open shelf window: a 960x600 screenshot or architecture diagram under /projects (diagrams come from scripts/architecture-diagrams.mjs). */
  image?: string;
  /** Featured projects open first on the shelf. */
  featured?: boolean;
  /** Kind of work; picks the shelf filter and the generated cover pattern. */
  category: ProjectCategory;
  /** One-line headline result shown beside the description. */
  highlight: string;
  /** Accent colour (hex) for the project's cover and highlights. */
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