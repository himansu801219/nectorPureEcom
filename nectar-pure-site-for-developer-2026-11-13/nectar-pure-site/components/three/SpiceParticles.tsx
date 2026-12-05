"use client";
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { SPICE_KINDS, spiceMaterial } from "./spice-geometry";

export type ParticleAnim = { burst: number; particles: number };

const rad = THREE.MathUtils.degToRad;

// Three crossing orbits. Each front arc crosses the top seal or the food photo,
// so the logo in the upper half of the pouch stays clear as pieces pass in front.
const band = (share: number, cy: number, tilt: number, roll: number, speed: number, rMin: number, rMax: number) => ({
  share, cy, speed, rMin, rMax,
  sinT: Math.sin(rad(tilt)), cosT: Math.cos(rad(tilt)),
  sinR: Math.sin(rad(roll)), cosR: Math.cos(rad(roll)),
});
const BANDS = [
  band(0.33, 0.33, -10, -9, 0.24, 0.46, 0.6),
  band(0.4, 0, 17, 11, -0.18, 0.5, 0.66),
  band(0.27, -0.33, 9, -6, 0.21, 0.44, 0.58),
];

type P = {
  band: (typeof BANDS)[number];
  r: number; theta: number; y: number; phase: number;
  spinAxis: THREE.Vector3; spin: number; delay: number; startX: number; scale: number; order: number;
};

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Real single spices around the pouch: one seed, clove, quill or leaf per piece,
 * repeated and mixed (positions are in pouch units: the parent group follows the
 * pouch's position and scale). They orbit in the hero, burst out of the torn top
 * in the ingredient section, then settle back into their orbits.
 */
export function SpiceParticles({ count, mobile, anim }: { count: number; mobile: boolean; anim: ParticleAnim }) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);

  const sets = useMemo(() => {
    let order = 0;
    return SPICE_KINDS.map((k, ki) => {
      const n = Math.max(1, Math.round(count * k.share));
      const ps: P[] = Array.from({ length: n }, (_, i) => {
        const rnd = (s: number) => {
          const x = Math.sin((ki * 1000 + i) * 12.9898 + s * 78.233) * 43758.5453;
          return x - Math.floor(x);
        };
        const pick = rnd(14);
        const orbit = pick < BANDS[0].share ? BANDS[0] : pick < BANDS[0].share + BANDS[1].share ? BANDS[1] : BANDS[2];
        return {
          band: orbit,
          // Tighter on phones, where the pouch nearly fills the width of the screen.
          r: (orbit.rMin + rnd(1) * (orbit.rMax - orbit.rMin)) * (mobile ? 0.82 : 1),
          theta: rnd(2) * Math.PI * 2,
          y: (rnd(5) - 0.5) * 0.1,
          phase: rnd(6) * Math.PI * 2,
          spinAxis: new THREE.Vector3(rnd(7) - 0.5, rnd(8) - 0.5, rnd(9) - 0.5).normalize(),
          spin: 0.35 + rnd(10) * 0.8,
          delay: rnd(11) * 0.35,
          startX: (rnd(12) - 0.5) * 0.5,
          scale: (0.85 + rnd(13) * 0.3) * k.size * (mobile ? 1.12 : 1),
          order: (order++ * 0.6180339887) % 1, // golden-ratio spread so any share still looks mixed
        };
      });
      const geometry = k.build(mobile ? 0.5 : 0.75);
      const material = spiceMaterial(k, mobile);
      return { ps, geometry, material };
    });
  }, [count, mobile]);

  useEffect(
    () => () =>
      sets.forEach((s) => {
        s.geometry.dispose();
        s.material.dispose();
      }),
    [sets],
  );

  // Natural variation: no two grains are exactly the same shade.
  useEffect(() => {
    const c = new THREE.Color();
    sets.forEach((set, si) => {
      const mesh = refs.current[si];
      if (!mesh) return;
      set.ps.forEach((pt, i) => {
        const v = 0.84 + ((pt.phase * 7.3) % 1) * 0.3;
        mesh.setColorAt(i, c.setRGB(v, v * (0.97 + (pt.spin % 0.06)), v * 0.96));
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [sets]);

  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const burst = anim.burst;
    // The burst section shows a smaller pouch, so it stops at the same density as the hero.
    const show = Math.max(anim.particles, burst * 0.6);
    sets.forEach((set, si) => {
      const mesh = refs.current[si];
      if (!mesh) return;
      mesh.visible = show > 0.001;
      if (!mesh.visible) return;
      set.ps.forEach((pt, i) => {
        const b = pt.band;
        const theta = pt.theta + t * b.speed;
        const fx = Math.cos(theta) * pt.r;
        const fz = Math.sin(theta) * pt.r;
        const fy = pt.y + Math.sin(t * 0.7 + pt.phase) * 0.018;
        // Tilt, then lean, the flat circle into this band's orbit.
        const ty = fy * b.cosT - fz * b.sinT;
        const oz = fy * b.sinT + fz * b.cosT;
        const ox = fx * b.cosR - ty * b.sinR;
        const oy = fx * b.sinR + ty * b.cosR + b.cy;
        let x = ox, y = oy, z = oz;
        if (burst > 0.001 && burst < 0.999) {
          // Fly out of the torn top along an arc, staggered per particle.
          const k = easeOutExpo(THREE.MathUtils.clamp((burst - pt.delay) / (1 - pt.delay), 0, 1));
          x = THREE.MathUtils.lerp(pt.startX, ox, k);
          y = THREE.MathUtils.lerp(0.47, oy, k) + Math.sin(k * Math.PI) * 0.35;
          z = THREE.MathUtils.lerp(0, oz, k);
        }
        const visible = pt.order < show ? 1 : 0;
        p.set(x, y, z);
        q.setFromAxisAngle(pt.spinAxis, t * pt.spin + pt.phase);
        s.setScalar(pt.scale * visible);
        m.compose(p, q, s);
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <group>
      {sets.map((set, i) => (
        <instancedMesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          args={[set.geometry, set.material, set.ps.length]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
