/* eslint-disable @next/next/no-img-element -- a static SVG gains nothing from next/image optimisation */

interface ProjectCoverProps {
  id: number;
  className?: string;
}

/**
 * Generated series cover, built at compile time by app/covers/[file]/route.ts.
 * Loaded as a lazy image so the covers never cost main-thread work during page load.
 */
export function ProjectCover({ id, className }: ProjectCoverProps) {
  return <img src={`/covers/${id}.svg`} alt="" className={className} loading="lazy" decoding="async" />;
}
