// One glass dabba with real contents. Jar height is 1 unit, centred on the origin,
// so the caller only has to place and scale it. No React here, so the same model
// also renders the still images used when 3D is unavailable.
import * as THREE from "three";
import { SPICE_KINDS, spiceMaterial, type SpiceKind } from "./spice-geometry";

export type BoxDef = {
  slug: string;
  kind: "powder" | "whole";
  /** Natural spice colours: shadowed and lit powder, and the colour of its airborne dust. */
  dark: string;
  light: string;
  dust: string;
  fill: number;
  /** Pixel-level grain: higher scale is finer, amp and bump make it coarser and rougher. */
  grainSize?: [number, number, number];
  grainAmp?: number;
  grainBump?: number;
  /** Bits visible in the blend (dark spices, chilli flakes, dried herb): colours, how many, how big. */
  flecks?: [string, string];
  /** 0.7 is heavily flecked, 0.85 is nearly clean. */
  fleckCut?: number;
  fleckScale?: number;
  /** Height of the heaped top, how uneven it is, and how many loose lumps sit on it. */
  mound?: number;
  bumpy?: number;
  lumps?: number;
  grain?: string;
  grainScale?: number;
  count?: number;
};

// Ten masalas that must read as ten different products, even the brown ones:
// each differs in base colour, in how coarsely it is ground, and in what is visibly mixed through it.
export const BOX_DEFS: BoxDef[] = [
  // Single spices: pure colour, very few flecks.
  { slug: "haldi", kind: "powder", dark: "#ad660a", light: "#f4ab1b", dust: "#f2b632", fill: 0.2, grainSize: [78, 78, 78], grainAmp: 0.12, grainBump: 0.002, flecks: ["#c9820f", "#ffc94a"], fleckCut: 0.84, fleckScale: 90, mound: 0.05, bumpy: 0.02, lumps: 14 },
  { slug: "dhaniya", kind: "powder", dark: "#6a5a27", light: "#b5a05a", dust: "#b9a264", fill: 0.22, grainSize: [34, 62, 34], grainAmp: 0.26, grainBump: 0.007, flecks: ["#d4c28c", "#463d1b"], fleckCut: 0.72, fleckScale: 62, mound: 0.07, bumpy: 0.04, lumps: 70 },
  { slug: "mirch", kind: "powder", dark: "#6b0d07", light: "#d32a10", dust: "#d2381f", fill: 0.16, grainSize: [40, 40, 40], grainAmp: 0.28, grainBump: 0.006, flecks: ["#e6b76c", "#3f0704"], fleckCut: 0.75, fleckScale: 70, mound: 0.075, bumpy: 0.045, lumps: 64 },
  // Blends: each has its own hue and its own visible ingredients.
  { slug: "garam-masala", kind: "powder", dark: "#2c160a", light: "#6d3e1e", dust: "#7a4a28", fill: 0.13, grainSize: [46, 46, 46], grainAmp: 0.26, grainBump: 0.006, flecks: ["#0f0805", "#a87c47"], fleckCut: 0.72, fleckScale: 74, mound: 0.06, bumpy: 0.036, lumps: 52 },
  { slug: "chicken-masala", kind: "powder", dark: "#5e2009", light: "#ad4f18", dust: "#b55a24", fill: 0.19, grainSize: [54, 54, 54], grainAmp: 0.2, grainBump: 0.0045, flecks: ["#9e1d0b", "#e0a033"], fleckCut: 0.74, fleckScale: 80, mound: 0.06, bumpy: 0.03, lumps: 40 },
  { slug: "mutton-masala", kind: "powder", dark: "#36100a", light: "#7f2a16", dust: "#7c3020", fill: 0.15, grainSize: [30, 30, 30], grainAmp: 0.32, grainBump: 0.009, flecks: ["#120705", "#b03a1c"], fleckCut: 0.7, fleckScale: 58, mound: 0.08, bumpy: 0.05, lumps: 84 },
  { slug: "fish-curry-masala", kind: "powder", dark: "#a03a07", light: "#ef7a16", dust: "#ee7f24", fill: 0.21, grainSize: [66, 66, 66], grainAmp: 0.15, grainBump: 0.003, flecks: ["#f5bb2f", "#b8240c"], fleckCut: 0.76, fleckScale: 88, mound: 0.05, bumpy: 0.024, lumps: 26 },
  { slug: "egg-masala", kind: "powder", dark: "#94540d", light: "#dc952b", dust: "#dd9a35", fill: 0.17, grainSize: [58, 58, 58], grainAmp: 0.18, grainBump: 0.004, flecks: ["#bd250e", "#5b6a28"], fleckCut: 0.75, fleckScale: 66, mound: 0.055, bumpy: 0.03, lumps: 36 },
  { slug: "chole-masala", kind: "powder", dark: "#1a100b", light: "#51301d", dust: "#5a3a26", fill: 0.18, grainSize: [32, 32, 32], grainAmp: 0.34, grainBump: 0.009, flecks: ["#7a2015", "#96723f"], fleckCut: 0.71, fleckScale: 60, mound: 0.085, bumpy: 0.052, lumps: 90 },
  { slug: "sabji-masala", kind: "powder", dark: "#675119", light: "#b9933c", dust: "#b89a4a", fill: 0.2, grainSize: [42, 52, 42], grainAmp: 0.24, grainBump: 0.006, flecks: ["#4f6324", "#cf721a"], fleckCut: 0.72, fleckScale: 64, mound: 0.065, bumpy: 0.038, lumps: 58 },
];

