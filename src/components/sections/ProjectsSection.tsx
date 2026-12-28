import ProjectIndex, { type ProjectIndexProps } from "@/components/projects/ProjectIndex";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";
import { fitWidth } from "@/lib/fitWidth";
import { displayFont } from "@/lib/fonts";
import { indexedProjects, nameOf } from "@/lib/projectIndex";
import { cn } from "@/lib/utils";

const measures: ProjectIndexProps["measures"] = Object.fromEntries(
  indexedProjects.map((project) => [project.id, fitWidth(nameOf(project))])
);

export default function ProjectsSection() {
  return (
    <div className="section-enter">
      {/* A little wider than other sections so the stage has room beside the names. */}
      <Section ariaLabelledby="projects-title" className={cn(displayFont.variable, "max-w-7xl")}>
        <SectionHeader
          title="Projects"
          subtitle={
            <>
              <span className="inline-block">Filled names run on this site.</span>{" "}
              <span className="inline-block">Outlined names don’t.</span>
            </>
          }
          titleId="projects-title"
        />
        <ProjectIndex measures={measures} />
      </Section>
    </div>
  );
}
