"use client";
import type { CSSProperties, ReactNode } from "react";
import { SceneFrame } from "./SceneFrame";

// Small looping illustrations for the "Honest masala" cards, on a 320 × 170 canvas.

const CHILLI = "#C4301C", TURMERIC = "#E9A81F", CUMIN = "#7A5230", CORIANDER = "#B99A62", STEM = "#3E7D32";
const FOREST = "#1E5631", DEEP = "#123A20", GREEN = "#13941B", RED = "#B5121B", STEEL = "#CBD5D2", STEEL_D = "#9FACA8", INK = "#23201C";

const at = (x: number, y: number, delay = 0): CSSProperties => ({ transformOrigin: `${x}px ${y}px`, animationDelay: `${delay}s` });
const fly = (dx: number, dy: number, delay: number, x: number, y: number) =>
  ({ "--dx": `${dx}px`, "--dy": `${dy}px`, ...at(x, y, delay) }) as CSSProperties;

function Backdrop() {
  return (
    <>
      <rect width="320" height="170" fill="#F4F8F2" />
      <ellipse cx="160" cy="92" rx="132" ry="66" fill="none" stroke={FOREST} strokeOpacity="0.12" strokeWidth="1.5" />
      <rect y="146" width="320" height="24" fill="#E3EDE1" />
    </>
  );
}

function Cross({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const d = r * 0.707;
  return (
    <g fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round">
      <circle className="ws-cross" pathLength={1} cx={cx} cy={cy} r={r} />
      <path className="ws-cross" pathLength={1} d={`M${cx - d} ${cy - d}L${cx + d} ${cy + d}`} />
    </g>
  );
}

function Bowl({ cx, y, w, fill, heap }: { cx: number; y: number; w: number; fill: string; heap: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={y + w * 0.34} rx={w * 0.45} ry="4" fill={INK} opacity="0.12" />
      <path d={`M${cx - w / 2} ${y}h${w}c-2 ${w * 0.22}-14 ${w * 0.34}-26 ${w * 0.34}h-${w - 52}c-12 0-24-${w * 0.12}-26-${w * 0.34}z`} fill={fill} />
      <ellipse cx={cx} cy={y} rx={w / 2} ry={w * 0.09} fill={heap} />
      <path d={`M${cx - w * 0.3} ${y}c${w * 0.1}-${w * 0.14} ${w * 0.5}-${w * 0.14} ${w * 0.6} 0z`} fill={heap} />
    </g>
  );
}

function BlendScene() {
  const pieces: [number, number, string][] = [
    [-110, -52, CHILLI], [-70, -78, TURMERIC], [-24, -88, CUMIN], [28, -88, CORIANDER], [74, -76, CHILLI], [112, -50, TURMERIC],
  ];
  return (
    <>
      <Backdrop />
      {pieces.map(([dx, dy, c], i) => (
        <g key={i} className="ws-in" style={fly(dx, dy, -i * 0.6, 160, 106)}>
          <ellipse cx="160" cy="106" rx="8" ry="4.5" fill={c} />
        </g>
      ))}
      <Bowl cx={160} y={110} w={108} fill={FOREST} heap="#C8741E" />
      <g className="ws-beat" style={at(160, 132)}>
        <text x="160" y="140" textAnchor="middle" fontFamily="var(--font-outfit), sans-serif" fontWeight="800" fontSize="17" fill="#fff">14 in 1</text>
      </g>
    </>
  );
}

function ColourScene() {
  return (
    <>
      <Backdrop />
      {/* Bottle of artificial colour */}
      <g>
        <rect x="74" y="28" width="22" height="16" rx="3" fill={DEEP} />
        <rect x="62" y="44" width="46" height="88" rx="9" fill="#fff" stroke={STEEL_D} strokeWidth="2.5" />
        <path d="M65 76h40v47a6 6 0 0 1-6 6H71a6 6 0 0 1-6-6z" fill="#D94BA0" />
        <path d="M65 76c10-5 20 5 40 0" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
        <circle className="ps-rise" cx="78" cy="118" r="3.4" fill="#fff" opacity="0.7" style={at(78, 118)} />
        <circle className="ps-rise" cx="92" cy="122" r="2.6" fill="#fff" opacity="0.7" style={at(92, 122, -1.1)} />
      </g>
      <Cross cx={85} cy={84} r={46} />
      {/* The real source of the colour */}
      <Bowl cx={228} y={100} w={92} fill="#A9683A" heap={TURMERIC} />
      <path d="M186 74c10 4 14 14 9 26 11-6 15-20 8-30z" fill={CHILLI} />
      <path d="M204 70c1-4 3-7 6-8" stroke={STEM} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <g fill={TURMERIC}>
        <path className="ps-pulse" d="M262 52l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" style={at(262, 64)} />
        <path className="ps-pulse" d="M236 40l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" style={at(236, 48, -1.2)} />
      </g>
    </>
  );
}

function PreservativeScene() {
  return (
    <>
      <Backdrop />
      {/* Chemical flask */}
      <g>
        <path d="M74 30h22v30l26 60a8 8 0 0 1-7 12H55a8 8 0 0 1-7-12l26-60z" fill="#fff" stroke={STEEL_D} strokeWidth="2.5" />
        <path d="M64 86h42l15 36a6 6 0 0 1-6 8H55a6 6 0 0 1-6-8z" fill="#7FB7D6" />
        <rect x="70" y="26" width="30" height="7" rx="3" fill={STEEL_D} />
        {[0, 0.9, 1.8].map((d, i) => (
          <circle key={i} className="ps-rise" cx={72 + i * 12} cy="118" r="3.4" fill="#fff" opacity="0.8" style={at(72 + i * 12, 118, -d)} />
        ))}
      </g>
      <Cross cx={85} cy={84} r={46} />
      {/* Protected shield */}
      <g className="ws-beat" style={at(228, 84)}>
        <path d="M228 26l48 16v38c0 28-20 48-48 58-28-10-48-30-48-58V42z" fill={GREEN} />
        <path d="M228 38l37 12v30c0 21-15 37-37 46z" fill="#fff" opacity="0.14" />
        <path className="ws-tick" pathLength={1} d="M206 82l16 16 30-34" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  );
}

function VegScene() {
  return (
    <>
      <Backdrop />
      {/* Green veg symbol */}
      <g className="ws-beat" style={at(102, 86)}>
        <rect x="56" y="40" width="92" height="92" rx="12" fill="#fff" stroke={GREEN} strokeWidth="7" />
        <circle cx="102" cy="86" r="26" fill={GREEN} />
      </g>
      {/* Growing plant */}
      <path d="M210 146h76l-7 18h-62z" fill="#A9683A" />
      <g className="ws-grow" style={at(248, 146)}>
        <path d="M248 146c-2-30 2-60 0-96" stroke={STEM} strokeWidth="6" fill="none" strokeLinecap="round" />
        <g className="ps-sway" style={at(248, 110)}>
          <ellipse cx="222" cy="112" rx="28" ry="12" fill="#4C9A43" transform="rotate(24 222 112)" />
          <ellipse cx="274" cy="96" rx="28" ry="12" fill={GREEN} transform="rotate(-24 274 96)" />
          <ellipse cx="228" cy="70" rx="23" ry="10" fill={GREEN} transform="rotate(26 228 70)" />
          <ellipse cx="266" cy="54" rx="21" ry="9" fill="#4C9A43" transform="rotate(-28 266 54)" />
        </g>
      </g>
    </>
  );
}

function Licence({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`rotate(${r} ${x + 54} ${y + 62})`}>
      <rect x={x} y={y} width="108" height="124" rx="7" fill="#fff" stroke={STEEL} strokeWidth="2" />
      <text x={x + 54} y={y + 30} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="700" fontSize="24" fill={FOREST}>fssai</text>
      <rect x={x + 16} y={y + 42} width="76" height="5" rx="2.5" fill={STEEL} />
      <rect x={x + 16} y={y + 54} width="62" height="5" rx="2.5" fill={STEEL} />
      <rect x={x + 16} y={y + 66} width="76" height="5" rx="2.5" fill={STEEL} />
    </g>
  );
}

