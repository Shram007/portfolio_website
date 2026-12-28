/** A tiny WebGL2 wrapper: one full-canvas shader, uniforms set by name. */
export type Uniforms = Record<string, number | number[] | Float32Array>;

export interface Painter {
  /** Matches the canvas to its CSS size; returns that size in px. */
  resize(): [number, number];
  clear(): void;
  paint(uniforms: Uniforms): void;
  /** A one-channel float texture. */
  texture(data: Float32Array, width: number, height: number): void;
  /** Report how long frames take, so slow machines get fewer pixels instead of a stutter. */
  pace(ms: number): void;
  dispose(): void;
}

const VERTEX = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export function linear(hex: string): number[] {
  return [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
}

export function createPainter(canvas: HTMLCanvasElement, fragment: string): Painter | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("goop shader:", ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "a"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const slots = new Map<string, { type: number; at: WebGLUniformLocation }>();
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name, type } = gl.getActiveUniform(program, i)!;
    slots.set(name.replace("[0]", ""), { type, at: gl.getUniformLocation(program, name)! });
  }

  let quality = 1;
  let slow = 0;
  let scale = 1;
  let size: [number, number] = [1, 1];

  return {
    resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      scale = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
      const [pw, ph] = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
      size = [w, h];
      return size;
    },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    paint(uniforms) {
      for (const [name, value] of Object.entries({ uRes: size, uScale: scale, ...uniforms })) {
        const slot = slots.get(name);
        if (!slot) continue;
        const v = typeof value === "number" ? [value] : value;
        if (slot.type === gl.FLOAT_VEC4) gl.uniform4fv(slot.at, v);
        else if (slot.type === gl.FLOAT_VEC3) gl.uniform3fv(slot.at, v);
        else if (slot.type === gl.FLOAT_VEC2) gl.uniform2fv(slot.at, v);
        else if (slot.type === gl.SAMPLER_2D) gl.uniform1i(slot.at, v[0]);
        else gl.uniform1fv(slot.at, v);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    texture(data, width, height) {
      gl.deleteTexture(gl.getParameter(gl.TEXTURE_BINDING_2D));
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, width, height, 0, gl.RED, gl.FLOAT, data);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
    },
    pace(ms) {
      slow = ms > 24 && ms < 200 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 8 && quality > 0.45) {
        quality *= 0.75;
        slow = 0;
      }
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** True while a project covers the whole screen, so nothing behind it needs drawing. */
export const covered = () => document.documentElement.hasAttribute("data-goop-open");

/** Calls `frame` every animation frame with seconds since the last one. Returns a stop function. */
export function loop(frame: (dt: number, now: number) => void) {
  let last = performance.now();
  let id = requestAnimationFrame(function tick(now) {
    id = requestAnimationFrame(tick);
    const dt = Math.max(0, now - last);
    last = now;
    frame(Math.min(dt, 50) / 1000, now / 1000);
  });
  return () => cancelAnimationFrame(id);
}

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
