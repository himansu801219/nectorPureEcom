"use client";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";

/** Pouch width when its height is 1 world unit (measured from pack-front.png). */
export const POUCH_W = 643 / 944;

// Proportions of the printed pack (fractions of height).
const SEAL_TOP = 0.058; // crimped top seal band
const SEAL_BOT = 0.052; // crimped bottom seal band
const TEAR = 0.038; // tear-off strip above the notch
const BULGE = 0.07; // how far each face puffs out
const PINCH = 0.018; // filled pouches pull their sides inwards
const SKIN = 0.0015; // keeps the two faces from sharing a depth at the flat seals

const fx = (u: number) => Math.pow(Math.sin(Math.PI * u), 0.6);
function fy(v: number) {
  const t = (v - SEAL_BOT) / (1 - SEAL_TOP - SEAL_BOT);
  return t <= 0 || t >= 1 ? 0 : Math.pow(Math.sin(Math.PI * t), 0.42);
}
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

type Edge = (v: number) => readonly [number, number];

/**
 * Reads the pack's real outline from the artwork: for any height v, where its
 * left and right edges sit (as u). `mirror` gives the same outline for the back
 * face, which is the same plane turned 180°.
 */
function outline(image: CanvasImageSource, mirror: boolean): Edge {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const rows: (readonly [number, number])[] = [];
  for (let y = 0; y < size; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 127) {
        if (l < 0) l = x;
        r = x;
      }
    }
    const left = l < 0 ? 0 : l / (size - 1), right = r < 0 ? 1 : r / (size - 1);
    rows.push(mirror ? [1 - right, 1 - left] : [left, right]);
  }
  return (v) => rows[Math.min(size - 1, Math.max(0, Math.round((1 - v) * (size - 1))))];
}

/**
 * One face of the pouch: a subdivided plane covering v0..v1 of the pack,
 * displaced into a pillow (full in the middle, flat at the seals and edges)
 * with fine wrinkles where the body meets the seals. The puff closes exactly on
 * the artwork's outline, so the two faces meet there and the pack looks solid
 * from every angle instead of showing a gap between them.
 */
