"use client";

import { useMemo, useSyncExternalStore } from "react";
import { COVER_H, COVER_W, coverShapes } from "@/lib/projectCovers";
import type { ProjectCategory } from "@/lib/types";

const noopSubscribe = () => () => {};

interface ProjectCoverProps {
  id: number;
  category: ProjectCategory;
  accent: string;
  className?: string;
}

/**
 * Generated series cover. The pattern comes from the project's category, the colour from its accent.
 * Shapes are drawn only on the client so the server HTML stays small; the tinted background shows until then.
 */
export function ProjectCover({ id, category, accent, className }: ProjectCoverProps) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const shapes = useMemo(() => (mounted ? coverShapes(category, id) : []), [mounted, category, id]);
  const gid = `cover-${id}`;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${COVER_W} ${COVER_H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${gid}-tint`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0a10" />
          <stop offset="1" stopColor={accent} stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={`${gid}-vignette`} cx="0.5" cy="0.5" r="0.65">
          <stop offset="0.2" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <rect width={COVER_W} height={COVER_H} fill="#0b0a10" />
      <rect width={COVER_W} height={COVER_H} fill={`url(#${gid}-tint)`} />
      <g stroke={accent} fill="none" strokeWidth="1.2" strokeLinejoin="round">
        {shapes.map((s, i) => {
          if (s.kind === "path") return <path key={i} d={s.d} strokeOpacity={s.opacity} />;
          if (s.kind === "circle")
            return s.fill ? (
              <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={accent} fillOpacity={s.opacity} stroke="none" />
            ) : (
              <circle key={i} cx={s.cx} cy={s.cy} r={s.r} strokeOpacity={s.opacity} />
            );
          return s.fill ? (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} fill={accent} fillOpacity={s.opacity} stroke="none" />
          ) : (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} strokeOpacity={s.opacity} />
          );
        })}
      </g>
      <rect width={COVER_W} height={COVER_H} fill={`url(#${gid}-vignette)`} />
    </svg>
  );
}
