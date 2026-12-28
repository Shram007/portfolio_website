import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Drops from "@/components/goop/Drops";
import Pour from "@/components/goop/Pour";
import Words from "@/components/goop/Words";
import WorkExperience from "@/components/sections/WorkExperience";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";
import styles from "@/components/goop/goop.module.css";
import { experiences } from "@/lib/data/experience";
import { displayFont } from "@/lib/fonts";

/** Preview only: three takes on the Projects section, on the real site, to pick from. */
const ideas = [
  { name: "Pour", view: Pour },
  { name: "Drops", view: Drops },
  { name: "Melting names", view: Words },
];

export const metadata: Metadata = { title: "Projects ideas", robots: { index: false } };
export const dynamicParams = false;
export const generateStaticParams = () => ideas.map((_, i) => ({ idea: `${i + 1}` }));

export default async function Idea({ params }: { params: Promise<{ idea: string }> }) {
  const at = Number((await params).idea) - 1;
  const idea = ideas[at];
  if (!idea) notFound();
  const View = idea.view;
  return (
    <main id="main" className={`${displayFont.variable} relative pt-16`}>
      <section id="projects" className="overflow-x-clip">
        <Section ariaLabelledby="projects-title" className="max-w-7xl">
          <SectionHeader title="Projects" titleId="projects-title" />
          <View />
        </Section>
      </section>
      <section id="experience" className="scroll-mt-16">
        <WorkExperience experiences={experiences} />
      </section>
      <nav aria-label="Ideas" className={styles.switch}>
        {ideas.map(({ name }, i) => (
          <Link key={name} href={`/ideas/${i + 1}`} aria-current={i === at ? "page" : undefined}>
            {i + 1}. {name}
          </Link>
        ))}
      </nav>
    </main>
  );
}
