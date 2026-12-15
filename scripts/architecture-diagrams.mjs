// Draws the architecture diagrams that replace the stock pictures on the older projects.
// Run with: node scripts/architecture-diagrams.mjs
// Writes one SVG per project to public/projects/<slug>-architecture.svg (960x600, same as the screenshots).
// Each diagram shows only what the project's repo or its portfolio summary says; edit the specs below to change one.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const W = 960;
const H = 600;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "projects");

const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
const INK = "#ffffff";
const MUTED = "#a29eb4";
const VOID = "#0b0a10";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Rough text width, used only to warn when a label may spill out of its box. */
const textWidth = (s, size, mono) => s.length * size * (mono ? 0.61 : 0.55);

const warnings = [];

function text(x, y, s, { size = 13, color = INK, weight = 400, mono = false, anchor = "start", opacity = 1, maxWidth } = {}) {
  if (maxWidth && textWidth(s, size, mono) > maxWidth) warnings.push(`"${s}" may be wider than ${maxWidth}px`);
  return `<text x="${x}" y="${y}" font-family="${mono ? MONO : SANS}" font-size="${size}" font-weight="${weight}" fill="${color}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}${anchor !== "start" ? ` text-anchor="${anchor}"` : ""}>${esc(s)}</text>`;
}

/** A solid box: a mono tag line, a bold title, and muted detail lines. */
function box(a, { x, y, w, h, tag, title, lines = [], strong = false }) {
  const pad = 14;
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${a}" fill-opacity="${strong ? 0.14 : 0.06}" stroke="${a}" stroke-opacity="${strong ? 0.9 : 0.55}" stroke-width="1.2"/>`;
  let ty = y + pad + 10;
  if (tag) {
    out += text(x + pad, ty, tag, { size: 10.5, color: a, mono: true, maxWidth: w - 2 * pad });
    ty += 20;
  }
  out += text(x + pad, ty, title, { size: 15, weight: 600, maxWidth: w - 2 * pad });
  ty += 20;
  for (const line of lines) {
    out += text(x + pad, ty, line, { size: 12, color: MUTED, maxWidth: w - 2 * pad });
    ty += 17;
  }
  if (ty - 17 + 8 > y + h) warnings.push(`box "${title}" is too short for its lines`);
  return out;
}

/** A dashed area that groups boxes, with its label on the top edge. */
function group(a, { x, y, w, h, label }) {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="none" stroke="${a}" stroke-opacity="0.35" stroke-dasharray="5 5"/>` +
    text(x + 4, y - 8, label, { size: 10.5, color: a, mono: true })
  );
}

/** A small rounded label, used for steps and table names. */
function pill(a, x, y, s, { w } = {}) {
  const pw = w ?? textWidth(s, 11, true) + 18;
  return (
    `<rect x="${x}" y="${y}" width="${pw}" height="22" rx="11" fill="${a}" fill-opacity="0.12" stroke="${a}" stroke-opacity="0.45"/>` +
    text(x + pw / 2, y + 15, s, { size: 11, mono: true, anchor: "middle", color: INK })
  );
}

/** An arrow through the given points, with an optional label placed at (lx, ly). */
function arrow(a, points, label) {
  const d = points.map(([px, py], i) => `${i ? "L" : "M"}${px} ${py}`).join("");
  let out = `<path d="${d}" fill="none" stroke="${a}" stroke-width="1.6" stroke-opacity="0.85" marker-end="url(#head)"/>`;
  if (label) {
    const [lx, ly, ...rest] = label;
    const lines = rest.flat();
    lines.forEach((s, i) => {
      out += text(lx, ly + i * 15, s, { size: 11, mono: true, color: MUTED, anchor: "middle" });
    });
  }
  return out;
}

/** Big result figure, for the research projects. */
function stat(a, x, y, w, value, label) {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="74" rx="10" fill="${a}" fill-opacity="0.1" stroke="${a}" stroke-opacity="0.5"/>` +
    text(x + 14, y + 38, value, { size: 28, weight: 700, color: a }) +
    text(x + 14, y + 60, label, { size: 12, color: MUTED, maxWidth: w - 28 })
  );
}