const R_GLASS = 0.4;
const R_INNER = 0.372;
const FLOOR_Y = -0.43;

const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - X), v = f(y - Y), w = f(z - Z);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(
    L(L(hash3(X, Y, Z), hash3(X + 1, Y, Z), u), L(hash3(X, Y + 1, Z), hash3(X + 1, Y + 1, Z), u), v),
    L(L(hash3(X, Y, Z + 1), hash3(X + 1, Y, Z + 1), u), L(hash3(X, Y + 1, Z + 1), hash3(X + 1, Y + 1, Z + 1), u), v),
    w,
  );
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Clear glass: only its reflections and darker edges show, the way real glass does on a bright table. */
function glassMaterial(side: THREE.Side, opacity: number, edge: number) {
  const m = new THREE.MeshPhysicalMaterial({
    color: "#e9f2ec",
    transparent: true,
    opacity,
    depthWrite: false,
    roughness: 0.05,
    metalness: 0,
    envMapIntensity: 2.1,
    side,
  });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>
      float glassF = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6);
      float glassS = dot(totalSpecular, vec3(0.33));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.1, 0.14, 0.12), glassF * ${edge.toFixed(2)});
      gl_FragColor.a = clamp(gl_FragColor.a + glassF * ${edge.toFixed(2)} + glassS * 1.5, 0.0, 1.0);`,
    );
  };
  return m;
}

let shadowTex: THREE.Texture | null = null;
let dustTex: THREE.Texture | null = null;

function floorTextures() {
  if (shadowTex && dustTex) return { shadow: shadowTex, dust: dustTex };
  const a = document.createElement("canvas");
  a.width = a.height = 256;
  const g = a.getContext("2d")!;
  const blob = (x: number, y: number, rx: number, ry: number, blur: number, alpha: number) => {
    g.filter = `blur(${blur}px)`;
    g.fillStyle = `rgba(35,28,20,${alpha})`;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  blob(136, 134, 92, 78, 22, 0.28);
  blob(130, 128, 74, 66, 9, 0.42);
  blob(128, 128, 67, 62, 3, 0.55);
  shadowTex = new THREE.CanvasTexture(a);
  shadowTex.colorSpace = THREE.SRGBColorSpace;

  // A loose scatter of powder: dense near the jar and breaking into specks further out.
  const b = document.createElement("canvas");
  b.width = b.height = 256;
  const d = b.getContext("2d")!;
  for (let i = 0; i < 2600; i++) {
    const ang = hash3(i, 1, 2) * Math.PI * 2;
    const rad = 48 + Math.pow(hash3(i, 3, 4), 1.7) * 76;
    const size = 0.5 + Math.pow(hash3(i, 5, 6), 3) * 2.4;
    d.fillStyle = `rgba(255,255,255,${0.16 + hash3(i, 7, 8) * 0.5})`;
    d.beginPath();
    d.arc(128 + Math.cos(ang) * rad, 128 + Math.sin(ang) * rad, size, 0, Math.PI * 2);
    d.fill();
  }
  dustTex = new THREE.CanvasTexture(b);
  return { shadow: shadowTex, dust: dustTex };
}

function wallDustTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const g = c.getContext("2d")!;
  // A faint film that thins upwards, with fine grains stuck to it.
  const film = g.createLinearGradient(0, 128, 0, 0);
  film.addColorStop(0, "rgba(255,255,255,.3)");
  film.addColorStop(0.45, "rgba(255,255,255,.09)");
  film.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = film;
  g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 5200; i++) {
    const y = Math.pow(hash3(i, 9, 2), 2.1) * 124;
    g.fillStyle = `rgba(255,255,255,${(0.95 - y / 135) * (0.25 + 0.75 * hash3(i, 2, 3))})`;
    g.fillRect(hash3(i, 4, 5) * 1024, 127 - y, 1, 1 + hash3(i, 8, 1) * 1.6);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function drawLabel(c: HTMLCanvasElement, name: string, english: string, font: string) {
  const g = c.getContext("2d")!;
  const W = c.width, H = c.height;
  g.fillStyle = "#fbf6e9";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = hash3(i, 1, 9) > 0.5 ? "rgba(120,92,50,.07)" : "rgba(255,255,255,.2)";
    g.fillRect(hash3(i, 2, 9) * W, hash3(i, 3, 9) * H, 1 + hash3(i, 4, 9) * 4, 1);
  }
  g.strokeStyle = "#1e5631";
  g.lineWidth = 5;
  g.strokeRect(14, 14, W - 28, H - 28);
  g.fillStyle = "#143d22";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 100;
  do {
    g.font = `800 ${size}px ${font}`;
    size -= 2;
  } while (g.measureText(name).width > W - 170 && size > 30);
  g.fillText(name, W / 2, H * 0.38);
  g.fillStyle = "#4a5a43";
  g.font = `700 46px ${font}`;
  g.fillText(english, W / 2, H * 0.74);
}

/** Inner volume of the jar: a slightly rough cylinder with a mounded top. */
function fillGeometry(def: BoxDef, radius: number) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, FLOOR_Y), new THREE.Vector2(radius - 0.03, FLOOR_Y), new THREE.Vector2(radius, FLOOR_Y + 0.035)];
  for (let i = 1; i <= 16; i++) pts.push(new THREE.Vector2(radius, FLOOR_Y + 0.035 + ((def.fill - FLOOR_Y - 0.035) * i) / 16));
  for (let i = 1; i <= 16; i++) {
    const r = radius * (1 - i / 16);
    pts.push(new THREE.Vector2(Math.max(r, 0), def.fill + (1 - (r / radius) ** 2) * (def.mound ?? 0.06)));
  }
  const raw = new THREE.LatheGeometry(pts, 64);
  raw.deleteAttribute("uv");
  raw.deleteAttribute("normal");
  const merged = mergeLathe(raw);
  const pos = merged.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const dark = new THREE.Color(def.dark), light = new THREE.Color(def.light), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const isTop = y > def.fill - 0.002;
    const n = noise(x * 8 + 3, y * 8, z * 8);
    if (isTop) pos.setY(i, y + (n - 0.5) * (def.bumpy ?? 0.034) + (noise(x * 22, 1, z * 22) - 0.5) * (def.bumpy ?? 0.034) * 0.36);
    else {
      const k = 1 - 0.018 * noise(Math.atan2(z, x) * 3, y * 11, 5);
      pos.setX(i, x * k);
      pos.setZ(i, z * k);
    }
    const lift = isTop ? 0.55 + 0.45 * n : 0.32 + 0.5 * noise(x * 6, y * 16, z * 6);
    const ao = clamp((y - FLOOR_Y) / 0.14);
    c.copy(dark).lerp(light, lift * (0.55 + 0.45 * ao) * (def.kind === "whole" ? 0.22 : 1));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  merged.setAttribute("color", new THREE.BufferAttribute(col, 3));
  merged.computeVertexNormals();
  return merged;
}

/** Welds the lathe's duplicate seam and pole vertices so the surface has no visible line. */
function mergeLathe(g: THREE.BufferGeometry) {
  const pos = g.attributes.position;
  const seen = new Map<string, number>();
  const remap = new Uint32Array(pos.count);
  const out: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1e5)}_${Math.round(pos.getY(i) * 1e5)}_${Math.round(pos.getZ(i) * 1e5)}`;
    let id = seen.get(key);
    if (id === undefined) {
      id = out.length / 3;
      seen.set(key, id);
      out.push(pos.getX(i), pos.getY(i), pos.getZ(i));
    }
    remap[i] = id;
  }
  const index = g.index!;
  const tris: number[] = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = remap[index.getX(i)], b = remap[index.getX(i + 1)], c = remap[index.getX(i + 2)];
    if (a !== b && b !== c && a !== c) tris.push(a, b, c);
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  m.setIndex(tris);
  return m;
}

