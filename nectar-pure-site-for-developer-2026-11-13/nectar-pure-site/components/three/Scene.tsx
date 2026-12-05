"use client";
import * as THREE from "three";
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { PouchModel, type PouchAnim } from "./PouchModel";
import { SpiceParticles, type ParticleAnim } from "./SpiceParticles";
import { SpiceBoxes } from "./SpiceBoxes";
import { SpiceCollision } from "./SpiceCollision";
import { anchors, boxes, pointer, solution, wake, type AnchorState } from "@/lib/pouch-store";
import { hero } from "@/content/site-copy";

const damp = THREE.MathUtils.damp;
const TAU = Math.PI * 2;

/** Soft floor shadow, drawn once to a canvas (cheaper than a live shadow pass). */
function useShadowTexture() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(10,30,16,0.55)");
    grd.addColorStop(0.55, "rgba(10,30,16,0.18)");
    grd.addColorStop(1, "rgba(10,30,16,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/**
 * Frame-rate guard for phones and weak laptops. While the scene is animating it
 * measures the real frame rate. If it stays below 30 fps it first drops the
 * render resolution to 1x; if it is still below 24 fps after that, the 3D is
 * switched off and the static pouch photo takes over, so the phone never janks
 * or heats up for the rest of the visit.
 */
function FrameGuard({ onFail }: { onFail: () => void }) {
  const { setDpr, gl } = useThree();
  const s = useRef({ frames: 0, time: 0, warm: 0, lowered: 0 }).current;
  useFrame((_, delta) => {
    // Ignore the first second (shader compiling) and long gaps (tab switch, loop asleep).
    if (s.warm < 1.2) {
      s.warm += delta;
      return;
    }
    if (delta > 0.5) return;
    s.frames += 1;
    s.time += delta;
    if (s.time < 2.5) return;
    const fps = s.frames / s.time;
    s.frames = 0;
    s.time = 0;
    if (fps >= 30) return;
    // Adapt DPR down smoothly if needed so 3D always stays fluid without disabling effects
    if (s.lowered === 0 && gl.getPixelRatio() > 1) {
      s.lowered = 1;
      setDpr(1);
    } else if (s.lowered === 1 && fps < 26) {
      s.lowered = 2;
      setDpr(0.85);
    }
  });
  return null;
}

function Rig({ mobile, onReady }: { mobile: boolean; onReady: () => void }) {
  const root = useRef<THREE.Group>(null); // position + scale (follows the anchor)
  const turn = useRef<THREE.Group>(null); // rotation
  const shadow = useRef<THREE.Mesh>(null);
  const shadowTex = useShadowTexture();
  const { viewport, size, setFrameloop, invalidate } = useThree();
  const anim = useRef<PouchAnim & ParticleAnim>({ open: 0, burst: 0, particles: 0 }).current;
  const cur = useRef({ x: 0, y: 0, s: 0, rx: 0, ry: 0, rz: 0, spin: 0, first: true, asleep: false, burstOwner: null as AnchorState | null }).current;
  const scrollDirty = useRef(true);
  const anchorRects = useRef(new Map<HTMLElement, DOMRect>()).current;

  // Reveal the canvas (and fade the posters) only after a real frame is drawn.
  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(onReady)));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [onReady]);

  // Sleep the render loop when no anchor is on screen; wake on scroll/resize.
  useEffect(() => {
    wake.fn = () => {
      scrollDirty.current = true;
      if (cur.asleep) {
        cur.asleep = false;
        setFrameloop("always");
      }
    };
    const w = () => {
      scrollDirty.current = true;
      wake.fn();
    };
    window.addEventListener("scroll", w, { passive: true });
    window.addEventListener("resize", w);
    const vis = () => (document.hidden ? setFrameloop("never") : (cur.asleep = false, scrollDirty.current = true, setFrameloop("always")));
    document.addEventListener("visibilitychange", vis);
    return () => {
      wake.fn = () => {};
      window.removeEventListener("scroll", w);
      window.removeEventListener("resize", w);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [cur, setFrameloop]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const vh = window.innerHeight;

    if (scrollDirty.current) {
      scrollDirty.current = false;
      for (const a of anchors.values()) {
        if (a.el) anchorRects.set(a.el, a.el.getBoundingClientRect());
      }
    }

    // Pick the anchor that is most in view, weighted by its presence.
    let best: { r: DOMRect; st: AnchorState } | null = null;
    let bestW = 0.02;
    for (const a of anchors.values()) {
      if (!a.el || a.state.presence <= 0.01) continue;
      const r = anchorRects.get(a.el) ?? a.el.getBoundingClientRect();
      if (r.height < 2) continue;
      const visible = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh);
      const w = visible * a.state.presence;
      if (w > bestW) {
        bestW = w;
        best = { r, st: a.state };
      }
    }

    let tx = cur.x, ty = cur.y, ts = 0;
    let trx = 0, try_ = 0, trz = 0, tOpen = 0, tBurst = 0, tParticles = 0, idle = 0, spin = 0;
    if (best) {
      const { r, st } = best;
      tx = ((r.left + r.width / 2) / size.width - 0.5) * viewport.width;
      ty = -((r.top + r.height / 2) / size.height - 0.5) * viewport.height;
      ts = (r.height / size.height) * viewport.height * Math.min(1, st.presence * 1.15);
      idle = st.idle;
      spin = st.spin;
      trx = st.rotX + idle * (-pointer.y * 0.18 + Math.sin(t * 0.8) * 0.035);
      try_ = st.rotY + idle * (Math.sin(t * 0.55) * 0.32 + pointer.x * 0.4);
      trz = st.rotZ + idle * Math.sin(t * 0.5) * 0.035;
      ty += idle * Math.sin(t * 1.1) * 0.025 * ts;
      tOpen = st.open;
      tBurst = st.burst;
      tParticles = st.particles;
    }

    // The burst belongs to the section that drives it. Leaving that section must not
    // play it backwards, or every spice would fly back and pile up on top of the pouch.
    // Both ends of the burst are the same orbit, so handing over shows no jump.
    if (best && best.st.burst > 0) cur.burstOwner = best.st;
    if (cur.burstOwner && best?.st !== cur.burstOwner) {
      anim.particles = Math.max(anim.particles, anim.burst * 0.6);
      anim.burst = 0;
      cur.burstOwner = null;
    }

    if (cur.first && best) {
      // Start exactly on the first anchor instead of flying in from the centre.
      Object.assign(cur, { x: tx, y: ty, s: ts, rx: trx, ry: try_, rz: trz, first: false });
    }

    // Turntable spin accumulates; when spin stops it eases to the nearest full turn.
    if (spin > 0) cur.spin += spin * dt;
    else cur.spin = damp(cur.spin, Math.round(cur.spin / TAU) * TAU, 3, dt);

    cur.x = damp(cur.x, tx, 9, dt);
    cur.y = damp(cur.y, ty, 9, dt);
    cur.s = damp(cur.s, ts, 7, dt);
    cur.rx = damp(cur.rx, trx, 6, dt);
    cur.ry = damp(cur.ry, try_, 6, dt);
    cur.rz = damp(cur.rz, trz, 6, dt);
    anim.open = damp(anim.open, tOpen, 8, dt);
    anim.burst = tBurst === 0 && anim.burst < 0.001 ? 0 : damp(anim.burst, tBurst, 6, dt);
    anim.particles = damp(anim.particles, tParticles, 5, dt);

    const g = root.current!;
    g.visible = cur.s > 0.002;
    g.position.set(cur.x, cur.y, 0);
    g.scale.setScalar(Math.max(cur.s, 0.0001));
    turn.current!.rotation.set(cur.rx, cur.ry + cur.spin, cur.rz);
    if (shadow.current) {
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - anim.burst * 0.5);
    }

    if (!best && cur.s < 0.002 && !cur.asleep && !boxes.active && !solution.active) {
      cur.asleep = true;
      setFrameloop("never");
    }
  });

  // First frame after mount.
  useEffect(() => invalidate(), [invalidate]);

  return (
    <group ref={root}>
      <mesh ref={shadow} position={[0, -0.53, -0.25]} scale={[0.95, 0.13, 1]} renderOrder={-1}>
        <planeGeometry />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
      <group ref={turn}>
        <PouchModel anim={anim} mobile={mobile} />
      </group>
      <SpiceParticles count={mobile ? 60 : 200} mobile={mobile} anim={anim} />
    </group>
  );
}

