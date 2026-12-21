// ─── NIGHT GLOBE ──────────────────────────────────────────────────────────────
// A small WebGL2 renderer for the homepage globe: the Earth at night (NASA
// "Black Marble", public domain) wrapped on a sphere, with a soft gold rim.
// Each pixel works out which point of the sphere it shows, so there is no 3D
// library and no mesh — just one full-screen triangle and one texture.
//
// Its rotation (phi, theta), size and position follow the same rules as
// project() in GlobeVideos.tsx, so the HTML hotspots line up with the map:
//   radius  = 0.8 × min(width, height) / 2 × scale      (CSS px)
//   centre  = (width / 2 + sx, height / 2 + sy)          (CSS px)
// ─────────────────────────────────────────────────────────────────────────────

export type NightGlobeState = {
  width: number;
  height: number;
  phi: number;
  theta: number;
  scale: number;
  sx: number;
  sy: number;
};

export type NightGlobe = {
  render: (s: NightGlobeState) => void;
  destroy: () => void;
};

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uMap;
uniform vec2 uSize;      // canvas size, device px
uniform vec2 uCentre;    // globe centre, device px (y down)
uniform float uR;        // globe radius, device px
uniform vec2 uAngles;    // phi, theta
uniform float uReady;    // 0 until the map has loaded
out vec4 o;
const float PI = 3.14159265;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 n = (p - uCentre) / uR;
  n.y = -n.y;
  float r = length(n);
  float px = 1.0 / uR;

  // Rim glow just outside the edge.
  float halo = smoothstep(1.14, 1.0, r) * step(1.0 - px, r);
  vec3 haloCol = vec3(0.95, 0.72, 0.28) * 0.55 * halo * halo;

  if (r > 1.0 + px) { o = vec4(haloCol, halo * halo * 0.55); return; }

  float z = sqrt(max(0.0, 1.0 - r * r));
  // Undo the globe's rotation (inverse of project() in GlobeVideos.tsx).
  float cp = cos(uAngles.x), sp = sin(uAngles.x);
  float ct = cos(uAngles.y), st = sin(uAngles.y);
  float y = n.y * ct + z * st;
  float zt = -n.y * st + z * ct;
  float x = n.x * cp - zt * sp;
  float zw = n.x * sp + zt * cp;
  float lat = asin(clamp(y, -1.0, 1.0));
  float lng = atan(-zw, x);
  vec2 uv = vec2(lng / (2.0 * PI) + 0.5, 0.5 - lat / PI);

  // Texture filtering without a seam where longitude wraps at 180°.
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  if (abs(dx.x) > 0.5) dx.x -= sign(dx.x);
  if (abs(dy.x) > 0.5) dy.x -= sign(dy.x);
  vec3 map = textureGrad(uMap, uv, dx, dy).rgb;

  // Dim the blue land and sea, and pick out the city lights (the warm,
  // orange pixels) in gold; darken towards the edge for depth.
  float lights = smoothstep(0.0, 0.22, map.r - map.b * 0.9);
  vec3 col = map * 0.72 + vec3(1.0, 0.74, 0.32) * lights * 0.95;
  col *= mix(0.55, 1.0, pow(z, 0.6));
  col = mix(vec3(0.02, 0.03, 0.06), col, uReady);
  // Gold rim on the edge of the sphere itself.
  col += vec3(0.95, 0.72, 0.28) * pow(1.0 - z, 3.0) * 0.45;

  float edge = smoothstep(1.0 + px, 1.0 - px, r);
  o = vec4(mix(haloCol, col, edge), max(edge, halo * halo * 0.55));
}`;

function shader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
  return s;
}

/** Returns null when WebGL2 is unavailable (the caller can fall back). */
export function createNightGlobe(canvas: HTMLCanvasElement, mapUrl: string, dpr: number): NightGlobe | null {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return null;

  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // One triangle that covers the whole canvas.
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uSize = u("uSize"), uCentre = u("uCentre"), uR = u("uR"), uAngles = u("uAngles"), uReady = u("uReady");

  // Placeholder pixel until the map arrives, then the real thing with mipmaps.
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([5, 8, 16, 255]));
  let ready = 0;
  let alive = true;
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    if (!alive) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    ready = 1;
  };
  img.src = mapUrl;

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  return {
    render(s) {
      const W = Math.round(s.width * dpr), H = Math.round(s.height * dpr);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uSize, W, H);
      gl.uniform2f(uCentre, (s.width / 2 + s.sx) * dpr, (s.height / 2 + s.sy) * dpr);
      gl.uniform1f(uR, 0.8 * (Math.min(s.width, s.height) / 2) * s.scale * dpr);
      gl.uniform2f(uAngles, s.phi, s.theta);
      gl.uniform1f(uReady, ready);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      alive = false;
      img.onload = null;
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
