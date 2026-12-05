// The 14 ingredients from the pack as individual 3D pieces (one seed, one clove,
// one quill...). Everything is built in code, so there is nothing to download.
// Sizes are in pouch heights: the pouch is 1 unit tall.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Geo = THREE.BufferGeometry;
type Paint = (x: number, y: number, z: number) => THREE.Color;

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
/** 3D value noise, 0..1. */
function noise(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = smooth(x - X), v = smooth(y - Y), w = smooth(z - Z);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  return lerp(
    lerp(lerp(hash3(X, Y, Z), hash3(X + 1, Y, Z), u), lerp(hash3(X, Y + 1, Z), hash3(X + 1, Y + 1, Z), u), v),
    lerp(lerp(hash3(X, Y, Z + 1), hash3(X + 1, Y, Z + 1), u), lerp(hash3(X, Y + 1, Z + 1), hash3(X + 1, Y + 1, Z + 1), u), v),
    w,
  );
}
const ridged = (x: number, y: number, z: number) => 1 - Math.abs(2 * noise(x, y, z) - 1);

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const mix = (a: string, b: string, t: number) => tmpA.set(a).clone().lerp(tmpB.set(b), clamp(t));

/** Sets vertex colours from a position-based painter. */
function paint(g: Geo, f: Paint) {
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = f(pos.getX(i), pos.getY(i), pos.getZ(i));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** A closed, welded unit sphere, so displacement never opens a seam. */
function ball(w: number, h: number) {
  const g = new THREE.SphereGeometry(1, Math.max(6, Math.round(w)), Math.max(4, Math.round(h)));
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  return mergeVertices(g, 1e-4);
}

/** Moves every vertex with `f(position)`, then rebuilds the normals. */
function shape(g: Geo, f: (v: THREE.Vector3) => void) {
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    f(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A closed tube along a path. `radius` and `color` receive t (0..1 along) and a (angle). */
function tube(
  path: (t: number) => THREE.Vector3,
  radius: (t: number, a: number) => number,
  color: (t: number, a: number) => THREE.Color,
  segL: number,
  segR: number,
) {
  const L = Math.max(4, Math.round(segL)), R = Math.max(4, Math.round(segR));
  const positions: number[] = [], colors: number[] = [], index: number[] = [];
  const side = new THREE.Vector3(), up = new THREE.Vector3(), tan = new THREE.Vector3();
  const ref = new THREE.Vector3(0.31, 0.21, 0.93).normalize();
  for (let j = 0; j <= L; j++) {
    const t = j / L;
    const p = path(t);
    tan.copy(path(Math.min(1, t + 0.01))).sub(path(Math.max(0, t - 0.01))).normalize();
    side.crossVectors(tan, ref).normalize();
    up.crossVectors(side, tan).normalize();
    for (let i = 0; i < R; i++) {
      const a = (i / R) * TAU;
      const r = radius(t, a);
      positions.push(
        p.x + (side.x * Math.cos(a) + up.x * Math.sin(a)) * r,
        p.y + (side.y * Math.cos(a) + up.y * Math.sin(a)) * r,
        p.z + (side.z * Math.cos(a) + up.z * Math.sin(a)) * r,
      );
      const c = color(t, a);
      colors.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < L; j++) {
    for (let i = 0; i < R; i++) {
      const a = j * R + i, b = j * R + (i + 1) % R, c = a + R, d = b + R;
      index.push(a, c, b, b, c, d);
    }
  }
  // Pole vertices close both ends.
  const cap = (t: number, ring: number, flip: boolean) => {
    const p = path(t), id = positions.length / 3, c = color(t, 0);
    positions.push(p.x, p.y, p.z);
    colors.push(c.r, c.g, c.b);
    for (let i = 0; i < R; i++) {
      const a = ring * R + i, b = ring * R + (i + 1) % R;
      if (flip) index.push(id, a, b);
      else index.push(id, b, a);
    }
  };
  cap(0, 0, true);
  cap(1, L, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const round = (t: number, edge = 0.08) => Math.sqrt(clamp(t / edge) * (2 - clamp(t / edge)));

/** Merges parts and moves the whole piece onto its own centre, so it tumbles in place. */
function combine(parts: Geo[]) {
  const g = parts.length > 1 ? mergeGeometries(parts, false)! : parts[0];
  g.computeBoundingBox();
  const c = new THREE.Vector3();
  g.boundingBox!.getCenter(c);
  g.translate(-c.x, -c.y, -c.z);
  return g;
}

// ---------- seeds ----------

function pepper(q: number) {
  const R = 0.0172;
  const g = shape(ball(26 * q, 20 * q), (v) => {
    const w = ridged(v.x * 5.5 + 7, v.y * 5.5, v.z * 5.5);
    const k = 1 + 0.1 * (Math.pow(w, 2.4) - 0.4) + 0.025 * (noise(v.x * 2, v.y * 2, v.z * 2) - 0.5);
    v.multiplyScalar(R * k);
  });
  return paint(g, (x, y, z) => mix("#0c0705", "#3b2c22", (Math.hypot(x, y, z) / R - 0.95) / 0.1));
}

function coriander(q: number) {
  const R = 0.0165;
  const rib = (x: number, z: number) => Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 5)), 6);
  const g = shape(ball(30 * q, 16 * q), (v) => {
    const lat = Math.sqrt(Math.max(0, 1 - v.y * v.y));
    const k = 1 + 0.07 * rib(v.x, v.z) * lat + 0.02 * (noise(v.x * 6, v.y * 6, v.z * 6) - 0.5);
    const tip = Math.pow(clamp((Math.abs(v.y) - 0.9) / 0.1), 2) * 0.1;
    v.set(v.x * R * k, v.y * R * (1.1 + tip), v.z * R * k);
  });
  return paint(g, (x, y, z) => {
    const c = mix("#7f5a2c", "#cca468", rib(x, z) * 0.8 + (noise(x * 180, y * 180, z * 180) - 0.3) * 0.55);
    return c;
  });
}

function cumin(q: number) {
  const L = 0.027, W = 0.0098;
  const rib = (x: number, z: number) => Math.pow(0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 6), 2);
  const g = shape(ball(24 * q, 16 * q), (v) => {
    const prof = Math.pow(Math.max(0, 1 - v.y * v.y), 0.72);
    const n = Math.hypot(v.x, v.z) || 1;
    const k = W * prof * (0.86 + 0.26 * rib(v.x, v.z));
    const y = v.y;
    v.set((v.x / n) * k + 0.14 * L * y * y, y * L, (v.z / n) * k);
  });
  return paint(g, (x, y, z) => mix("#3e2f1d", "#a68e60", rib(x - 0.14 * L * Math.pow(y / L, 2), z) * 0.85 + (noise(x * 200, y * 90, z * 200) - 0.5) * 0.25));
}

function salt(q: number) {
  void q;
  const b = new THREE.BoxGeometry(0.024, 0.021, 0.022, 2, 2, 2);
  b.deleteAttribute("uv");
  b.deleteAttribute("normal");
  const g = shape(mergeVertices(b, 1e-5), (v) => {
    v.x += (noise(v.x * 300 + 3, v.y * 300, v.z * 300) - 0.5) * 0.005;
    v.y += (noise(v.x * 300, v.y * 300 + 5, v.z * 300) - 0.5) * 0.005;
    v.z += (noise(v.x * 300, v.y * 300, v.z * 300 + 9) - 0.5) * 0.005;
  });
  return paint(g, (x, y, z) => mix("#d9dde0", "#ffffff", noise(x * 200, y * 200, z * 200) + 0.2));
}

// ---------- whole pieces ----------

function clove(q: number) {
  const stemPath = (t: number) => v3(0.0035 * Math.sin(t * 2.2), -0.038 + t * 0.052, 0.002 * t);
  const stem = tube(
    stemPath,
    (t, a) => (0.0034 + 0.0036 * t) * round(t, 0.05) * (1 + 0.14 * Math.cos(a * 4) + 0.1 * (noise(t * 16, a, 2) - 0.5)),
    (t, a) => mix("#2c150b", "#5c3019", noise(t * 22, Math.cos(a) * 3, Math.sin(a) * 3) * 0.8 + 0.1 * t),
    16 * q, 10 * q,
  );
  const top = v3(0.0035 * Math.sin(2.2), 0.014, 0.002);
  const sepals = [0, 1, 2, 3].map((n) => {
    const a0 = (n / 4) * TAU + 0.4;
    const dir = v3(Math.cos(a0), 0, Math.sin(a0));
    return tube(
      (t) => top.clone().add(dir.clone().multiplyScalar(0.003 + t * 0.0082)).add(v3(0, t * 0.0105 - 0.003, 0)),
      (t) => 0.0038 * round(t, 0.2) * (1 - t * 0.7),
      (t) => mix("#3a1d0e", "#7a4524", t),
      7 * q, 6 * q,
    );
  });
  const bud = shape(ball(16 * q, 12 * q), (v) => {
    const k = 1 + 0.08 * (ridged(v.x * 3, v.y * 3, v.z * 3) - 0.5);
    v.multiplyScalar(0.0072 * k).add(top).add(v3(0, 0.0065, 0));
  });
  paint(bud, (x, y, z) => mix("#3f200f", "#7c4a29", noise(x * 320, y * 320, z * 320) + 0.1));
  return combine([stem, ...sepals, bud]);
}

function cardamom(q: number) {
  const fold = (x: number, y: number, z: number) => {
    const a = Math.atan2(z, x) + (noise(y * 2.2, x * 1.5, z * 1.5) - 0.5) * 0.9;
    return Math.pow(0.5 + 0.5 * Math.cos(a * 7), 1.6);
  };
  const g = shape(ball(30 * q, 24 * q), (v) => {
    const n = Math.hypot(v.x, v.z) || 1;
    const y = v.y;
    const prof = Math.pow(Math.max(0, 1 - y * y), 0.56) * (1 - 0.2 * y);
    const k = 0.0192 * prof * (0.8 + 0.34 * fold(v.x, y, v.z) + 0.12 * (noise(y * 9, v.x * 3, v.z * 3) - 0.5));
    v.set((v.x / n) * k, y * 0.039, (v.z / n) * k);
  });
  paint(g, (x, y, z) => mix("#1b110b", "#6a4a31", fold(x, y / 0.039, z) * 0.9 + (noise(x * 130, y * 80, z * 130) - 0.5) * 0.5));
  const stalk = tube(
    (t) => v3(0.0005 * t, 0.037 + t * 0.008, 0),
    (t) => 0.0023 * round(t, 0.12),
    () => mix("#3a281a", "#5e4630", 0.5),
    6 * q, 6 * q,
  );
  return combine([g, stalk]);
}

/** One rolled-bark scroll cross-section with thickness. */
function scrollShape(R: number, thick: number, dir: number, n: number) {
  const pts: THREE.Vector2[] = [];
  const turns = 2.2 * TAU;
  const at = (t: number, off: number) => {
    const a = t * turns;
    const r = R * (1 - 0.56 * t) - off;
    return new THREE.Vector2(Math.cos(a) * r * dir, Math.sin(a) * r);
  };
  for (let i = 0; i <= n; i++) pts.push(at(i / n, 0));
  for (let i = n; i >= 0; i--) pts.push(at(i / n, thick));
  return new THREE.Shape(pts);
}

function cinnamon(q: number) {
  const LEN = 0.17, R = 0.0115;
  const roll = (dir: number) => {
    const raw = new THREE.ExtrudeGeometry(scrollShape(R, 0.0021, dir, Math.round(30 * Math.max(q, 0.7))), {
      depth: LEN,
      steps: Math.max(3, Math.round(6 * q)),
      bevelEnabled: false,
    });
    raw.deleteAttribute("uv");
    raw.deleteAttribute("normal");
    const g = mergeVertices(raw, 1e-5);
    g.translate(dir * R * 0.86, 0, -LEN / 2);
    return g;
  };
  const g = mergeGeometries([roll(-1), roll(1)], false)!;
  g.deleteAttribute("normal");
  shape(g, (v) => {
    const bark = noise(v.x * 170, v.y * 170, v.z * 11);
    const k = 1 + 0.05 * (bark - 0.5);
    v.x *= k;
    v.y *= k;
    v.x += 0.0028 * Math.sin(v.z * 16);
  });
  return paint(g, (x, y, z) => {
    const streak = noise(x * 210, y * 210, z * 9) * 0.85 + noise(x * 40, y * 40, z * 30) * 0.3;
    const end = Math.pow(clamp((Math.abs(z) - LEN * 0.485) / (LEN * 0.015)), 2);
    return mix("#6c3814", "#b56f33", streak).lerp(tmpB.set("#c58c56"), end * 0.75);
  });
}

function bay(q: number) {
  const LEN = 0.092, W = 0.037;
  const p = new THREE.PlaneGeometry(2, 2, Math.round(14 * q), Math.round(36 * q));
  p.deleteAttribute("uv");
  p.deleteAttribute("normal");
  const uvs: [number, number][] = [];
  const pos = p.attributes.position;
  for (let i = 0; i < pos.count; i++) uvs.push([pos.getX(i), pos.getY(i)]);
  const width = (v: number) => W * Math.pow(Math.cos(v * Math.PI * 0.5), 0.72) * (1 - 0.14 * v);
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = uvs[i];
    const x = u * width(v);
    const y = v * LEN;
    const fold = Math.abs(u) * 0.0078;
    const bend = -0.017 * v * v + 0.008 * Math.sin(v * 2.6);
    const wave = 0.0032 * Math.sin(v * 9 + 1.5 * Math.sign(u)) * u * u;
    const crinkle = 0.0013 * (noise(u * 7, v * 15, 4) - 0.5) * 2;
    pos.setXYZ(i, x, y, fold + bend + wave + crinkle);
  }
  p.computeVertexNormals();
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = uvs[i];
    const a = Math.abs(u);
    const vein = Math.pow(Math.abs(Math.cos((v - a * 0.42) * 11)), 26) * smooth(clamp(1 - a * 0.9));
    const rib = Math.pow(clamp(1 - a / 0.075), 1.4);
    const dry = smooth(clamp((noise(u * 3 + 2, v * 5, 1) - 0.52) * 4)) * (0.35 + 0.65 * a);
    const c = mix("#465c20", "#7b8c3f", noise(u * 5, v * 11, 6))
      .lerp(tmpB.set("#a58f4a"), dry * 0.75)
      .lerp(tmpB.set("#c7c78b"), Math.max(rib, vein * 0.55));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  p.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return p;
}

function chilli(q: number) {
  const LEN = 0.205;
  const path = (t: number) => v3((t - 0.5) * LEN, 0.05 * Math.sin(Math.PI * Math.pow(t, 0.8)) - 0.05 * t * t, 0.014 * Math.sin(t * 5));
  const furrow = (t: number, a: number) =>
    noise(Math.cos(a) * 2.2 + 3, Math.sin(a) * 2.2, t * 3) * 0.72 + noise(Math.cos(a) * 5, Math.sin(a) * 5, t * 15) * 0.28;
  const pod = tube(
    path,
    (t, a) => {
      const body = 0.0182 * Math.pow(1 - t, 0.62) * round(t, 0.05);
      return Math.max(body * (0.78 + 0.42 * furrow(t, a)), t > 0.985 ? 0 : 0.0007);
    },
    (t, a) => mix("#560b09", "#c82d1a", furrow(t, a) * 1.25 - 0.18).lerp(tmpB.set("#3c0805"), smooth(clamp((t - 0.93) / 0.07)) * 0.6),
    44 * q, 16 * q,
  );
  const base = path(0);
  const calyx = shape(ball(12 * q, 8 * q), (v) => v.set(v.x * 0.0032 + base.x - 0.0005, v.y * 0.0088 + base.y, v.z * 0.0088 + base.z));
  paint(calyx, () => mix("#59602a", "#73773a", 0.5));
  const stalk = tube(
    (t) => v3(base.x - 0.002 - t * 0.024, base.y + 0.009 * t * t, base.z + 0.003 * t),
    (t) => 0.0027 * round(t, 0.08) * (1 - 0.25 * t),
    (t) => mix("#6e6d30", "#a39a58", t),
    8 * q, 6 * q,
  );
  return combine([pod, calyx, stalk]);
}

function knobby(
  path: (t: number) => THREE.Vector3,
  r: number,
  seed: number,
  dark: string,
  light: string,
  ringAmount: number,
  q: number,
) {
  const lump = (t: number, a: number) => noise(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4, t * 4.5 + seed);
  const ring = (t: number, a: number) => Math.pow(Math.abs(Math.sin(t * 29 + seed + lump(t, a) * 3)), 0.7);
  return tube(
    path,
    (t, a) => r * round(t, 0.16) * round(1 - t, 0.22) * (0.74 + 0.48 * lump(t, a)) * (1 - ringAmount * 0.16 * (1 - ring(t, a))),
    (t, a) => {
      const fine = noise(Math.cos(a) * 8 + seed, Math.sin(a) * 8, t * 26);
      return mix(dark, light, ring(t, a) * (ringAmount ? 0.75 : 0.25) + fine * 0.65 - 0.12);
    },
    30 * q, 14 * q,
  );
}

function turmeric(q: number) {
  const main = knobby((t) => v3((t - 0.5) * 0.098, 0.015 * Math.sin(t * 3), 0.006 * Math.sin(t * 5)), 0.0163, 1, "#5e3009", "#d58a17", 1, q * 1.3);
  const nub = knobby((t) => v3(-0.006 + t * 0.012, 0.012 + t * 0.033, 0.004 * t), 0.0115, 7, "#5e3009", "#d58a17", 1, q);
  return combine([main, nub]);
}

function ginger(q: number) {
  const body = knobby((t) => v3((t - 0.5) * 0.086, 0.012 * Math.sin(t * 4), 0.002 * t), 0.0205, 3, "#6f5230", "#c9a875", 0, q);
  const lobeA = knobby((t) => v3(0.012 + t * 0.017, 0.006 + t * 0.034, 0), 0.0148, 11, "#6f5230", "#c9a875", 0, q * 0.7);
  const lobeB = knobby((t) => v3(-0.016 - t * 0.012, -0.004 - t * 0.03, 0.002), 0.0132, 17, "#6f5230", "#c9a875", 0, q * 0.7);
  return combine([body, lobeA, lobeB]);
}

function nutmeg(q: number) {
  // Long furrows running pole to pole, broken up by a net of smaller wrinkles.
  const net = (x: number, y: number, z: number) => {
    const a = Math.atan2(z, x) + (noise(y * 1.8, x * 1.6, z * 1.6) - 0.5) * 1.5;
    return Math.pow(Math.abs(Math.cos(a * 5)), 0.8) * 0.72 + ridged(x * 3.4, y * 3.4, z * 3.4) * 0.28;
  };
  const g = shape(ball(36 * q, 28 * q), (v) => {
    const k = 1 + 0.085 * (net(v.x, v.y, v.z) - 0.55);
    v.set(v.x * 0.0295 * k, v.y * 0.0365 * k, v.z * 0.0295 * k);
  });
  return paint(g, (x, y, z) => mix("#3a2110", "#b58a5c", Math.pow(net(x / 0.0295, y / 0.0365, z / 0.0295), 1.5)));
}

function mace(q: number) {
  // A lacy orange cage: flat blades leave the base, bulge out, then pull back in at the tip.
  const blade = (a: number, len: number, bulge: number, seed: number) =>
    tube(
      (t) => {
        const r = bulge * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.94)), 0.8);
        const twist = a + 0.5 * t + 0.14 * Math.sin(seed + t * 6);
        return v3(Math.cos(twist) * r, (t - 0.5) * len, Math.sin(twist) * r);
      },
      (t, b) => {
        const w = (0.0058 + 0.0034 * noise(t * 8, seed, 1)) * round(t, 0.05) * round(1 - t, 0.14);
        return w * Math.sqrt(Math.cos(b) ** 2 + 0.11 * Math.sin(b) ** 2);
      },
      (t, b) => mix("#8f300a", "#ea7a26", noise(t * 16, Math.cos(b) * 2 + seed, Math.sin(b) * 2) * 1.05),
      20 * q, 7 * q,
    );
  return combine([0, 0.72, 1.44, 2.16, 2.88, 3.6, 4.32, 5.04].map((a, i) => blade(a, 0.09 + (i % 3) * 0.008, 0.024 + (i % 2) * 0.007, i + 1)));
}