function svg(a, { name, source, body }) {
  const dots = `<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="${a}" fill-opacity="0.12"/></pattern>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Architecture diagram of ${esc(name)}">` +
    `<defs>${dots}<marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${a}"/></marker>` +
    `<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${VOID}"/><stop offset="1" stop-color="${a}" stop-opacity="0.12"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="${VOID}"/><rect width="${W}" height="${H}" fill="url(#glow)"/><rect width="${W}" height="${H}" fill="url(#dots)"/>` +
    text(40, 44, "ARCHITECTURE", { size: 11, color: a, mono: true, weight: 600 }) +
    text(40, 70, name, { size: 22, weight: 700 }) +
    body +
    text(40, H - 22, source, { size: 11, color: MUTED, mono: true, opacity: 0.85 }) +
    `</svg>`
  );
}

// ---------------------------------------------------------------------------
// Resume Generator: Shram007/AWT_project (Resume-Builder-master)

function resumeGenerator() {
  const a = "#2dd4bf";
  let b = "";
  b += group(a, { x: 40, y: 104, w: 340, h: 430, label: "BROWSER · client/ (create-react-app)" });
  b += box(a, {
    x: 60, y: 128, w: 300, h: 212, tag: "Resume.js", title: "React step form",
    lines: ["One state object holds every field;", "Next / Back move between steps.", "Material UI + React-Bootstrap"],
  });
  ["1 Profile", "2 Education", "3 Projects", "4 Experience", "5 Extras"].forEach((s, i) => {
    b += pill(a, 74 + (i % 3) * 92, 262 + Math.floor(i / 3) * 32, s, { w: 86 });
  });
  b += box(a, {
    x: 60, y: 404, w: 300, h: 106, tag: "file-saver", title: "saveAs(blob)",
    lines: ["Downloads “<first name>'s Resume.pdf”"],
  });

  b += group(a, { x: 580, y: 104, w: 340, h: 430, label: "EXPRESS SERVER · server.js :5000" });
  b += box(a, { x: 600, y: 128, w: 300, h: 78, tag: "POST /create-pdf", title: "Read the form JSON", lines: ["body-parser · cors"] });
  b += box(a, { x: 600, y: 226, w: 300, h: 78, tag: "documents/index.js", title: "Fill the HTML template", lines: ["Every form value goes into one page"] });
  b += box(a, { x: 600, y: 324, w: 300, h: 78, tag: "html-pdf", title: "Render the PDF", lines: ["29.7 × 42 cm page → Resume.pdf on disk"], strong: true });
  b += box(a, { x: 600, y: 422, w: 300, h: 88, tag: "GET /fetch-pdf", title: "Send the file back", lines: ["res.download(Resume.pdf)"] });
  b += arrow(a, [[750, 206], [750, 220]]);
  b += arrow(a, [[750, 304], [750, 318]]);
  b += arrow(a, [[750, 402], [750, 416]]);

  b += arrow(a, [[360, 168], [594, 168]], [478, 150, "① axios POST", "form values"]);
  b += arrow(a, [[360, 300], [470, 300], [470, 448], [594, 448]], [532, 436, "② GET"]);
  b += arrow(a, [[600, 488], [366, 488]], [478, 506, "PDF blob"]);
  b += text(478, 196, "CRA proxy → :5000", { size: 10.5, color: MUTED, mono: true, anchor: "middle", opacity: 0.8 });

  return svg(a, {
    name: "Resume Generator",
    source: "Drawn from github.com/Shram007/AWT_project (Resume-Builder-master)",
    body: b,
  });
}

// ---------------------------------------------------------------------------
// E-Learning Course Management System: Shram007/Course-Management-System

