import ProjectIndex, { type ProjectIndexProps } from "@/components/projects/ProjectIndex";
import SectionHeader from "@/components/ui/SectionHeader";
import { fitWidth } from "@/lib/fitWidth";
import { displayFont } from "@/lib/fonts";
import { indexedProjects, nameOf } from "@/lib/projectIndex";
import { cn } from "@/lib/utils";

const measures: ProjectIndexProps["measures"] = Object.fromEntries(
  indexedProjects.map((project) => [project.id, fitWidth(nameOf(project))]),
);

export default function ProjectsSection() {
  return (
    <div className={cn(displayFont.variable, "section-enter")}>
      <ProjectIndex measures={measures}>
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
      </ProjectIndex>
    </div>
  );
}