type Grain = {
  x: number; y: number; z: number; scale: number; h: number;
  rest: THREE.Quaternion; axis: THREE.Vector3; f1: number; f2: number; phase: number; rate: number;
};

/** How far a piece's centre must stay from the glass so no part of it pokes through. */
const WALL_PAD: Record<string, number> = { cumin: 0.024, pepper: 0.03, clove: 0.034, cinnamon: 0.062 };

function placeGrains(def: BoxDef, count: number, baseScale: number) {
  const out: Grain[] = [];
  const quill = def.grain === "cinnamon";
  const pad = WALL_PAD[def.grain ?? ""] ?? 0.02;
  const nTop = Math.round(count * (quill ? 0.3 : 0.38));
  const nSide = count - nTop;
  // Pieces against the glass sit in the camera-facing arc, on an even but jittered grid.
  const arc = Math.PI * 1.24;
  const height = def.fill - FLOOR_Y + 0.02;
  const rows = Math.max(1, Math.round(Math.sqrt((nSide * height) / (arc * R_INNER))));
  const cols = Math.max(1, Math.ceil(nSide / rows));
  const radial = new THREE.Vector3(), lean = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    const r1 = hash3(i, 11, def.fill * 100), r2 = hash3(i, 12, 3), r3 = hash3(i, 13, 4), r4 = hash3(i, 14, 5);
    let x: number, y: number, z: number;
    const rest = new THREE.Quaternion();
    if (i < nSide) {
      const row = Math.floor(i / cols), col = i % cols;
      const a = ((col + 0.5 + (row % 2) * 0.5 + (r1 - 0.5) * 0.7) / cols - 0.5) * arc;
      const rr = R_INNER - pad - r2 * 0.012;
      x = Math.sin(a) * rr;
      z = Math.cos(a) * rr;
      y = FLOOR_Y + pad + ((row + 0.5 + (r3 - 0.5) * 0.8) / rows) * (height - pad);
      radial.set(Math.sin(a), 0, Math.cos(a));
      if (quill) {
        // Quills stand on end, built lying along Z.
        rest.setFromAxisAngle(lean.set(1, 0, 0, 0) && new THREE.Vector3(1, 0, 0), Math.PI / 2);
        rest.premultiply(lean.setFromEuler(new THREE.Euler((r3 - 0.5) * 0.16, r2 * 6.28, (r4 - 0.5) * 0.16)));
        y = clamp(y, FLOOR_Y + 0.12, def.fill - 0.02);
      } else {
        // Long pieces press flat against the glass at any angle, as they do in a real jar.
        rest.setFromAxisAngle(radial, r4 * 6.28);
        lean.setFromEuler(new THREE.Euler((r1 - 0.5) * 0.45, (r2 - 0.5) * 0.45, 0));
        rest.premultiply(lean);
      }
    } else {
      const k = (i - nSide + 0.5) / Math.max(1, nTop);
      const a = (i - nSide) * 2.399963 + r1 * 0.8;
      const rr = Math.sqrt(k) * (R_INNER - pad - (quill ? 0.1 : 0.012));
      x = Math.cos(a) * rr;
      z = Math.sin(a) * rr;
      y = def.fill + (1 - (rr / R_INNER) ** 2) * 0.05 + r3 * 0.022;
      rest.setFromEuler(quill ? new THREE.Euler((r3 - 0.5) * 0.25, r2 * 6.28, (r4 - 0.5) * 0.2) : new THREE.Euler(r3 * 6.28, r4 * 6.28, r1 * 6.28));
    }
    out.push({
      x, y, z,
      scale: baseScale * (0.88 + r4 * 0.24),
      h: clamp((y - FLOOR_Y) / (def.fill + 0.06 - FLOOR_Y)),
      rest,
      axis: new THREE.Vector3(r1 - 0.5, r2 - 0.5, r3 - 0.5).normalize(),
      f1: 21 + r1 * 22,
      f2: 13 + r2 * 16,
      phase: r3 * 6.28,
      rate: 0.5 + r4 * 1.4,
    });
  }
  return out;
}