function eLearning() {
  const a = "#e879f9";
  let b = "";
  b += box(a, { x: 40, y: 124, w: 170, h: 128, tag: "main.py", title: "Terminal app", lines: ["Text menus and", "input() prompts"] });
  b += box(a, { x: 250, y: 124, w: 170, h: 128, tag: "role.py", title: "Pick a role", lines: ["Admin, Faculty, TA", "or Student login"] });
  b += arrow(a, [[210, 188], [244, 188]]);
  b += arrow(a, [[420, 188], [454, 188]]);

  b += group(a, { x: 460, y: 104, w: 460, h: 168, label: "application_flow/ · one menu per role" });
  const roles = [
    ["Admin", "Accounts, textbooks, courses"],
    ["Faculty", "Chapters, enrolments, TAs"],
    ["TA", "Content, activities, questions"],
    ["Student", "Enrol and read sections"],
  ];
  roles.forEach(([t, l], i) => {
    const x = 476 + (i % 2) * 222;
    const y = 120 + Math.floor(i / 2) * 72;
    b += `<rect x="${x}" y="${y}" width="206" height="62" rx="9" fill="${a}" fill-opacity="0.06" stroke="${a}" stroke-opacity="0.5"/>`;
    b += text(x + 12, y + 24, t, { size: 14, weight: 600 });
    b += text(x + 12, y + 44, l, { size: 11.5, color: MUTED, maxWidth: 186 });
  });

  b += arrow(a, [[690, 272], [690, 300], [250, 300], [250, 338]], [470, 292, "CRUD calls + report queries"]);

  b += group(a, { x: 40, y: 344, w: 420, h: 196, label: "database/ · data access" });
  b += `<rect x="56" y="362" width="388" height="100" rx="9" fill="${a}" fill-opacity="0.06" stroke="${a}" stroke-opacity="0.5"/>`;
  b += text(70, 386, "CRUD classes, one per table", { size: 14, weight: 600 });
  ["user", "course", "enrollment", "textbook", "chapter", "section", "contentblock", "courseta", "notification"].forEach((s, i) => {
    b += text(70 + (i % 3) * 124, 410 + Math.floor(i / 3) * 17, s + ".py", { size: 11, mono: true, color: MUTED });
  });
  b += `<rect x="56" y="472" width="388" height="54" rx="9" fill="${a}" fill-opacity="0.06" stroke="${a}" stroke-opacity="0.5"/>`;
  b += text(70, 494, "DBQueries", { size: 14, weight: 600 });
  b += text(70, 513, "7 report queries: waiting list, staff roles…", { size: 11.5, color: MUTED });

  b += box(a, {
    x: 492, y: 380, w: 170, h: 124, tag: "utils/db_connector.py", title: "Connection",
    lines: ["One shared MySQL", "connection, set", "in db_config.ini"],
  });
  b += arrow(a, [[460, 442], [486, 442]]);
  b += arrow(a, [[662, 442], [688, 442]]);

  b += `<rect x="694" y="344" width="226" height="196" rx="10" fill="${a}" fill-opacity="0.14" stroke="${a}" stroke-opacity="0.9" stroke-width="1.2"/>`;
  b += text(708, 368, "create_tables.sql", { size: 10.5, color: a, mono: true });
  b += text(708, 390, "MySQL · 12 tables", { size: 15, weight: 600 });
  const tables = ["User", "Course", "Textbook", "Enrollment", "Chapter", "CourseTA", "Section", "StudentActivity", "ContentBlock", "Notification", "Activity", "Question"];
  tables.forEach((s, i) => {
    b += text(708 + (i % 2) * 96, 416 + Math.floor(i / 2) * 19, s, { size: 11, mono: true, color: MUTED });
  });

  return svg(a, {
    name: "E-Learning Course Management System",
    source: "Drawn from github.com/Shram007/Course-Management-System",
    body: b,
  });
}

// ---------------------------------------------------------------------------
// Redesigning Residual Connections: no public repo; drawn from the project summary.

