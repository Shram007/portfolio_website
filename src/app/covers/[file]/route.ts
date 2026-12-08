import { projects } from "@/lib/data/projects";
import { coverSvg } from "@/lib/projectCovers";

// Every cover is rendered once at build time and served as a static SVG file.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ file: `${p.id}.svg` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const project = projects.find((p) => `${p.id}.svg` === file);
  if (!project) return new Response("Not found", { status: 404 });
  return new Response(coverSvg(project.category, project.id, project.accent), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
