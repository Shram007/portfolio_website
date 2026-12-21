import ProjectFlows from "@/components/projects/ProjectFlows";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";

export default function ProjectsSection() {
  return (
    <div className="section-enter">
      <Section ariaLabelledby="projects-title">
        <SectionHeader
          title="Projects"
          subtitle="What each one takes in, and what it gives back"
          titleId="projects-title"
        />
        <ProjectFlows />
      </Section>
    </div>
  );
}
