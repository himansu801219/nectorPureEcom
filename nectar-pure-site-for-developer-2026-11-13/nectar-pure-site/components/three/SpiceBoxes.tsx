"use client";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { boxes } from "@/lib/pouch-store";
import { problem } from "@/content/site-copy";
import { BOX_DEFS, buildBox, type BoxDef, type SpiceBox } from "./spice-box-model";

/** Pitch of each jar, so the mouth and the spice inside are visible as in a photo taken from above. */
const TILT = 0.3;
/** Jar height as a share of its DOM slot: the same framing as the still images. */
const JAR_FILL = 0.9;
/** Depth of each jar (world units), so nearer jars overlap further ones. */
const ROW_Z = [-0.56, -0.62, -0.58, -0.46, -0.34, -0.38, -0.32, -0.2, -0.08, -0.04];

const DUST_VERT = /* glsl */ `
  attribute vec4 iPos;
  attribute vec4 iCol;
  varying vec2 vUv;
  varying vec4 vCol;
  void main() {
    vUv = uv;
    vCol = iCol;
    vec4 mv = viewMatrix * vec4(iPos.xyz, 1.0);
    mv.xy += position.xy * iPos.w;
    gl_Position = projectionMatrix * mv;
  }
`;
const DUST_FRAG = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec4 vCol;
  void main() {
    gl_FragColor = vec4(vCol.rgb, vCol.a * texture2D(map, vUv).a);
    #include <colorspace_fragment>
  }
`;

/** Airborne powder: soft, lumpy puffs that hang in the air, drift, spread and thin out. */
function makeDust(max: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  // A thin haze scattered with thousands of fine grains, so it reads as powder and not as smoke.
  const haze = g.createRadialGradient(64, 64, 0, 64, 64, 60);
  haze.addColorStop(0, "rgba(255,255,255,.2)");
  haze.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = haze;
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) {
    const a = Math.random() * 6.283;
    const r = Math.pow(Math.random(), 0.75) * 58;
    g.fillStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.5})`;
    g.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.setAttribute("position", quad.attributes.position);
  geo.setAttribute("uv", quad.attributes.uv);
  geo.setIndex(quad.index);
  const iPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const iCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("iPos", iPos);
  geo.setAttribute("iCol", iCol);
  geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: { map: { value: tex } },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;

  type P = { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; grow: number; a: number; col: THREE.Color; seed: number; fall: number; drag: number };
  const pool: P[] = [];
  let next = 0;
  return {
    mesh,
    spawn(p: Omit<P, "age">) {
      if (pool.length < max) pool.push({ ...p, age: 0 });
      else {
        pool[next] = { ...p, age: 0 };
        next = (next + 1) % max;
      }
    },
    step(dt: number, t: number, scale: number) {
      let n = 0;
      for (const p of pool) {
        p.age += dt;
        if (p.age >= p.life) continue;
        // Fine powder loses its speed quickly and hangs on the air; coarser grains drop.
        const drag = Math.exp(-p.drag * dt);
        p.vx = p.vx * drag + Math.sin(p.y * 3.1 / scale + t * 1.2 + p.seed) * 0.34 * scale * dt;
        p.vy = p.vy * drag - p.fall * scale * dt;
        p.vz = p.vz * drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const k = p.age / p.life;
        const alpha = p.a * Math.min(1, p.age / 0.12) * Math.pow(1 - k, 1.5);
        iPos.setXYZW(n, p.x, p.y, p.z, p.size + p.grow * Math.sqrt(k));
        iCol.setXYZW(n, p.col.r, p.col.g, p.col.b, alpha);
        n++;
      }
      geo.instanceCount = n;
      iPos.needsUpdate = true;
      iCol.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
      quad.dispose();
    },
  };
}

type Jar = {
  def: BoxDef;
  box: SpiceBox;
  el: HTMLElement;
  col: THREE.Color;
  z: number;
  yaw: number;
  hit: number;
  energy: number;
  slosh: number;
  sloshV: number;
  prevDx: number;
  emit: number;
  spilt: number;
  baseHeight: number;
};

/**
 * The ten dabbas of the "ten to one" section. The DOM slots ([data-jar]) stay in
 * charge of layout and the scroll timeline; each frame the 3D jars follow them,
 * adding the shake, the moving contents and the powder.
 */