function residual() {
  const a = "#818cf8";
  let b = "";
  b += box(a, { x: 40, y: 120, w: 180, h: 120, tag: "DATA", title: "CIFAR-10", lines: ["Image classification", "benchmark"] });
  b += arrow(a, [[220, 180], [254, 180]]);

  b += group(a, { x: 260, y: 104, w: 300, h: 260, label: "MODEL VARIANTS" });
  ["ResNet", "VGG-16", "AlexNet"].forEach((s, i) => {
    b += pill(a, 280 + i * 90, 126, s, { w: 82 });
  });
  // A residual block: x -> layers -> (+) <- skip
  b += `<g stroke="${a}" fill="none" stroke-width="1.4">` +
    `<path d="M410 172V196" marker-end="url(#head)"/>` +
    `<rect x="350" y="200" width="120" height="30" rx="6" fill="${a}" fill-opacity="0.1"/>` +
    `<path d="M410 230V244" marker-end="url(#head)"/>` +
    `<rect x="350" y="248" width="120" height="30" rx="6" fill="${a}" fill-opacity="0.1"/>` +
    `<path d="M410 278V292" marker-end="url(#head)"/>` +
    `<circle cx="410" cy="306" r="11"/><path d="M404 306h12M410 300v12"/>` +
    `<path d="M410 184H500V306H425" stroke-dasharray="4 4" marker-end="url(#head)"/>` +
    `</g>`;
  b += text(410, 168, "x", { size: 12, mono: true, color: MUTED, anchor: "middle" });
  b += text(410, 220, "layers", { size: 11, mono: true, anchor: "middle" });
  b += text(410, 268, "layers", { size: 11, mono: true, anchor: "middle" });
  b += text(508, 250, "skip", { size: 11, mono: true, color: a });
  b += text(410, 346, "Residual connections redesigned and compared", { size: 12, color: MUTED, anchor: "middle" });

  b += arrow(a, [[560, 180], [594, 180]]);
  b += box(a, {
    x: 600, y: 120, w: 320, h: 120, tag: "PyTorch", title: "Train and benchmark", strong: true,
    lines: ["Same data for every variant", "Measures gradient stability and time"],
  });
  b += arrow(a, [[760, 240], [760, 274]]);
  b += box(a, { x: 600, y: 280, w: 320, h: 82, tag: "Matplotlib", title: "Compare runs", lines: ["Plots of the measurements"] });

  b += text(40, 420, "RESULTS", { size: 11, color: a, mono: true, weight: 600 });
  b += stat(a, 40, 434, 250, "+15%", "Gradient stability");
  b += stat(a, 310, 434, 250, "−20%", "Training time");

  return svg(a, {
    name: "Redesigning Residual Connections",
    source: "Drawn from the project summary; the code is not in a public repo",
    body: b,
  });
}

// ---------------------------------------------------------------------------
// Traffic Sign Detection: no public repo; drawn from the project summary.

function trafficSigns() {
  const a = "#ef4444";
  let b = "";
  b += group(a, { x: 40, y: 104, w: 880, h: 176, label: "TRAINING" });
  b += box(a, { x: 60, y: 128, w: 230, h: 126, tag: "DATA", title: "Labelled signs", lines: ["5,000+ traffic sign images"] });
  b += arrow(a, [[290, 191], [344, 191]]);
  b += box(a, { x: 350, y: 128, w: 260, h: 126, tag: "TensorFlow", title: "CNN classifier", lines: ["Convolutional network trained", "to name the sign in an image"], strong: true });
  b += arrow(a, [[610, 191], [664, 191]]);
  b += stat(a, 670, 154, 230, "95%", "Accuracy");

  b += arrow(a, [[480, 254], [480, 330]], [540, 298, "trained model"]);

  b += group(a, { x: 40, y: 336, w: 880, h: 196, label: "REAL-TIME USE · runs on CPU" });
  b += box(a, { x: 60, y: 362, w: 230, h: 140, tag: "INPUT", title: "Sign image", lines: ["Chosen in the desktop app"] });
  b += arrow(a, [[290, 432], [344, 432]]);
  b += box(a, { x: 350, y: 362, w: 260, h: 140, tag: "MODEL", title: "Classify", lines: ["Prediction on the CPU,", "no GPU needed"] });
  b += arrow(a, [[610, 432], [664, 432]]);
  b += box(a, { x: 670, y: 362, w: 230, h: 140, tag: "Tkinter / PyQt", title: "Desktop GUI", lines: ["Shows the predicted", "sign class"] });

  return svg(a, {
    name: "Traffic Sign Detection",
    source: "Drawn from the project summary; the code is not in a public repo",
    body: b,
  });
}

