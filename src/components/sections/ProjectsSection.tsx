"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ProjectCard } from "@/components/projects/ProjectCard";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";
import ViewToggle from "@/components/ui/ViewToggle";
import { projects } from "@/lib/data/projects";
import { useMediaQuery } from "@/lib/hooks";

// three-dimensional view loads only when someone asks for it
const ProjectsCarousel3D = dynamic(() => import("@/components/sections/ProjectsCarousel3D"), { ssr: false });

const FEATURED_COUNT = 3;

// Projects marked featured lead the grid; the rest keep their listed order.
const orderedProjects = [...projects].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));

type View = "grid" | "3d";

export default function ProjectsSection() {
  const [view, setView] = useState<View>("grid");
  const [showAll, setShowAll] = useState(false);

  // 3D needs a pointer-and-motion-friendly device; others only ever see the grid.
  const canShow3D = useMediaQuery("(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)");
  const in3D = canShow3D && view === "3d";

  const visible = showAll ? orderedProjects : orderedProjects.slice(0, FEATURED_COUNT);
  const hiddenCount = projects.length - FEATURED_COUNT;

  return (
    <div className="section-enter">
      <Section ariaLabelledby="projects-title">
        <SectionHeader title="Projects" subtitle="A showcase of my work" titleId="projects-title" />

        {canShow3D && (
          <div className="mb-10 text-center">
            <ViewToggle
              label="Projects view"
              value={view}
              onChange={setView}
              options={[
                { value: "grid", label: "Grid" },
                { value: "3d", label: "3D" },
              ]}
            />
          </div>
        )}

        {in3D ? (
          <ProjectsCarousel3D />
        ) : (
          <>
            <ul id="project-list" className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:gap-8 lg:grid-cols-3">
              {visible.map((project) => (
                <li key={project.id}>
                  <ProjectCard
                    title={project.title}
                    description={project.description}
                    stack={project.stack}
                    repoUrl={project.repoUrl}
                    demoUrl={project.demoUrl}
                    image={project.image}
                  />
                </li>
              ))}
            </ul>

            {hiddenCount > 0 && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  aria-expanded={showAll}
                  aria-controls="project-list"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-neutral-500/50 px-5 text-sm font-medium transition-colors hover:bg-neutral-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
                >
                  {showAll ? "Show fewer projects" : `Show all projects (${projects.length})`}
                  <ChevronDown
                    className={`h-4 w-4 transition-transform motion-reduce:transition-none ${showAll ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
              </div>
            )}
          </>
        )}
      </Section>
    </div>
  );
}
