"use client";
import * as THREE from "three";
import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { solution } from "@/lib/pouch-store";
import { SPICE_KINDS, spiceMaterial } from "./spice-geometry";

// The story, as shares of the section's scroll (solution.p runs 0 to 1):
// float, then pairs of spices hit each other, then all of them meet in the middle.
// That blast becomes a powder cloud, which turns into a vortex and pours into the pouch.
// Everything is a pure function of p, so scrolling back plays it in perfect reverse.
const HIT = 0.24;
const BOUNCE = 0.29;
const IMPACT = 0.4;

/** Natural powder colours for the cloud, and how big each whole piece looks next to the others. */
const LOOK: Record<string, { color: string; size: number }> = {
  turmeric: { color: "#f2ae1c", size: 0.9 },
  coriander: { color: "#b9a05c", size: 0.55 },
  chilli: { color: "#d42c12", size: 0.98 },
  mango: { color: "#e4bf66", size: 0.85 },
  salt: { color: "#f5f3ee", size: 0.3 },
  pepper: { color: "#4a3a30", size: 0.55 },
  cumin: { color: "#8a6a3e", size: 0.6 },
  cardamom: { color: "#4f3a2a", size: 0.8 },
  bay: { color: "#6f8036", size: 0.95 },
  ginger: { color: "#dcbf8c", size: 0.9 },
  nutmeg: { color: "#a8743f", size: 0.62 },
  clove: { color: "#6b3a1e", size: 0.85 },
  cinnamon: { color: "#b4682c", size: 0.98 },
  mace: { color: "#ee7d26", size: 0.85 },
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
/** A sharp rise and a slower fall around the moment `at`. */
const pulse = (p: number, at: number, rise: number, fall: number) =>
  p < at ? smooth(at - rise, at, p) : 1 - smooth(at, at + fall, p);

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POWDER_VERT = /* glsl */ `
  attribute vec4 aSeed;
  attribute vec3 aOrigin;
  attribute vec3 aColor;
  attribute vec3 aMeta; // size, opacity, kind: 0 powder, 1 smoke, 2 spark, 3 puff from a first hit
  uniform float uP, uTime, uScale, uVR;
  uniform vec2 uHalf;
  uniform vec3 uCentre, uVortex, uMouth, uMasala;
  varying vec3 vCol;
  varying float vA, vSoft;
  const float HIT = ${HIT.toFixed(3)}, BOUNCE = ${BOUNCE.toFixed(3)}, IMPACT = ${IMPACT.toFixed(3)};
  const float TAU = 6.28318;
  float easeOut3(float x) { x = clamp(x, 0.0, 1.0); return 1.0 - (1.0 - x) * (1.0 - x) * (1.0 - x); }
  void main() {
    float r1 = aSeed.x, r2 = aSeed.y, r3 = aSeed.z, r4 = aSeed.w;
    float kind = aMeta.z, size = aMeta.x, a = aMeta.y;
    float th = r1 * TAU, c = r2 * 2.0 - 1.0, s = sqrt(1.0 - c * c);
    vec3 dir = vec3(s * cos(th), c, s * sin(th));
    float R = 0.16 + pow(r3, 0.65) * 0.98;
    float age = uP - IMPACT;

    // Blast: fast at first, then it hangs in the air.
    float e = easeOut3(age / 0.085);
    vec3 blast = uCentre + dir * vec3(uHalf.x * 1.12, uHalf.y * 1.05, 2.8) * R * e;
    blast.y -= max(age, 0.0) * 0.9 * r4;

    // Tornado: the cloud pulls into a spinning cone with its tip in the pouch's mouth.
    // Grains spiral down it, the lowest first, and vanish into the pouch.
    float h0 = pow(r3, 0.7);
    float f = clamp((uP - (0.63 + h0 * 0.16 + r1 * 0.02)) / 0.055, 0.0, 1.0);
    float h = h0 * (1.0 - f * f);
    float arm = floor(r4 * 5.0) / 5.0 * TAU + (r1 - 0.5) * 1.25;
    float ang = arm + h * 8.0 + f * 9.0 + uTime * 1.5 + uP * 26.0;
    float rr = uVR * (0.03 + pow(h, 1.5)) * (0.72 + 0.4 * r2);
    vec3 cone = vec3(uMouth.x + cos(ang) * rr, mix(uMouth.y, uVortex.y, h) + sin(ang) * rr * 0.2, sin(ang) * rr * 0.8);
    vec3 pos = mix(blast, cone, smoothstep(0.46, 0.6, uP + (r4 - 0.5) * 0.03));

    a *= smoothstep(0.0, 0.004, age) * (1.0 - smoothstep(0.96, 1.0, f));
    size *= 1.0 - 0.5 * f;

    if (kind > 2.5 && age < 0.0) {
      // Small burst where two spices hit, drawn along behind them into the middle.
      pos = aOrigin + dir * 0.62 * R * easeOut3((uP - HIT) / 0.04);
      pos = mix(pos, uCentre, pow(clamp((uP - BOUNCE) / (IMPACT - BOUNCE), 0.0, 1.0), 3.0));
      a = aMeta.y * smoothstep(0.0, 0.003, uP - HIT);
    } else if (kind > 1.5 && kind < 2.5) {
      pos = uCentre + dir * vec3(uHalf.x, uHalf.y, 2.0) * R * 1.35 * easeOut3(age / 0.05);
      a = aMeta.y * smoothstep(0.0, 0.002, age) * (1.0 - smoothstep(0.0, 0.065, age));
    } else if (kind > 0.5 && kind < 1.5) {
      a *= 1.0 - smoothstep(0.58, 0.68, uP);
    }

    // Each spice's colour melts into the one masala colour, keeping some flecks of the original.
    vCol = mix(aColor, uMasala, smoothstep(0.52, 0.68, uP) * (0.45 + 0.5 * r2));
    vA = a;
    vSoft = kind > 0.5 && kind < 1.5 ? 0.0 : 0.15;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = a > 0.002 ? min(size * uScale / -mv.z, 320.0) : 0.0;
  }
`;
const POWDER_FRAG = /* glsl */ `
  varying vec3 vCol;
  varying float vA, vSoft;
  void main() {
    float m = 1.0 - smoothstep(vSoft, 1.0, length(gl_PointCoord - 0.5) * 2.0);
    if (m * vA < 0.004) discard;
    gl_FragColor = vec4(vCol, vA * m);
    #include <colorspace_fragment>
  }
`;

function glowTexture(ring: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  if (ring) {
    grd.addColorStop(0.72, "rgba(255,220,160,0)");
    grd.addColorStop(0.9, "rgba(255,226,170,.85)");
    grd.addColorStop(0.95, "rgba(255,200,120,.35)");
    grd.addColorStop(1, "rgba(255,190,110,0)");
  } else {
    grd.addColorStop(0, "rgba(255,250,235,1)");
    grd.addColorStop(0.16, "rgba(255,226,165,.85)");
    grd.addColorStop(0.45, "rgba(255,160,60,.24)");
    grd.addColorStop(1, "rgba(255,130,30,0)");
  }
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Piece = {
  kind: number; hero: boolean; pair: number; rests: boolean;
  fx: number; fy: number; z: number;
  sx: number; sy: number; mx: number; my: number; bx: number; by: number;
  scale: number; delay: number; axis: THREE.Vector3; spin: number; phase: number;
};
type Chunk = { dir: THREE.Vector3; r: number; size: number; axis: THREE.Vector3; spin: number; drop: number };

export function SpiceCollision({ mobile }: { mobile: boolean }) {
  const root = useRef<THREE.Group>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [near, setNear] = useState(false);
  const anchorEl = useRef<HTMLElement | null>(null);
  const { viewport, size, camera, gl } = useThree();

  useEffect(() => {
    const el = document.getElementById("solution");
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "200px" },
    );
    const nearObs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "600px" },
    );
    obs.observe(el);
    nearObs.observe(el);
    return () => {
      obs.disconnect();
      nearObs.disconnect();
    };
  }, []);
  const sys = useRef({
    next: 0,
    meshes: [] as (THREE.InstancedMesh | null)[],
    radius: [] as number[],
    pieces: [] as Piece[],
    chunks: [] as Chunk[],
    chunkMesh: null as THREE.InstancedMesh | null,
    points: null as THREE.Points | null,
    uniforms: null as Record<string, THREE.IUniform> | null,
    puffPair: [] as number[],
    flash: null as THREE.Mesh | null,
    rings: [] as THREE.Mesh[],
    sparks: [] as THREE.Mesh[],
    centre: new THREE.Vector3(),
    built: false,
    layoutKey: "",
    shaken: false,
    trash: [] as { dispose(): void }[],
  }).current;

  useEffect(
    () => () => {
      sys.trash.forEach((d) => d.dispose());
      sys.trash = [];
      root.current?.clear();
      Object.assign(sys, { next: 0, meshes: [], radius: [], pieces: [], chunks: [], chunkMesh: null, points: null, uniforms: null, flash: null, rings: [], sparks: [], built: false, layoutKey: "" });
      solution.active = false;
    },
    [sys],
  );

  /** One step of the build, so the page never stalls while it is being put together. */
  function buildStep(group: THREE.Group) {
    if (sys.next < SPICE_KINDS.length) {
      const i = sys.next++;
      const k = SPICE_KINDS[i];
      const geo = k.build(mobile ? 0.6 : 1);
      geo.computeBoundingSphere();
      const copies = Math.round((mobile ? 24 : 64) * k.share);
      const rnd = seeded(101 + i * 17);
      const material = spiceMaterial(k, mobile);
      const mesh = new THREE.InstancedMesh(geo, material, 1 + copies);
      mesh.frustumCulled = false;
      const c = new THREE.Color();
      for (let n = 0; n <= copies; n++) {
        sys.pieces.push({
          kind: i, hero: n === 0, pair: -1, rests: true,
          fx: rnd(), fy: rnd(), z: n === 0 ? 0 : (rnd() - 0.6) * 1.8,
          sx: 0, sy: 0, mx: 0, my: 0, bx: 0, by: 0,
          scale: n === 0 ? 1 : 0.34 + rnd() * 0.2,
          delay: rnd(),
          axis: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
          spin: 0.25 + rnd() * 0.5,
          phase: rnd() * 6.28,
        });
        const v = 0.88 + rnd() * 0.24;
        mesh.setColorAt(n, c.setRGB(v, v, v));
      }
      sys.meshes[i] = mesh;
      sys.radius[i] = geo.boundingSphere!.radius;
      sys.trash.push(geo, material, mesh);
      group.add(mesh);
      return;
    }

    // Powder cloud (optimized particle density for smooth 60fps).
    const total = mobile ? 4000 : 20000;
    const seed = new Float32Array(total * 4), origin = new Float32Array(total * 3), color = new Float32Array(total * 3), meta = new Float32Array(total * 3), posn = new Float32Array(total * 3);
    const rnd = seeded(7);
    const c = new THREE.Color();
    sys.puffPair = [];
    for (let i = 0; i < total; i++) {
      for (let n = 0; n < 4; n++) seed[i * 4 + n] = rnd();
      let k = SPICE_KINDS[Math.floor(rnd() * SPICE_KINDS.length)];
      // Salt is white and would read as confetti at its full share.
      if (k.key === "salt" && rnd() < 0.75) k = SPICE_KINDS[Math.floor(rnd() * SPICE_KINDS.length)];
      c.set(LOOK[k.key]?.color ?? "#b4682c");
      const roll = rnd();
      let kind = 0, s = 0.009 + rnd() * rnd() * 0.026, a = 0.9;
      if (roll < 0.03) {
        kind = 1;
        s = 0.45 + rnd() * 0.75;
        a = 0.035 + rnd() * 0.045;
      } else if (roll < 0.05) {
        kind = 2;
        s = 0.012 + rnd() * 0.02;
        a = 1;
        c.set(rnd() > 0.5 ? "#fff0c4" : "#ffc35a");
      } else if (roll < 0.17) {
        kind = 3;
        s = 0.008 + rnd() * 0.02;
      }
      color.set([c.r, c.g, c.b], i * 3);
      meta.set([s, a, kind], i * 3);
      if (kind === 3) sys.puffPair.push(i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(posn, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    geo.setAttribute("aOrigin", new THREE.BufferAttribute(origin, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
    geo.setAttribute("aMeta", new THREE.BufferAttribute(meta, 3));
    const uniforms = {
      uP: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 }, uVR: { value: 1 },
      uHalf: { value: new THREE.Vector2(1, 1) },
      uCentre: { value: new THREE.Vector3() }, uVortex: { value: new THREE.Vector3() }, uMouth: { value: new THREE.Vector3() },
      uMasala: { value: new THREE.Color("#c8741e") },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: POWDER_VERT, fragmentShader: POWDER_FRAG, uniforms, transparent: true, depthWrite: false });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 5;
    group.add(points);
    sys.points = points;
    sys.uniforms = uniforms;

    // Solid fragments thrown out by the blast.
    const perKind = mobile ? 10 : 24;
    const raw = new THREE.IcosahedronGeometry(1, 0);
    raw.scale(1, 0.72, 0.86);
    const chunkMat = new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true });
    const chunkMesh = new THREE.InstancedMesh(raw, chunkMat, perKind * SPICE_KINDS.length);
    chunkMesh.frustumCulled = false;
    const r2 = seeded(23);
    SPICE_KINDS.forEach((k, ki) => {
      for (let n = 0; n < perKind; n++) {
        const th = r2() * 6.283, cy = r2() * 2 - 1, sn = Math.sqrt(1 - cy * cy);
        sys.chunks.push({
          dir: new THREE.Vector3(sn * Math.cos(th), cy, sn * Math.sin(th)),
          r: 0.3 + r2() * 0.85, size: 0.009 + r2() * r2() * 0.03,
          axis: new THREE.Vector3(r2() - 0.5, r2() - 0.5, r2() - 0.5).normalize(),
          spin: 6 + r2() * 16, drop: 0.5 + r2() * 1.8,
        });
        chunkMesh.setColorAt(ki * perKind + n, c.set(LOOK[k.key]?.color ?? "#b4682c").multiplyScalar(0.55 + r2() * 0.35));
      }
    });
    group.add(chunkMesh);
    sys.chunkMesh = chunkMesh;

    // Light of the impacts.
    const glow = glowTexture(false), ringTex = glowTexture(true);
    const plane = new THREE.PlaneGeometry(1, 1);
    const addGlow = (tex: THREE.Texture, order: number) => {
      const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.renderOrder = order;
      m.frustumCulled = false;
      group.add(m);
      sys.trash.push(m.material as THREE.Material);
      return m;
    };
    sys.flash = addGlow(glow, 8);
    sys.rings = [addGlow(ringTex, 7), addGlow(ringTex, 7)];
    sys.sparks = Array.from({ length: 7 }, () => addGlow(glow, 6));
    sys.trash.push(geo, mat, raw, chunkMat, chunkMesh, glow, ringTex, plane);
    sys.built = true;
  }

  /** Reads where the DOM wants everything: the spice slots, and the pouch's mouth. */
  function layout(section: HTMLElement) {
    const W = viewport.width, H = viewport.height;
    const wx = (px: number) => (px / size.width - 0.5) * W;
    const wy = (py: number) => -(py / size.height - 0.5) * H;
    const unit = H / size.height;
    const narrow = size.width < 768;
    const heroes: Piece[] = [];
    const taken: { x: number; y: number }[] = [];
    const slots = [...section.querySelectorAll<HTMLElement>("[data-spice-slot]")].map((el) => ({
      x: el.offsetLeft + el.offsetWidth / 2,
      y: el.offsetTop + el.offsetWidth / 2,
      w: el.offsetWidth,
    }));
    for (const p of sys.pieces) {
      const key = SPICE_KINDS[p.kind].key;
      if (p.hero) {
        const slot = section.querySelector<HTMLElement>(`[data-spice-slot="${key}"]`);
        if (!slot) continue;
        const w = slot.offsetWidth;
        p.sx = wx(slot.offsetLeft + w / 2);
        p.sy = wy(slot.offsetTop + w / 2);
        p.scale = ((w * unit * 0.5) * (LOOK[key]?.size ?? 1)) / sys.radius[p.kind];
        p.pair = -1;
        heroes.push(p);
      } else {
        // Smaller copies drift everywhere except across the headline, the big spices and their names.
        let fx = 0, fy = 0, placed = false;
        for (let tryN = 0; tryN < 60 && !placed; tryN++) {
          fx = ((p.fx + tryN * 0.7548776662) % 1) * 0.96 + 0.02;
          fy = ((p.fy + tryN * 0.5698402910) % 1) * (narrow ? 0.76 : 0.83) + 0.13;
          const px = fx * size.width, py = fy * size.height;
          const inHeadline = Math.abs(fx - 0.5) < (narrow ? 0.5 : 0.33) && Math.abs(fy - 0.5) < (narrow ? 0.19 : 0.24);
          const onSpice = slots.some((r) => Math.abs(px - r.x) < r.w * 0.95 && py > r.y - r.w * 0.78 && py < r.y + r.w * 1.2);
          const crowded = taken.some((t) => Math.hypot(px - t.x, py - t.y) < (narrow ? 34 : 56));
          placed = !inHeadline && !onSpice && !crowded;
        }
        if (placed) taken.push({ x: fx * size.width, y: fy * size.height });
        p.sx = (fx - 0.5) * W;
        p.sy = (0.5 - fy) * H;
        const unitScale = (Math.min(W * 0.2, H * 0.14) * 0.5 * (LOOK[key]?.size ?? 1)) / sys.radius[p.kind];
        // No free spot left: this copy sits out the calm opening and only appears for the rush.
        p.rests = placed;
        p.mx = unitScale * (0.34 + p.delay * 0.2);
      }
    }
    // Neighbours pair off, and each pair crashes somewhere between them, a little towards the middle.
    const centre = sys.centre.set(0, H * 0.02, 0);
    let pair = 0;
    const hits: THREE.Vector3[] = [];
    for (const a of heroes) {
      if (a.pair >= 0) continue;
      let best: Piece | null = null, bestD = Infinity;
      for (const b of heroes) {
        if (b === a || b.pair >= 0) continue;
        const d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
        if (d < bestD) {
          bestD = d;
          best = b;
        }
      }
      if (!best) break;
      const mx = (a.sx + best.sx) / 2 * 0.74, my = (a.sy + best.sy) / 2 * 0.74;
      const nx = (a.sx - best.sx) / (bestD || 1), ny = (a.sy - best.sy) / (bestD || 1);
      const away = Math.min(W, H) * 0.09;
      for (const [p, side] of [[a, 1], [best, -1]] as const) {
        p.pair = pair;
        p.mx = mx + nx * side * 0.05;
        p.my = my + ny * side * 0.05;
        p.bx = mx + (nx * side - ny * 0.4) * away;
        p.by = my + (ny * side + nx * 0.4) * away;
      }
      hits.push(new THREE.Vector3(mx, my, 0));
      pair++;
    }
    sys.sparks.forEach((m, i) => hits[i] && m.position.copy(hits[i]));

    const u = sys.uniforms!;
    const origin = sys.points!.geometry.attributes.aOrigin as THREE.BufferAttribute;
    sys.puffPair.forEach((idx, n) => {
      const h = hits[n % Math.max(1, hits.length)];
      if (h) origin.setXYZ(idx, h.x, h.y, 0);
    });
    origin.needsUpdate = true;

    const buf = gl.getDrawingBufferSize(new THREE.Vector2());
    u.uScale.value = buf.y / 2 / Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    (u.uHalf.value as THREE.Vector2).set(W / 2, H / 2);
    (u.uCentre.value as THREE.Vector3).copy(centre);
    (u.uVortex.value as THREE.Vector3).set(0, H * (narrow ? 0.34 : 0.4), 0);
    u.uVR.value = Math.min(W * 0.46, H * 0.34);
  }

  const m = useRef(new THREE.Matrix4()).current;
  const q = useRef(new THREE.Quaternion()).current;
  const pos = useRef(new THREE.Vector3()).current;
  const scl = useRef(new THREE.Vector3()).current;
  const counters = useRef(new Int32Array(SPICE_KINDS.length)).current;

  useFrame((state) => {
    const group = root.current;
    if (!group) return;

    if (!sys.built) {
      if (near) buildStep(group);
      group.visible = false;
      return;
    }

    if (!onScreen) {
      if (solution.active) solution.active = false;
      group.visible = false;
      if (sys.shaken) {
        camera.position.x = camera.position.y = 0;
        sys.shaken = false;
      }
      return;
    }

    const section = document.getElementById("solution");
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const inView = rect.bottom > -40 && rect.top < vh + 40;
    solution.active = inView;
    group.visible = inView;
    if (!inView) {
      if (sys.shaken) {
        camera.position.x = camera.position.y = 0;
        sys.shaken = false;
      }
      return;
    }

    const key = `${size.width}x${size.height}`;
    if (key !== sys.layoutKey) {
      sys.layoutKey = key;
      layout(section);
    }

    const p = solution.p;
    const t = state.clock.elapsedTime;
    const H = viewport.height, W = viewport.width;
    group.position.y = (-rect.top / size.height) * H;
    const age = p - IMPACT;
    const c = sys.centre;

    // ---- whole spices ----
    const whole = age < 0.002;
    counters.fill(0);
    sys.meshes.forEach((mesh) => mesh && (mesh.visible = whole));
    if (whole) {
      for (const pc of sys.pieces) {
        const mesh = sys.meshes[pc.kind]!;
        const idx = counters[pc.kind]++;
        const drift = 1 - smooth(0.06, 0.16, p);
        const dx = Math.sin(t * 0.6 + pc.phase) * 0.05 * drift;
        const dy = Math.cos(t * 0.8 + pc.phase * 1.3) * 0.06 * drift;
        let x: number, y: number, z = pc.z, kick = 0, s: number;
        if (pc.hero) {
          const start = 0.09 + pc.delay * 0.03;
          if (p < HIT) {
            const a = Math.pow(clamp01((p - start) / (HIT - start)), 2.4);
            x = pc.sx + (pc.mx - pc.sx) * a;
            y = pc.sy + (pc.my - pc.sy) * a;
            z = Math.sin(a * Math.PI) * 0.5;
          } else if (p < BOUNCE) {
            const a = easeOut((p - HIT) / (BOUNCE - HIT));
            x = pc.mx + (pc.bx - pc.mx) * a;
            y = pc.my + (pc.by - pc.my) * a;
            kick = a * 7;
          } else {
            const a = Math.pow(clamp01((p - BOUNCE) / (IMPACT - BOUNCE)), 3);
            const ang = a * a * 1.9;
            const rx = (pc.bx - c.x) * (1 - a), ry = (pc.by - c.y) * (1 - a);
            x = c.x + rx * Math.cos(ang) - ry * Math.sin(ang);
            y = c.y + rx * Math.sin(ang) + ry * Math.cos(ang);
            z = Math.sin(a * Math.PI) * 1.4;
            kick = 7 + a * 16;
          }
          s = pc.scale * (1 + 0.14 * smooth(0, HIT, p));
        } else {
          const start = 0.12 + pc.delay * 0.16;
          const a = Math.pow(clamp01((p - start) / (IMPACT - start)), 2.6);
          const ang = a * a * 2.4;
          const rx = (pc.sx - c.x) * (1 - a), ry = (pc.sy - c.y) * (1 - a);
          x = c.x + rx * Math.cos(ang) - ry * Math.sin(ang);
          y = c.y + rx * Math.sin(ang) + ry * Math.cos(ang);
          z = pc.z * (1 - a) + Math.sin(a * Math.PI) * 0.9;
          kick = a * 26;
          s = pc.rests ? pc.mx : pc.mx * smooth(0.15, 0.24, p);
        }
        q.setFromAxisAngle(pc.axis, t * pc.spin + pc.phase + kick);
        m.compose(pos.set(x + dx, y + dy, z), q, scl.setScalar(s));
        mesh.setMatrixAt(idx, m);
      }
      sys.meshes.forEach((mesh) => mesh && (mesh.instanceMatrix.needsUpdate = true));
    }

    // ---- flying fragments ----
    const chunks = sys.chunkMesh!;
    chunks.visible = age > 0 && age < 0.17;
    if (chunks.visible) {
      const e = easeOut(age / 0.085);
      sys.chunks.forEach((ch, i) => {
        pos.set(
          c.x + ch.dir.x * (W / 2) * 1.05 * ch.r * e,
          c.y + ch.dir.y * (H / 2) * 1.05 * ch.r * e - age * age * 60 * ch.drop,
          ch.dir.z * 2.6 * ch.r * e,
        );
        q.setFromAxisAngle(ch.axis, age * ch.spin * 6 + t);
        m.compose(pos, q, scl.setScalar(ch.size * (1 - smooth(0.07, 0.17, age))));
        chunks.setMatrixAt(i, m);
      });
      chunks.instanceMatrix.needsUpdate = true;
    }

    // ---- powder ----
    const u = sys.uniforms!;
    u.uP.value = p;
    u.uTime.value = t;
    if (p > 0.45 && p < 0.95) {
      if (!anchorEl.current) anchorEl.current = section.querySelector<HTMLElement>('[data-pouch-anchor="solution"]');
      const anchor = anchorEl.current;
      if (anchor) {
        const a = anchor.getBoundingClientRect();
        (u.uMouth.value as THREE.Vector3).set(
          ((a.left + a.width / 2 - rect.left) / size.width - 0.5) * W,
          -((a.top + a.height * 0.05 - rect.top) / size.height - 0.5) * H,
          0,
        );
      }
    }
    sys.points!.visible = p > HIT && p < 0.9;

    // ---- light and shake ----
    const flashOn = pulse(p, IMPACT, 0.012, 0.05);
    const flash = sys.flash!;
    flash.visible = flashOn > 0.002;
    flash.position.set(c.x, c.y, 0);
    flash.scale.setScalar(Math.max(W, H) * (1.1 + flashOn * 0.5));
    (flash.material as THREE.MeshBasicMaterial).opacity = flashOn * 0.92;
    sys.rings.forEach((ring, i) => {
      const a = clamp01((age - i * 0.012) / 0.07);
      ring.visible = a > 0 && a < 1;
      ring.position.set(c.x, c.y, 0);
      ring.scale.setScalar(Math.max(W, H) * 1.5 * easeOut(a));
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - a) * (i ? 0.45 : 0.8);
    });
    const spark = pulse(p, HIT, 0.006, 0.03);
    sys.sparks.forEach((s) => {
      s.visible = spark > 0.002;
      s.scale.setScalar(Math.min(W, H) * (0.14 + spark * 0.2));
      (s.material as THREE.MeshBasicMaterial).opacity = spark * 0.5;
    });

    const shake = 0.11 * pulse(p, HIT, 0.004, 0.02) + 0.26 * pulse(p, IMPACT, 0.006, 0.045);
    if (shake > 0.001) {
      camera.position.x = Math.sin(t * 53) * shake;
      camera.position.y = Math.cos(t * 61) * shake;
      sys.shaken = true;
    } else if (sys.shaken) {
      camera.position.x = camera.position.y = 0;
      sys.shaken = false;
    }
  });

  return <group ref={root} />;
}