export function SpiceBoxes({ mobile }: { mobile: boolean }) {
  const root = useRef<THREE.Group>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const { size, viewport } = useThree();
  const jars = useRef<Jar[]>([]);
  const dust = useRef<ReturnType<typeof makeDust> | null>(null);
  const nextRattle = useRef(0);
  const tmp = useMemo(() => ({ mouth: new THREE.Vector3(), up: new THREE.Vector3() }), []);

  // Observe viewport intersection so off-screen sections do zero DOM calculations
  useEffect(() => {
    const el = document.getElementById("problem");
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.isIntersecting);
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "250px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Build only when the section is close, so the page's first load isn't slowed.
  useEffect(() => {
    if (!near || !root.current) return;
    const group = root.current;
    const css = getComputedStyle(document.body).getPropertyValue("--font-outfit").trim();
    const font = `${css ? css + ", " : ""}system-ui, sans-serif`;
    const built: Jar[] = [];
    const listeners: (() => void)[] = [];
    problem.jars.forEach((text, i) => {
      const def = BOX_DEFS.find((d) => d.slug === text.slug);
      const el = document.querySelector<HTMLElement>(`[data-jar="${text.slug}"]`);
      if (!def || !el) return;
      const box = buildBox(def, text, { quality: mobile ? 0.5 : 1, font });
      group.add(box.group);
      built.push({
        def, box, el,
        col: new THREE.Color(def.dust),
        z: ROW_Z[i] ?? -0.3,
        yaw: (((i * 37) % 7) / 6 - 0.5) * 0.2,
        hit: 0, energy: 0, slosh: 0, sloshV: 0, prevDx: 0, emit: 0, spilt: 0,
        baseHeight: el.offsetHeight || 150,
      });
      // Touching a jar shakes it.
      const j = built[built.length - 1];
      const shake = () => {
        j.hit = 1;
      };
      el.addEventListener("pointerenter", shake);
      el.addEventListener("pointerdown", shake);
      listeners.push(() => {
        el.removeEventListener("pointerenter", shake);
        el.removeEventListener("pointerdown", shake);
      });
    });
    jars.current = built;
    const d = makeDust(mobile ? 120 : 320);
    dust.current = d;
    group.add(d.mesh);
    document.fonts?.load(`800 40px ${font}`).then(() => built.forEach((j) => j.box.redrawLabel(font))).catch(() => {});
    return () => {
      listeners.forEach((off) => off());
      built.forEach((j) => {
        group.remove(j.box.group);
        j.box.dispose();
      });
      group.remove(d.mesh);
      d.dispose();
      jars.current = [];
      dust.current = null;
    };
  }, [near, mobile]);

  useFrame((state, delta) => {
    if (!onScreen) {
      if (boxes.active) boxes.active = false;
      if (root.current && root.current.visible) root.current.visible = false;
      return;
    }
    const section = document.getElementById("problem");
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const inView = rect.bottom > -40 && rect.top < vh + 40;
    boxes.active = inView;
    const group = root.current;
    if (!group) return;
    group.visible = inView;
    if (!inView) return;

    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const perPx = viewport.height / size.height;

    // While nobody is scrolling, a jar gets knocked now and then.
    if (boxes.level < 0.08 && rect.top < vh * 0.5 && t > nextRattle.current && jars.current.length) {
      jars.current[Math.floor(Math.random() * jars.current.length)].hit = 0.8;
      nextRattle.current = t + 1.3 + Math.random() * 1.7;
    }

    // Measure parent stage bounding client rect once per frame instead of 10 times in loop
    const stage = jars.current[0]?.el.parentElement?.getBoundingClientRect();
    const stageMidX = stage ? stage.left + stage.width / 2 : 0;

    jars.current.forEach((j, i) => {
      const op = j.el.style.opacity;
      const opacity = j.el.style.visibility === "hidden" ? 0 : (op !== "" ? parseFloat(op) : 1);
      const tf = j.el.style.transform;
      const matrix = new DOMMatrixReadOnly(tf && tf !== "none" ? tf : undefined);
      const scale = Math.hypot(matrix.a, matrix.b) || 1;
      const g = j.box.group;
      g.visible = opacity > 0.02 && scale > 0.08;
      if (!g.visible) return;

      const r = j.el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const height = j.baseHeight * JAR_FILL * scale * perPx;
      g.position.set((cx / size.width - 0.5) * viewport.width, -(cy / size.height - 0.5) * viewport.height, j.z);
      g.scale.setScalar(height);
      g.rotation.set(TILT, j.yaw, 0);

      // ---- shake ----
      const flight = THREE.MathUtils.clamp((1 - scale) * 1.05, 0, 1);
      j.hit *= Math.exp(-2.6 * dt);
      const pulse = 0.5 + 0.5 * Math.max(0, Math.sin(t * 3.1 + i * 1.7));
      const drive = Math.max(boxes.level * pulse * 0.85, j.hit) + flight * 0.5;
      const f1 = 13 + (i % 4) * 1.3, f2 = 19 + (i % 3) * 2.1;
      const dx = drive * 0.032 * (0.72 * Math.sin(t * f1 + i) + 0.28 * Math.sin(t * f2 + i * 2.1));
      const dy = drive * 0.016 * Math.abs(Math.sin(t * f1 * 0.92 + i * 1.3));
      const lean = drive * 0.09 * Math.sin(t * f1 * 0.83 + i * 1.3 + 0.5);

      // Poured towards the pouch as it flies in.
      const toward = Math.sign(stageMidX - cx) || 1;
      const tip = -toward * THREE.MathUtils.smoothstep(flight, 0.04, 0.5) * 1.15;
      j.box.body.position.set(dx, dy, 0);
      j.box.body.rotation.z = tip + lean;

      // ---- contents: a spring that lags the jar, so the load swings against each jolt ----
      const vx = (dx - j.prevDx) / Math.max(dt, 1e-3);
      j.prevDx = dx;
      j.sloshV += ((-vx * 0.42 - j.slosh) * 120 - j.sloshV * 11) * dt;
      j.slosh = THREE.MathUtils.clamp(j.slosh + j.sloshV * dt, -0.17, 0.17);
      j.energy += (Math.min(1, drive) - j.energy) * Math.min(1, dt * 11);
      // A tipped jar's surface stays level with the world.
      const level = -Math.tan(THREE.MathUtils.clamp(tip + lean, -0.75, 0.75));
      j.box.update(j.slosh + level, j.slosh * 0.35 * Math.sin(t * 2 + i), j.energy, t, dt);

      // ---- powder ----
      const powder = j.def.kind === "powder";
      const shakeRate = Math.pow(Math.max(0, drive - 0.16), 1.3) * (powder ? 42 : 9);
      const pourRate = flight * (1 - flight) * 4 * (powder ? 62 : 14);
      j.emit += (shakeRate + pourRate) * (mobile ? 0.45 : 1) * dt;
      j.spilt = Math.min(0.85, j.spilt + shakeRate * dt * 0.0052);
      const d = dust.current;
      if (d && j.emit >= 1) {
        tmp.mouth.set(0, 0.46, 0);
        j.box.body.localToWorld(tmp.mouth);
        tmp.up.set(0, 1, 0).transformDirection(j.box.body.matrixWorld);
        while (j.emit >= 1) {
          j.emit -= 1;
          const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * 0.28 * height;
          const speed = height * (0.3 + Math.random() * 0.75);
          const px = tmp.mouth.x + Math.cos(a) * rr, pz = tmp.mouth.z + Math.sin(a) * rr * 0.5;
          const ux = tmp.up.x * speed, uy = tmp.up.y * speed;
          d.spawn({
            x: px, y: tmp.mouth.y, z: pz,
            vx: ux + (Math.random() - 0.5) * height * 0.5,
            vy: uy + (Math.random() - 0.3) * height * 0.2,
            vz: (Math.random() - 0.5) * height * 0.3,
            life: 0.8 + Math.random() * 1.2,
            size: height * (0.08 + Math.random() * 0.12),
            grow: height * (0.18 + Math.random() * 0.3),
            a: (powder ? 0.72 : 0.3) * (0.5 + Math.random() * 0.6),
            col: j.col,
            seed: Math.random() * 6.283,
            fall: 0.1,
            drag: 3.2,
          });
          // Coarser grains thrown out with it, which arc over the rim and fall.
          d.spawn({
            x: px, y: tmp.mouth.y, z: pz,
            vx: ux * 0.7 + (Math.random() - 0.5) * height * 1.1,
            vy: uy * 1.1 + Math.random() * height * 0.5,
            vz: (Math.random() - 0.5) * height * 0.5,
            life: 0.55 + Math.random() * 0.6,
            size: height * (0.007 + Math.random() * 0.012),
            grow: 0,
            a: 0.95,
            col: j.col,
            seed: Math.random() * 6.283,
            fall: 2.3,
            drag: 0.9,
          });
        }
      }

      const fade = THREE.MathUtils.clamp(1 - flight * 2.4, 0, 1);
      j.box.shadowMat.opacity = fade;
      j.box.dustMat.opacity = j.spilt * fade;
    });

    dust.current?.step(dt, t, perPx * (jars.current[0]?.el.offsetHeight ?? 150));
  });

  return <group ref={root} />;
}