export type SpiceBox = ReturnType<typeof buildBox>;

export function buildBox(def: BoxDef, text: { name: string; english: string }, opts: { quality: number; font: string }) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(o: T) => {
    disposables.push(o);
    return o;
  };

  // ---------- floor: contact shadow and spilled powder ----------
  const tex = floorTextures();
  const shadowMat = track(new THREE.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false, toneMapped: false }));
  const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 1.3)), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.5;
  shadow.renderOrder = -2;
  const dustMat = track(new THREE.MeshBasicMaterial({ map: tex.dust, color: def.dust, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  const dust = new THREE.Mesh(track(new THREE.PlaneGeometry(1.7, 1.7)), dustMat);
  dust.rotation.x = -Math.PI / 2;
  dust.position.y = -0.498;
  dust.renderOrder = -1;
  group.add(shadow, dust);

  // ---------- contents ----------
  const uniforms = { uSlosh: { value: new THREE.Vector2() }, uEnergy: { value: 0 }, uTime: { value: 0 } };
  const powderKind: SpiceKind = {
    key: def.slug, share: 0, size: 1, rough: 0.96, build: () => new THREE.BufferGeometry(),
    detail: def.kind === "powder" ? { scale: def.grainSize ?? [52, 52, 52], amp: def.grainAmp ?? 0.2, bump: def.grainBump ?? 0.0035 } : undefined,
  };
  const fillMat = track(spiceMaterial(powderKind));
  const baseCompile = fillMat.onBeforeCompile;
  const top = (def.fill + (def.mound ?? 0.06) - FLOOR_Y).toFixed(3);
  const flecks = def.flecks ?? [def.dark, def.light];
  const fleckUniforms = {
    uFleckA: { value: new THREE.Color(flecks[0]) },
    uFleckB: { value: new THREE.Color(flecks[1]) },
    uFleckCut: { value: (def.fleckCut ?? 2) + 0.045 },
    uFleckScale: { value: (def.fleckScale ?? 70) * 1.8 },
  };
  fillMat.onBeforeCompile = (sh, r) => {
    baseCompile.call(fillMat, sh, r);
    Object.assign(sh.uniforms, uniforms, fleckUniforms);
    // Visible bits of other ingredients mixed through the powder.
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uFleckA; uniform vec3 uFleckB; uniform float uFleckCut; uniform float uFleckScale;")
      .replace(
        "#include <roughnessmap_fragment>",
        `{
          float fleckA = spiceNoise(vSpicePos * uFleckScale);
          float fleckB = spiceNoise(vSpicePos * uFleckScale * 1.37 + 11.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uFleckA, 0.62 * smoothstep(uFleckCut, uFleckCut + 0.1, fleckA));
          diffuseColor.rgb = mix(diffuseColor.rgb, uFleckB, 0.62 * smoothstep(uFleckCut, uFleckCut + 0.1, fleckB));
        }
        #include <roughnessmap_fragment>`,
      );
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nuniform vec2 uSlosh; uniform float uEnergy; uniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          // The free surface tips and ripples with the jar; the packed base stays put.
          float h = clamp((position.y - (${FLOOR_Y.toFixed(3)})) / ${top}, 0.0, 1.0);
          float k = h * h * h;
          transformed.y += k * (uSlosh.x * position.x + uSlosh.y * position.z)
            + uEnergy * 0.02 * k * h * sin(position.x * 31.0 + uTime * 39.0) * cos(position.z * 27.0 + uTime * 33.0);
        }`,
      );
  };
  const fill = new THREE.Mesh(track(fillGeometry(def, def.kind === "powder" ? 0.366 : 0.31)), fillMat);
  body.add(fill);

  // Pieces that move individually: whole spices, or loose lumps on top of a powder.
  const kind = def.grain ? SPICE_KINDS.find((k) => k.key === def.grain)! : null;
  const grainGeo = track(
    kind ? kind.build(0.42) : (() => {
      const g = new THREE.IcosahedronGeometry(0.0062, 0);
      g.scale(1, 0.62, 0.84);
      g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
      return g;
    })(),
  );
  const grainMat = track(kind ? spiceMaterial(kind) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  const wanted = def.kind === "whole" ? def.count! : def.lumps ?? 44;
  const count = Math.max(10, Math.round(wanted * (def.kind === "whole" ? opts.quality : 1)));
  const grains = placeGrains(def, count, (def.grainScale ?? 1) * (opts.quality < 0.7 ? 1.22 : 1));
  if (def.kind === "powder") {
    // Lumps only belong on the visible top surface of a powder.
    grains.forEach((g) => {
      const a = g.phase, rr = Math.sqrt(g.rate / 1.9) * 0.33;
      g.x = Math.cos(a) * rr;
      g.z = Math.sin(a) * rr;
      g.y = def.fill + (1 - (rr / 0.366) ** 2) * (def.mound ?? 0.06) * 0.96 + 0.002;
      g.h = 1;
    });
  }
  const instanced = new THREE.InstancedMesh(grainGeo, grainMat, grains.length);
  instanced.frustumCulled = false;
  const tint = new THREE.Color(), fleckTint = new THREE.Color(), light = new THREE.Color(def.light);
  grains.forEach((g, i) => {
    if (kind) {
      const v = 0.82 + ((g.phase * 3.1) % 1) * 0.3;
      tint.setRGB(v, v, v * 0.97);
    } else {
      // Most lumps match the powder; some are bits of the blend's other ingredients.
      const pick = (g.phase * 7.7) % 1;
      if (pick < 0.12) tint.copy(light).lerp(fleckTint.set(flecks[0]), 0.55);
      else if (pick < 0.24) tint.copy(light).lerp(fleckTint.set(flecks[1]), 0.55);
      else tint.copy(light).multiplyScalar(1.05 + ((g.phase * 3.1) % 1) * 0.25);
    }
    instanced.setColorAt(i, tint);
  });
  body.add(instanced);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), wobble = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let turn = 0, settled = false;
  /** Places every piece: slosh (x, z) tips the load, energy (0..1) makes pieces rattle and hop. */
  const placePieces = (sx: number, sz: number, energy: number, t: number, dt: number) => {
    turn += energy * dt * 2.4;
    grains.forEach((g, i) => {
      const hop = energy * (kind ? 0.05 : 0.012) * g.h * g.h * Math.abs(Math.sin(t * g.f2 + g.phase));
      const j = energy * (0.004 + 0.018 * g.h * g.h);
      let x = g.x + sx * (0.03 + 0.07 * g.h) + j * Math.sin(t * g.f1 + g.phase);
      let z = g.z + sz * (0.03 + 0.07 * g.h) + j * Math.cos(t * g.f1 * 0.9 + g.phase);
      const y = g.y + g.h * g.h * g.h * (sx * g.x + sz * g.z) + hop + j * 0.5 * Math.sin(t * g.f2 * 1.3 + g.phase);
      const rad = Math.hypot(x, z), max = R_INNER - (WALL_PAD[def.grain ?? ""] ?? 0.012);
      if (rad > max) {
        x *= max / rad;
        z *= max / rad;
      }
      wobble.setFromAxisAngle(g.axis, def.grain === "cinnamon" ? energy * 0.07 * Math.sin(t * g.f2 + g.phase) : energy * 0.7 * Math.sin(t * g.f2 + g.phase) + turn * g.rate * g.h);
      q.copy(g.rest).premultiply(wobble);
      m.compose(p.set(x, y, z), q, s.setScalar(g.scale));
      instanced.setMatrixAt(i, m);
    });
    instanced.instanceMatrix.needsUpdate = true;
  };
  placePieces(0, 0, 0, 0, 0);

  // Powder clinging to the glass just above the fill line.
  if (def.kind === "powder") {
    const wallMat = track(new THREE.MeshBasicMaterial({ color: def.dust, map: track(wallDustTexture()), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, opacity: 0.62 }));
    const wall = new THREE.Mesh(track(new THREE.CylinderGeometry(R_INNER + 0.002, R_INNER + 0.002, 0.12, 48, 1, true)), wallMat);
    wall.position.y = def.fill + (def.mound ?? 0.06) * 0.8;
    wall.renderOrder = 2;
    body.add(wall);
  }

  // ---------- glass ----------
  const profile = [
    [0.3, -0.5], [0.365, -0.495], [R_GLASS - 0.004, -0.46], [R_GLASS, -0.42], [R_GLASS, 0.3], [R_GLASS - 0.008, 0.345],
    [0.365, 0.395], [0.345, 0.43], [0.34, 0.47],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const shellGeo = track(new THREE.LatheGeometry(profile, 72));
  const back = new THREE.Mesh(shellGeo, track(glassMaterial(THREE.BackSide, 0.05, 0.25)));
  back.renderOrder = 3;
  const front = new THREE.Mesh(shellGeo, track(glassMaterial(THREE.FrontSide, 0.07, 0.62)));
  front.renderOrder = 6;
  const baseGeo = track(new THREE.CylinderGeometry(R_GLASS - 0.012, 0.3, 0.07, 56, 1));
  const base = new THREE.Mesh(baseGeo, track(glassMaterial(THREE.FrontSide, 0.34, 0.5)));
  base.position.y = -0.465;
  base.renderOrder = 4;
  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.34, 0.012, 10, 64)), track(glassMaterial(THREE.FrontSide, 0.2, 0.75)));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48;
  rim.renderOrder = 7;
  body.add(back, base, front, rim);

  // ---------- paper label wrapped round the front ----------
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 768;
  labelCanvas.height = 320;
  const labelTex = track(new THREE.CanvasTexture(labelCanvas));
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = 8;
  const redrawLabel = (font: string) => {
    drawLabel(labelCanvas, text.name, text.english, font);
    labelTex.needsUpdate = true;
  };
  redrawLabel(opts.font);
  const label = new THREE.Mesh(
    track(new THREE.CylinderGeometry(R_GLASS + 0.004, R_GLASS + 0.004, 0.29, 40, 1, true, -0.92, 1.84)),
    track(new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.78, metalness: 0 })),
  );
  label.position.y = -0.15;
  body.add(label);

  return {
    group,
    body,
    shadowMat,
    dustMat,
    redrawLabel,
    /** Call once per frame while the jar is on screen. */
    update(sx: number, sz: number, energy: number, t: number, dt: number) {
      uniforms.uSlosh.value.set(sx, sz);
      uniforms.uEnergy.value = energy;
      uniforms.uTime.value = t;
      const still = energy < 0.002 && Math.abs(sx) + Math.abs(sz) < 0.0005;
      if (still && settled) return;
      settled = still;
      placePieces(sx, sz, energy, t, dt);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
