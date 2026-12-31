import OtherProjects from "@/components/projects/OtherProjects";
import RunningProjects from "@/components/projects/RunningProjects";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";

export default function ProjectsSection() {
  return (
    <div className="section-enter">
      {/* Wider than other sections, so an app is large enough to use. */}
      <Section ariaLabelledby="projects-title" className="max-w-[84rem]">
        <SectionHeader
          title="Projects"
          subtitle="Four of these are ready to use, with made-up data. Press one and try it."
          titleId="projects-title"
        />
        <RunningProjects />
        <h3 className="mx-auto mb-5 mt-28 max-w-5xl text-2xl font-semibold tracking-tight md:mt-36">More projects</h3>
        <div className="mx-auto max-w-5xl">
          <OtherProjects />
        </div>
      </Section>
    </div>
  );
}