/** Cursor tilt on desktop; device tilt on phones that don't require a permission prompt. */
function usePointerInput() {
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    const needsPermission = typeof DOE?.requestPermission === "function";
    const orient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      pointer.x = THREE.MathUtils.clamp(e.gamma / 30, -1, 1);
      pointer.y = THREE.MathUtils.clamp((e.beta - 50) / 30, -1, 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    if (!needsPermission) window.addEventListener("deviceorientation", orient, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("deviceorientation", orient);
    };
  }, []);
}

class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Scene({ mobile, onReady, onFail }: { mobile: boolean; onReady: () => void; onFail: () => void }) {
  usePointerInput();
  return (
    <SceneBoundary onFail={onFail}>
      <div className="pointer-events-none fixed inset-0 z-30" role="img" aria-label={hero.canvasLabel}>
        {/* Phones: resolution capped at 1.5x, no antialiasing (the pixel density hides edges),
            no "high-performance" GPU request, one fewer light and a smaller environment map. */}
        <Canvas
          dpr={mobile ? 1 : [1, 1.5]}
          gl={{ antialias: !mobile, alpha: true, powerPreference: mobile ? "default" : "high-performance", stencil: false }}
          camera={{ fov: 30, position: [0, 0, 10], near: 0.1, far: 40 }}
          frameloop="always"
          style={{ pointerEvents: "none" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              onFail();
            });
          }}
        >
          <ambientLight intensity={mobile ? 0.45 : 0.35} />
          {/* Warm key light and a brand-green rim light. */}
          <directionalLight position={[3, 4, 6]} intensity={2.1} color="#FFF1DC" />
          <pointLight position={[-4, 1.5, -2.5]} intensity={mobile ? 28 : 40} distance={16} color="#2E9E3F" />
          {!mobile && <pointLight position={[4.5, -1, -2]} intensity={14} distance={14} color="#2E9E3F" />}
          <FrameGuard onFail={onFail} />
          <Suspense fallback={null}>
            {/* Desktop uses procedural studio environment. Mobile uses native direct lights to avoid 6-face cubemap rendering. */}
            {!mobile ? (
              <Environment resolution={128} frames={1}>
                <Lightformer form="rect" intensity={2.2} position={[0, 5, 3]} scale={[10, 3, 1]} />
                <Lightformer form="rect" intensity={1.4} position={[-6, 1, 3]} scale={[3, 8, 1]} />
                <Lightformer form="rect" intensity={1.8} position={[6, 0.5, 3]} scale={[3, 8, 1]} />
                <Lightformer form="ring" intensity={1} color="#2E9E3F" position={[0, 0, -6]} scale={5} />
              </Environment>
            ) : (
              <>
                <hemisphereLight intensity={0.7} groundColor="#1E382B" color="#FFF8EE" />
                <directionalLight position={[-3, 2, 4]} intensity={0.9} color="#EBF4EE" />
              </>
            )}
            <SpiceBoxes mobile={mobile} />
            <SpiceCollision mobile={mobile} />
            <Rig mobile={mobile} onReady={onReady} />
          </Suspense>
        </Canvas>
      </div>
    </SceneBoundary>
  );
}