function buildFace(v0: number, v1: number, segX: number, segY: number, edge: Edge) {
  const h = v1 - v0;
  const g = new THREE.PlaneGeometry(POUCH_W, h, segX, segY);
  g.translate(0, (v0 + v1) / 2 - 0.5, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = v0 + uv.getY(i) * h;
    uv.setY(i, v);
    const [left, right] = edge(v);
    const px = fx(THREE.MathUtils.clamp((u - left) / (right - left), 0, 1));
    const py = fy(v);
    let z = BULGE * px * py;
    const d = Math.min(Math.abs(v - (1 - SEAL_TOP)), Math.abs(v - SEAL_BOT));
    if (d < 0.06) {
      const f = 1 - d / 0.06;
      const wrinkle = Math.sin(u * 70 + hash(Math.floor(u * 18)) * 6) * 0.6 + Math.sin(u * 160) * 0.4;
      z += 0.0035 * f * f * wrinkle * Math.min(1, px * 3);
    }
    const x = pos.getX(i);
    pos.setXYZ(i, x - Math.sign(x) * PINCH * py * (1 - px), pos.getY(i), Math.max(0, z) + SKIN);
  }
  uv.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Normal map with fine horizontal ridges in the crimped seal bands. */
function crimpNormalMap() {
  const w = 8, h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  for (let row = 0; row < h; row++) {
    const v = 1 - row / (h - 1);
    const inSeal = v > 1 - SEAL_TOP + 0.004 || v < SEAL_BOT - 0.004;
    const ny = inSeal ? Math.sin((row / 5) * Math.PI * 2) * 0.55 : 0;
    const len = Math.hypot(ny, 1);
    const r = 128, g = Math.round((ny / len) * 127 + 128), b = Math.round((1 / len) * 127 + 128);
    for (let col = 0; col < w; col++) {
      const i = (row * w + col) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Silhouette mask for the back face: the front's alpha, mirrored. */
function mirroredMask(image: CanvasImageSource & { width: number; height: number }) {
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(c.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(image, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const a = d.data[i + 3];
    d.data[i] = d.data[i + 1] = d.data[i + 2] = a;
    d.data[i + 3] = 255;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Generated back design, used only if /product/pack-back.webp is missing. */
function generatedBack() {
  const w = 750, h = 1024;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1E5631";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#123A20";
  g.fillRect(0, 0, w, 60);
  g.fillRect(0, h - 56, w, 56);
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.roundRect(70, 110, w - 140, h - 220, 60);
  g.fill();
  g.textAlign = "center";
  g.fillStyle = "#111111";
  g.font = "800 64px system-ui, sans-serif";
  g.fillText("Nectar", w / 2 - 50, 220);
  g.fillStyle = "#13941B";
  g.fillRect(w / 2 + 70, 172, 120, 62);
  g.fillStyle = "#FFFFFF";
  g.font = "800 34px system-ui, sans-serif";
  g.fillText("PURE", w / 2 + 130, 216);
  g.fillStyle = "#1E5631";
  g.font = "800 50px system-ui, sans-serif";
  g.fillText("ALL-IN-1 MASALA", w / 2, 320);
  g.fillStyle = "#111111";
  g.textAlign = "left";
  g.font = "600 26px system-ui, sans-serif";
  const lines = [
    "Ingredients: Turmeric, Coriander, Chilli,",
    "Dry Mango, Salt, Black Pepper, Cumin, Black",
    "Cardamom, Bay Leaf, Dry Ginger, Nutmeg,",
    "Clove, Cinnamon & Javitri.",
    "",
    "Net wt: 250 g",
    "Best before 9 months from packing",
    "FSSAI Lic. No. 20426342000015",
  ];
  lines.forEach((l, i) => g.fillText(l, 110, 400 + i * 42));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export type PouchAnim = { open: number };

export function PouchModel({ anim, mobile = false }: { anim: PouchAnim; mobile?: boolean }) {
  const gl = useThree((s) => s.gl);
  const front = useTexture("/product/pack-texture-front.webp");
  const [back, setBack] = useState<THREE.Texture>(() => generatedBack());
  // Phones: optimized mesh detail and texture filtering (smooth on phone screens with high frame rates).
  const aniso = Math.min(mobile ? 2 : 8, gl.capabilities.getMaxAnisotropy());
  const seg = mobile ? 28 : 96;

  useMemo(() => {
    front.colorSpace = THREE.SRGBColorSpace;
    front.anisotropy = aniso;
    front.needsUpdate = true;
  }, [front, aniso]);

  // The back texture is ours (not drei's cache), so free it when the scene closes.
  const backRef = useRef(back);
  backRef.current = back;
  useEffect(() => () => backRef.current.dispose(), []);

  // Real back artwork if present; otherwise keep the generated design.
  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load(
      "/product/pack-back.webp",
      (t) => {
        if (!alive) return t.dispose();
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = aniso;
        setBack((old) => {
          old.dispose();
          return t;
        });
      },
      undefined,
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [aniso]);

  const geo = useMemo(() => {
    const image = front.image as HTMLImageElement;
    const frontEdge = outline(image, false), backEdge = outline(image, true);
    return {
      body: buildFace(0, 1 - TEAR, seg, seg, frontEdge),
      bodyBack: buildFace(0, 1 - TEAR, seg, seg, backEdge),
      strip: buildFace(1 - TEAR, 1, seg, 3, frontEdge),
      stripBack: buildFace(1 - TEAR, 1, seg, 3, backEdge),
    };
  }, [front, seg]);
  const normal = useMemo(() => crimpNormalMap(), []);
  const mask = useMemo(() => mirroredMask(front.image as HTMLImageElement), [front]);

  const mats = useMemo(() => {
    // Phones use the standard material: same colours and texture, without the clear-coat
    // gloss layer, which roughly doubles the per-pixel lighting cost.
    const Mat = mobile ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
    const gloss = mobile ? {} : { clearcoat: 0.45, clearcoatRoughness: 0.22 };
    const common = {
      ...gloss,
      roughness: mobile ? 0.42 : 0.5,
      metalness: 0,
      normalMap: normal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      envMapIntensity: 0.4,
      // The artwork is partly self-lit and skips the scene's film look, so the pack keeps
      // its printed colours at every angle instead of washing out to a pale, see-through white.
      color: new THREE.Color().setRGB(0.62, 0.62, 0.62),
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.46,
      toneMapped: false,
    };
    const solid = { side: THREE.DoubleSide, alphaTest: 0.5 };
    const frontMat = new Mat({ ...common, ...solid, map: front, emissiveMap: front });
    const backMat = new Mat({ ...common, ...solid, map: back, emissiveMap: back, alphaMap: mask });
    const stripFront = new Mat({ ...common, map: front, emissiveMap: front, transparent: true, alphaTest: 0.02 });
    const stripBack = new Mat({ ...common, map: back, emissiveMap: back, alphaMap: mask, transparent: true, alphaTest: 0.02 });
    return { frontMat, backMat, stripFront, stripBack };
  }, [front, back, mask, normal, mobile]);

  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      normal.dispose();
      mask.dispose();
    },
    [geo, normal, mask],
  );

  const tear = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = tear.current;
    if (!t) return;
    const lift = THREE.MathUtils.smoothstep(anim.open, 0, 0.55);
    const fly = THREE.MathUtils.smoothstep(anim.open, 0.5, 1);
    t.visible = fly < 0.995;
    t.rotation.z = lift * 0.32 + fly * 0.55;
    t.position.set(-POUCH_W / 2 + fly * 0.2, 0.5 - TEAR + lift * 0.02 + fly * 0.24, fly * 0.12);
    mats.stripFront.opacity = mats.stripBack.opacity = 1 - fly;
  });

  return (
    <group>
      <mesh geometry={geo.body} material={mats.frontMat} />
      <mesh geometry={geo.bodyBack} material={mats.backMat} rotation-y={Math.PI} />
      {/* Tear strip hinges at its left end, like a pouch torn open at the notch. */}
      <group ref={tear} position={[-POUCH_W / 2, 0.5 - TEAR, 0]}>
        <group position={[POUCH_W / 2, -(0.5 - TEAR), 0]}>
          <mesh geometry={geo.strip} material={mats.stripFront} />
          <mesh geometry={geo.stripBack} material={mats.stripBack} rotation-y={Math.PI} />
        </group>
      </group>
    </group>
  );
}

useTexture.preload("/product/pack-texture-front.webp");
