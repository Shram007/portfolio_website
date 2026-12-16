/** The layers of an AI product, top (what users touch) to bottom (where data lives), for the exploded stack under the hero. */
export interface StackLayer {
  name: string;
  /** Tools for this layer, each one used in a listed project or role. */
  tools: string[];
  /** Projects or roles (by their title or company on this site) where those tools are used. */
  seenIn: string[];
  /** Accent colour for the plate. */
  color: string;
}

export const stackLayers: StackLayer[] = [
  {
    name: "Interface",
    tools: ["React", "Next.js", "TypeScript"],
    seenIn: ["Restaurant Voice Hub", "this site"],
    color: "#a78bfa",
  },
  {
    name: "Voice",
    tools: ["faster-whisper", "Piper", "ElevenLabs"],
    seenIn: ["Voice Tutor", "Restaurant Voice Hub"],
    color: "#34d399",
  },
  {
    name: "Agents",
    tools: ["ReAct loops", "tool routing", "LLM-as-judge evals"],
    seenIn: ["Travel Agent Atlas", "ClinicFlow"],
    color: "#fbbf24",
  },
  {
    name: "Retrieval",
    tools: ["RAG", "LangChain", "FAISS", "Redis cache"],
    seenIn: ["NC State research", "Orris Care"],
    color: "#60a5fa",
  },
  {
    name: "Services & data",
    tools: ["FastAPI", "Node.js", "Supabase Postgres", "SQLite"],
    seenIn: ["Restaurant Voice Hub", "Job Search Pipeline"],
    color: "#f472b6",
  },
];