function FssaiScene() {
  return (
    <>
      <Backdrop />
      <Licence x={72} y={22} r={-6} />
      <Licence x={142} y={24} r={5} />
      {/* Approved mark left by the stamp */}
      <g className="ws-ink" style={at(200, 118)}>
        <circle cx="200" cy="118" r="24" fill="none" stroke={GREEN} strokeWidth="4.5" />
        <path d="M188 118l9 9 16-18" fill="none" stroke={GREEN} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Stamp */}
      <g className="ws-stamp" style={at(200, 118)}>
        <rect x="178" y="72" width="44" height="12" rx="4" fill={DEEP} />
        <rect x="193" y="46" width="14" height="28" rx="3" fill="#A9683A" />
        <circle cx="200" cy="42" r="11" fill="#A9683A" />
        <rect x="174" y="84" width="52" height="9" rx="2" fill={GREEN} />
      </g>
    </>
  );
}

function JarsScene() {
  const jars: [number, number, string][] = [
    [-122, -40, TURMERIC], [-92, 22, CHILLI], [-62, -58, CORIANDER], [64, -58, CUMIN], [94, 22, "#7A3F22"], [124, -40, CHILLI],
  ];
  return (
    <>
      <Backdrop />
      {jars.map(([dx, dy, c], i) => (
        <g key={i} className="ws-in" style={fly(dx, dy, -i * 0.6, 160, 86)}>
          <rect x="148" y="78" width="24" height="26" rx="5" fill={c} stroke="#fff" strokeWidth="2" />
          <rect x="150" y="71" width="20" height="8" rx="2.5" fill={FOREST} />
          <rect x="151" y="86" width="18" height="9" rx="2" fill="#fff" />
        </g>
      ))}
      <g className="ws-beat" style={at(160, 88)}>
        <rect x="126" y="28" width="68" height="112" rx="4" fill={FOREST} />
        <rect x="126" y="28" width="68" height="9" fill={DEEP} />
        <rect x="126" y="131" width="68" height="9" fill={DEEP} />
        <ellipse cx="160" cy="62" rx="26" ry="14" fill="#fff" />
        <rect x="143" y="58" width="22" height="5" rx="1.5" fill={INK} />
        <rect x="166" y="57" width="11" height="7" rx="1.5" fill={GREEN} />
        <rect x="134" y="90" width="52" height="34" rx="4" fill="#F4EFE4" />
        <circle cx="149" cy="107" r="9" fill={TURMERIC} />
        <circle cx="172" cy="107" r="10" fill={INK} />
      </g>
    </>
  );
}

const SCENES: Record<string, () => ReactNode> = {
  blend: BlendScene,
  colour: ColourScene,
  preservative: PreservativeScene,
  veg: VegScene,
  fssai: FssaiScene,
  jars: JarsScene,
};

export function WhyScene({ scene, label }: { scene: string; label: string }) {
  const Scene = SCENES[scene];
  return (
    <SceneFrame viewBox="0 0 320 170" label={label}>
      <Scene />
    </SceneFrame>
  );
}
