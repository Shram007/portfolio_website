import ProjectShelf from "@/components/projects/ProjectShelf";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";

export default function ProjectsSection() {
  return (
    <div className="section-enter">
      {/* A little wider than other sections so the open screen has room beside the spines. */}
      <Section ariaLabelledby="projects-title" className="max-w-7xl">
        <SectionHeader title="Projects" subtitle="A showcase of my work" titleId="projects-title" />
        <ProjectShelf />
      </Section>
    </div>
  );
}
