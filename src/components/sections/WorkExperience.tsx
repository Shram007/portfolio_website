import { Fragment } from "react";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";
import type { WorkExperienceItem } from "@/lib/types";

const formatMonth = (yearMonth: string) => {
  const [year, month] = yearMonth.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", { year: "numeric", month: "short" });
};

/** Renders `**marked**` parts in bold, so each line can be read by its bold part alone. */
function Marked({ text }: { text: string }) {
  return text.split("**").map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

/** Every role on the page at once: who, when and where on the left, what was done on the right. */
export default function WorkExperience({ experiences }: { experiences: WorkExperienceItem[] }) {
  return (
    <div className="section-enter">
      <Section ariaLabelledby="experience-title">
        <SectionHeader title="Work Experience" subtitle="Most recent first" titleId="experience-title" />

        <ol className="mx-auto max-w-5xl divide-y divide-border border-y border-border">
          {experiences.map((role) => (
            <li key={role.id} className="grid gap-x-10 gap-y-3 py-7 md:grid-cols-[17rem_minmax(0,1fr)]" data-role>
              <div>
                <h3 className="text-lg font-bold leading-snug">
                  {role.companyUrl ? (
                    <a
                      href={role.companyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-border decoration-2 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {role.company}
                      <span className="sr-only"> (opens in new tab)</span>
                    </a>
                  ) : (
                    role.company
                  )}
                </h3>
                <p className="mt-0.5 font-medium text-primary">{role.position}</p>
                <p className="mt-1.5 text-sm tabular-nums text-foreground">
                  <time dateTime={role.startDate}>{formatMonth(role.startDate)}</time>
                  {" – "}
                  {role.current || !role.endDate ? (
                    "Present"
                  ) : (
                    <time dateTime={role.endDate}>{formatMonth(role.endDate)}</time>
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{role.location}</p>
              </div>

              <div>
                <p className="leading-snug text-foreground">{role.description}</p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.9375rem] leading-normal text-muted-foreground marker:text-primary">
                  {role.achievements.map((achievement) => (
                    <li key={achievement}>
                      <Marked text={achievement} />
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
}
