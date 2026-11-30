// Shared type definitions for the portfolio website

export interface Project {
  id: number;
  title: string;
  description?: string;
  stack?: string[];
  repoUrl?: string;
  demoUrl?: string;
  /** Preview picture for the card and the 3D view: a demo screenshot under /projects, or an older cover image. */
  image?: string;
  /** Shown in the first row of the grid before "Show all projects". */
  featured?: boolean;
}

export type ProjectCardProps = Pick<Project, "title" | "description" | "stack" | "repoUrl" | "demoUrl" | "image"> & {
  className?: string;
};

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