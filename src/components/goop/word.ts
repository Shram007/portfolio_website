/** Turns a name into a distance map the goop shader can round off, and finds where goop would run from it. */
export interface Word {
  data: Float32Array;
  width: number;
  height: number;
  /** Strands: x, y, length, radius, four numbers each, padded to 24 strands. */
  runs: Float32Array;
  /** Half the thickness of a letter's stroke. */
  round: number;
}

const FAR = 1e20;

// Felzenszwalb & Huttenlocher's distance transform, one line at a time
function pass(grid: Float64Array, offset: number, stride: number, n: number, f: Float64Array, v: Int32Array, z: Float64Array) {
  for (let q = 0; q < n; q++) f[q] = grid[offset + q * stride];
  let k = 0;
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    grid[offset + q * stride] = f[v[k]] + (q - v[k]) ** 2;
  }
}

function distances(inside: Uint8Array, want: number, w: number, h: number) {
  const grid = new Float64Array(w * h);
  for (let i = 0; i < grid.length; i++) grid[i] = inside[i] === want ? FAR : 0;
  const n = Math.max(w, h);
  const [f, v, z] = [new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  for (let x = 0; x < w; x++) pass(grid, x, w, h, f, v, z);
  for (let y = 0; y < h; y++) pass(grid, y * w, 1, w, f, v, z);
  return grid;
}

export function makeWord(name: string, width: number, height: number, family: string): Word {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.textAlign = "center";
  pen.textBaseline = "alphabetic";
  const font = (size: number) => `850 ${size}px ${family}`;
  // one line or as many as there are words, whichever sets the name larger
  const words = name.toUpperCase().split(" ");
  const options = words.map((_, i) => {
    const lines: string[] = [];
    const count = i + 1;
    let best: { size: number; lines: string[] } | null = null;
    const split = (rest: string[], left: number, taken: string[]) => {
      if (left === 1) {
        lines.length = 0;
        lines.push(...taken, rest.join(" "));
        pen.font = font(100);
        const widest = Math.max(...lines.map((l) => pen.measureText(l).width));
        const size = Math.min(((width - 60) / widest) * 100, (height - 50) / (count * 0.86));
        if (!best || size > best.size) best = { size, lines: [...lines] };
        return;
      }
      for (let k = 1; k <= rest.length - left + 1; k++) split(rest.slice(k), left - 1, [...taken, rest.slice(0, k).join(" ")]);
    };
    split(words, count, []);
    return best!;
  });
  const { size, lines } = options.reduce((a, b) => (b.size > a.size * 1.12 ? b : a));
  pen.font = font(size);
  const cap = size * 0.7;
  const step = size * 0.86;
  const first = (height - (cap + step * (lines.length - 1))) / 2 + cap;
  lines.forEach((line, i) => pen.fillText(line, width / 2, first + i * step));

  const pixels = pen.getImageData(0, 0, width, height).data;
  const inside = new Uint8Array(width * height);
  for (let i = 0; i < inside.length; i++) inside[i] = pixels[i * 4 + 3] > 127 ? 1 : 0;
  const [into, out] = [distances(inside, 1, width, height), distances(inside, 0, width, height)];
  let data = new Float32Array(inside.length);
  let round = 1;
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.sqrt(into[i]) - Math.sqrt(out[i]);
    if (data[i] > round) round = data[i];
  }
  // soften the steps between pixels, or the light catches on them
  for (let n = 0; n < 3; n++) {
    const next = new Float32Array(data);
    for (let y = 1; y < height - 1; y++)
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        next[i] =
          (4 * data[i] + 2 * (data[i - 1] + data[i + 1] + data[i - width] + data[i + width]) +
            data[i - width - 1] + data[i - width + 1] + data[i + width - 1] + data[i + width + 1]) / 16;
      }
    data = next;
  }

  // goop gathers where a letter's underside is flat, and runs from there
  const runs = new Float32Array(24 * 4);
  let seed = 7;
  for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) % 9973;
  const random = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  let count = 0;
  lines.forEach((_, line) => {
    const base = Math.round(first + line * step);
    const last = line === lines.length - 1;
    for (let x = 0; x < width && count < 24; x++) {
      const row = (base - 3) * width;
      if (!inside[row + x]) continue;
      let end = x;
      while (end < width && inside[row + end]) end++;
      const foot = end - x;
      if (foot > size * 0.06 && random() > (last ? 0.12 : 0.55)) {
        const r = Math.min(foot * 0.2, size * 0.055) * (0.7 + random() * 0.5);
        const length = last ? Math.min(size * (0.12 + 0.75 * random() ** 1.8), height - base + 60) : size * (0.06 + 0.12 * random());
        runs.set([x + foot * (0.28 + 0.44 * random()), base, length, r], count++ * 4);
      }
      x = end;
    }
  });
  return { data, width, height, runs, round: Math.max(8, Math.min(round * 0.72, size * 0.13)) };
}