function dryMango(q: number) {
  // A dried, curled strip of mango with a darker strip of skin along one edge.
  const LEN = 0.068, W = 0.019;
  const g = shape(ball(30 * q, 24 * q), (v) => {
    const y = v.y;
    const edge = 1 + 0.24 * (noise(y * 5 + 2, Math.sign(v.x) * 3, 1) - 0.5);
    const crease = noise(v.x * 2.4, y * 9, 3) - 0.5;
    v.set(
      v.x * W * edge * Math.pow(Math.max(0, 1 - y * y), 0.1) + 0.012 * Math.sin(y * 2.6),
      y * LEN,
      v.z * 0.0048 * (1 + crease * 0.8) - 0.022 * y * y + 0.007 * Math.sin(y * 5 + v.x * 2.2) + 0.0065 * crease,
    );
  });
  return paint(g, (x, y, z) => {
    const line = noise(x * 130, y * 340, z * 60);
    const skin = smooth(clamp(((x - 0.012 * Math.sin((y / LEN) * 2.6)) / W - 0.62) / 0.26));
    return mix("#8f5f22", "#dca94f", line * 1.15).lerp(tmpB.set("#5e4418"), skin * 0.9);
  });
}

/** Pixel-level surface: scale is cycles per unit on each axis, bump is the relief it casts in the light. */
type Detail = { scale: [number, number, number]; amp: number; bump: number; ridge?: boolean };