// ---------------------------------------------------------------------------
// Movie Recommendation System: no public repo; drawn from the project summary.

function movieRecs() {
  const a = "#c4b5fd";
  let b = "";
  b += box(a, { x: 40, y: 120, w: 200, h: 172, tag: "DATA", title: "Ratings over time", lines: ["Users × movies,", "mostly empty matrix"] });
  // sparse rating matrix
  const R = (i) => ((i * 37 + 11) % 10) / 10;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const v = R(r * 8 + c);
      b += `<rect x="${56 + c * 20}" y="${218 + r * 14}" width="16" height="10" rx="2" fill="${a}" fill-opacity="${v > 0.6 ? 0.7 : 0.08}"/>`;
    }
  }
  b += arrow(a, [[240, 195], [274, 195]]);

  b += group(a, { x: 280, y: 104, w: 400, h: 250, label: "MATRIX FACTORIZATION · NumPy, SciPy" });
  const T = `<tspan dy="-7" font-size="11">T</tspan><tspan dy="7">`;
  b += `<text x="300" y="146" font-family="${MONO}" font-size="17" font-weight="600" fill="${INK}" xml:space="preserve">R ≈ U · V${T} + time-aware term</tspan></text>`;
  // U and V^T blocks
  b += `<rect x="300" y="168" width="40" height="110" rx="4" fill="${a}" fill-opacity="0.18" stroke="${a}" stroke-opacity="0.6"/>`;
  b += text(320, 296, "U", { size: 12, mono: true, anchor: "middle" });
  b += text(320, 312, "users", { size: 11, color: MUTED, anchor: "middle" });
  b += text(356, 228, "×", { size: 18, color: MUTED, anchor: "middle" });
  b += `<rect x="372" y="200" width="150" height="40" rx="4" fill="${a}" fill-opacity="0.18" stroke="${a}" stroke-opacity="0.6"/>`;
  b += `<text x="447" y="258" font-family="${MONO}" font-size="12" fill="${INK}" text-anchor="middle">V<tspan dy="-5" font-size="9">T</tspan></text>`;
  b += text(447, 274, "movies", { size: 11, color: MUTED, anchor: "middle" });
  b += `<rect x="544" y="196" width="120" height="48" rx="8" fill="${a}" fill-opacity="0.1" stroke="${a}" stroke-opacity="0.6" stroke-dasharray="4 3"/>`;
  b += text(604, 216, "temporal", { size: 12, anchor: "middle" });
  b += text(604, 232, "awareness", { size: 12, anchor: "middle" });
  b += text(300, 340, "Learns user and movie factors from the known ratings", { size: 12, color: MUTED });

  b += arrow(a, [[680, 229], [714, 229]]);
  b += box(a, { x: 720, y: 120, w: 200, h: 120, tag: "OUTPUT", title: "Recommendations", lines: ["Fills the empty cells,", "ranks unseen movies"], strong: true });

  b += text(40, 420, "RESULT", { size: 11, color: a, mono: true, weight: 600 });
  b += stat(a, 40, 434, 280, "+18%", "Recommendation precision");

  return svg(a, {
    name: "Movie Recommendation System",
    source: "Drawn from the project summary; the code is not in a public repo",
    body: b,
  });
}

const diagrams = {
  "resume-generator": resumeGenerator,
  "e-learning-cms": eLearning,
  "residual-connections": residual,
  "traffic-sign-detection": trafficSigns,
  "movie-recommendations": movieRecs,
};

for (const [slug, draw] of Object.entries(diagrams)) {
  const file = join(OUT, `${slug}-architecture.svg`);
  writeFileSync(file, draw() + "\n");
  console.log("wrote", file);
}
for (const w of warnings) console.warn("warning:", w);