export type SpiceKind = {
  key: string;
  /** Share of all pieces. Seeds are common, the big pieces are the accents. */
  share: number;
  /** Display size on the pouch. Seeds stay close to life size, big pieces are reduced so they don't crowd it. */
  size: number;
  rough: number;
  flat?: boolean;
  doubleSide?: boolean;
  detail?: Detail;
  build: (quality: number) => Geo;
};

export const SPICE_KINDS: SpiceKind[] = [
  { key: "cumin", share: 0.19, size: 0.9, rough: 0.7, detail: { scale: [420, 90, 420], amp: 0.22, bump: 0.0006 }, build: cumin },
  { key: "coriander", share: 0.16, size: 0.85, rough: 0.72, detail: { scale: [330, 330, 330], amp: 0.2, bump: 0.0008 }, build: coriander },
  { key: "pepper", share: 0.16, size: 0.85, rough: 0.46, detail: { scale: [430, 430, 430], amp: 0.45, bump: 0.0026, ridge: true }, build: pepper },
  { key: "clove", share: 0.11, size: 0.8, rough: 0.62, detail: { scale: [520, 520, 520], amp: 0.3, bump: 0.0011 }, build: clove },
  { key: "salt", share: 0.06, size: 0.75, rough: 0.16, flat: true, build: salt },
  { key: "cardamom", share: 0.05, size: 0.75, rough: 0.7, detail: { scale: [340, 120, 340], amp: 0.38, bump: 0.0016 }, build: cardamom },
  { key: "bay", share: 0.04, size: 0.62, rough: 0.6, doubleSide: true, detail: { scale: [300, 170, 300], amp: 0.14, bump: 0.0005 }, build: bay },
  { key: "chilli", share: 0.035, size: 0.58, rough: 0.38, detail: { scale: [38, 300, 300], amp: 0.2, bump: 0.0012 }, build: chilli },
  { key: "cinnamon", share: 0.035, size: 0.58, rough: 0.8, detail: { scale: [480, 480, 26], amp: 0.34, bump: 0.0015 }, build: cinnamon },
  { key: "turmeric", share: 0.035, size: 0.62, rough: 0.74, detail: { scale: [190, 260, 260], amp: 0.34, bump: 0.002, ridge: true }, build: turmeric },
  { key: "ginger", share: 0.025, size: 0.62, rough: 0.82, detail: { scale: [130, 300, 300], amp: 0.3, bump: 0.0021, ridge: true }, build: ginger },
  { key: "nutmeg", share: 0.025, size: 0.68, rough: 0.66, detail: { scale: [210, 110, 210], amp: 0.34, bump: 0.0024, ridge: true }, build: nutmeg },
  { key: "mace", share: 0.035, size: 0.68, rough: 0.55, detail: { scale: [300, 160, 300], amp: 0.28, bump: 0.0007 }, build: mace },
  { key: "mango", share: 0.035, size: 0.66, rough: 0.64, detail: { scale: [130, 420, 190], amp: 0.3, bump: 0.0014 }, build: dryMango },
];

const DETAIL_GLSL = /* glsl */ `
  varying vec3 vSpicePos;
  uniform vec3 uSpiceScale;
  uniform float uSpiceAmp;
  uniform float uSpiceBump;
  uniform float uSpiceRidge;
  float spiceHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float spiceNoise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(spiceHash(i), spiceHash(i + vec3(1, 0, 0)), f.x), mix(spiceHash(i + vec3(0, 1, 0)), spiceHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(spiceHash(i + vec3(0, 0, 1)), spiceHash(i + vec3(1, 0, 1)), f.x), mix(spiceHash(i + vec3(0, 1, 1)), spiceHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float spiceHeight(vec3 p) {
    float n = spiceNoise(p) * 0.62 + spiceNoise(p * 2.2 + 7.0) * 0.28 + spiceNoise(p * 4.7 + 3.0) * 0.1;
    return mix(n, 1.0 - abs(2.0 * n - 1.0), uSpiceRidge);
  }
`;

/** Standard lit material plus the per-spice wrinkles, bark and fibres. */
export function spiceMaterial(kind: SpiceKind, mobile = false) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: kind.rough,
    metalness: 0,
    flatShading: !!kind.flat,
    side: kind.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  const d = kind.detail;
  if (!d || mobile) return m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSpiceScale = { value: new THREE.Vector3(...d.scale) };
    sh.uniforms.uSpiceAmp = { value: d.amp };
    sh.uniforms.uSpiceBump = { value: d.bump };
    sh.uniforms.uSpiceRidge = { value: d.ridge ? 1 : 0 };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpicePos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpicePos = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + DETAIL_GLSL)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float spiceH = spiceHeight(vSpicePos * uSpiceScale);
        diffuseColor.rgb *= 1.0 + uSpiceAmp * (spiceH - 0.5) * 2.0;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
          float dhx = dFdx(spiceH), dhy = dFdy(spiceH);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
          float det = dot(dpx, r1);
          vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
          normal = normalize(abs(det) * normal - uSpiceBump * grad);
        }`,
      );
  };
  return m;
}
