"use client";
import type { CSSProperties, ReactNode } from "react";
import { SceneFrame } from "./SceneFrame";

// Hand-drawn SVG scenes for "How we keep it pure". All are drawn on a 480 × 300 canvas.
// Food and machinery use natural colours; greens come from the brand palette.

const origin = (x: number, y: number, delay?: number): CSSProperties => ({
  transformOrigin: `${x}px ${y}px`,
  ...(delay ? { animationDelay: `${delay}s` } : {}),
});

const CHILLI = "#C4301C", TURMERIC = "#E9A81F", CUMIN = "#7A5230", CORIANDER = "#B99A62", STEM = "#3E7D32";
const SKIN = "#B97A4E", SKIN_D = "#A2683F", INK = "#23201C", SHIRT = "#8FB8A0";
const STEEL = "#CBD5D2", STEEL_D = "#9FACA8", STEEL_L = "#E6ECEA", FOREST = "#1E5631", DEEP = "#123A20", GREEN = "#2E9E3F";

function Chilli({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M0 0c5 8 4 19-5 29 10-5 15-18 10-29z" fill={CHILLI} />
      <path d="M2-1c0-3 1-5 3-6" stroke={STEM} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Heap of mixed whole spices, drawn from a fixed pattern so server and browser match. */
function Heap({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) {
  const colours = [CHILLI, TURMERIC, CUMIN, CORIANDER, CHILLI, CUMIN];
  return (
    <g>
      {Array.from({ length: 34 }, (_, i) => {
        const a = i * 2.399963, d = Math.sqrt((i + 0.5) / 34);
        const x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry;
        return <ellipse key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} rx="4" ry="2.4" transform={`rotate(${(i * 47) % 180} ${x.toFixed(1)} ${y.toFixed(1)})`} fill={colours[i % colours.length]} />;
      })}
    </g>
  );
}

function FarmScene() {
  const plant = (x: number, y: number, s: number, delay: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="ps-sway" style={origin(0, 0, delay)}>
        <path d="M0 0C-2-20 2-40 0-62" stroke={STEM} strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="-15" cy="-30" rx="16" ry="7" fill="#4C9A43" transform="rotate(25 -15 -30)" />
        <ellipse cx="15" cy="-38" rx="16" ry="7" fill="#3E8E41" transform="rotate(-25 15 -38)" />
        <ellipse cx="-13" cy="-52" rx="13" ry="6" fill="#3E8E41" transform="rotate(30 -13 -52)" />
        <ellipse cx="11" cy="-60" rx="13" ry="6" fill="#4C9A43" transform="rotate(-30 11 -60)" />
        <Chilli x={-11} y={-28} r={8} s={0.72} />
        <Chilli x={13} y={-32} r={-10} s={0.72} />
        <Chilli x={3} y={-48} r={4} s={0.62} />
      </g>
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id="ps-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFE9F7" />
          <stop offset="1" stopColor="#F6F4DC" />
        </linearGradient>
      </defs>
      <rect width="480" height="300" fill="url(#ps-sky)" />
      <g>
        <g className="ps-spin-slow" style={origin(400, 58)}>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="398" y="20" width="4" height="10" rx="2" fill="#F5BE3A" transform={`rotate(${i * 36} 400 58)`} />
          ))}
        </g>
        <circle cx="400" cy="58" r="21" fill="#F7C948" />
      </g>
      <g className="ps-cloud" fill="#fff" opacity="0.9">
        <ellipse cx="60" cy="48" rx="30" ry="11" />
        <ellipse cx="80" cy="40" rx="20" ry="12" />
      </g>
      <g className="ps-cloud" fill="#fff" opacity="0.75" style={{ animationDelay: "-13s" }}>
        <ellipse cx="40" cy="78" rx="24" ry="8" />
        <ellipse cx="55" cy="72" rx="15" ry="9" />
      </g>
      <path d="M0 150C70 105 150 118 225 145S390 120 480 138V300H0Z" fill="#A9CF8E" />
      <path d="M0 172C100 145 190 170 280 160S420 150 480 165V300H0Z" fill="#7DB565" />
      <path d="M0 190C120 178 340 178 480 190V300H0Z" fill="#5F9E4C" />
      {/* Furrows running to the horizon */}
      <g stroke="#4F8A3F" strokeWidth="3" opacity="0.55" fill="none">
        <path d="M-40 300 180 190M60 300 215 190M170 300 250 190M280 300 285 190M390 300 320 190M500 300 355 190" />
      </g>
      {plant(40, 205, 0.6, -0.4)}
      {plant(98, 205, 0.6, -1.2)}
      {plant(345, 205, 0.6, -2)}
      {plant(400, 205, 0.6, -0.8)}
      {plant(450, 205, 0.6, -1.6)}
      {plant(70, 262, 1, -1)}
      {plant(168, 248, 1.15, 0)}
      {plant(410, 268, 1, -2.2)}

      {/* Basket */}
      <g>
        <ellipse cx="205" cy="279" rx="30" ry="6" fill={INK} opacity="0.2" />
        <path d="M177 252h56l-7 26a4 4 0 0 1-4 3h-34a4 4 0 0 1-4-3z" fill="#B9814D" />
        <path d="M180 262h50M183 271h44" stroke="#8F5F33" strokeWidth="2" />
        <ellipse cx="205" cy="252" rx="28" ry="6" fill="#8F5F33" />
        <Chilli x={190} y={240} r={70} s={0.75} />
        <Chilli x={207} y={241} r={110} s={0.75} />
        <Chilli x={200} y={238} r={95} s={0.7} />
        <path d="M180 250c5-26 45-26 50 0" stroke="#8F5F33" strokeWidth="3" fill="none" />
      </g>
      <g className="ps-farm-drop" style={origin(205, 190)}>
        <Chilli x={203} y={188} r={10} s={0.75} />
      </g>

      {/* Farmer */}
      <g>
        <ellipse cx="282" cy="284" rx="32" ry="6" fill={INK} opacity="0.2" />
        <path d="M262 214h40l6 66h-16l-7-44-7 44h-16z" fill="#F4EFE4" />
        <rect x="258" y="278" width="17" height="7" rx="3" fill={DEEP} />
        <rect x="290" y="278" width="17" height="7" rx="3" fill={DEEP} />
        <path d="M300 170c6 10 7 28 3 40" stroke={SKIN_D} strokeWidth="9" strokeLinecap="round" fill="none" />
        <rect x="258" y="160" width="46" height="60" rx="14" fill={FOREST} />
        <path d="M273 162l9 13 9-13" fill="none" stroke="#F4EFE4" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="281" cy="142" r="17" fill={SKIN} />
        <path d="M263 136c0-13 8-20 18-20s19 7 19 20c-12-5-24-5-37 0z" fill={TURMERIC} />
        <path d="M265 128c10-6 24-7 34-1" stroke="#C98C12" strokeWidth="2.5" fill="none" />
        <circle cx="274" cy="143" r="1.9" fill={INK} />
        <path d="M268 151c3 2 7 2 10 0" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Picking arm */}
        <g className="ps-farm-arm" style={origin(264, 172)}>
          <path d="M264 172v52" stroke={FOREST} strokeWidth="11" strokeLinecap="round" />
          <circle cx="264" cy="229" r="6.5" fill={SKIN} />
        </g>
      </g>
    </>
  );
}

function HandPickScene() {
  return (
    <>
      <rect width="480" height="300" fill="#F7EFE0" />
      {/* Window and shelf */}
      <rect x="42" y="30" width="86" height="82" rx="6" fill="#CFE9F7" stroke="#C7A77D" strokeWidth="5" />
      <path d="M85 30v82M42 71h86" stroke="#C7A77D" strokeWidth="4" />
      <rect x="350" y="70" width="104" height="7" rx="2" fill="#B9814D" />
      {[362, 388, 414, 438].map((x, i) => (
        <g key={x}>
          <rect x={x - 9} y="42" width="18" height="28" rx="4" fill={[TURMERIC, CHILLI, CORIANDER, CUMIN][i]} opacity="0.9" />
          <rect x={x - 7} y="37" width="14" height="6" rx="2" fill={FOREST} />
        </g>
      ))}

      {/* Worker */}
      <g>
        <rect x="199" y="122" width="82" height="96" rx="24" fill={SHIRT} />
        <path d="M213 152h54l6 66h-66z" fill={FOREST} />
        <path d="M225 152c0-12 2-22 4-28M255 152c0-12-2-22-4-28" stroke={FOREST} strokeWidth="5" fill="none" />
        <rect x="231" y="104" width="18" height="24" rx="6" fill={SKIN_D} />
        <circle cx="240" cy="88" r="24" fill={SKIN} />
        <path d="M214 84c-3-22 13-32 26-32s29 10 26 32c-16-8-36-8-52 0z" fill="#fff" />
        <path d="M216 84c16-7 32-7 48 0" stroke={STEEL_D} strokeWidth="2" fill="none" />
        <circle cx="231" cy="91" r="2.3" fill={INK} />
        <circle cx="249" cy="91" r="2.3" fill={INK} />
        <path d="M232 100c5 3.5 11 3.5 16 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>

      {/* Table */}
      <rect y="218" width="480" height="13" fill="#B9814D" />
      <rect y="231" width="480" height="69" fill="#9B6A3B" />
      <path d="M0 250h480M0 272h480" stroke="#8A5C31" strokeWidth="2" />

      {/* Tray of spices */}
      <g className="ps-jiggle">
        <ellipse cx="160" cy="214" rx="68" ry="13" fill="#D9C7A4" stroke="#A98D5E" strokeWidth="3" />
        <Heap cx={160} cy={209} rx={52} ry={10} />
      </g>
      {/* Holding arm */}
      <path d="M210 142C196 164 196 188 210 206" stroke={SHIRT} strokeWidth="13" strokeLinecap="round" fill="none" />
      <circle cx="211" cy="209" r="7.5" fill={SKIN} />

      {/* Clean bowl */}
      <g>
        <path d="M312 196h80c-2 16-12 26-22 26h-36c-10 0-20-10-22-26z" fill={GREEN} />
        <ellipse cx="352" cy="196" rx="40" ry="8" fill="#176F24" />
        <Heap cx={352} cy={194} rx={30} ry={5} />
        <path d="M322 203c4 7 8 11 14 14" stroke="#fff" strokeWidth="3" opacity="0.45" fill="none" strokeLinecap="round" />
      </g>
      <g className="ps-pick-drop">
        <ellipse cx="344" cy="172" rx="6" ry="3" fill={CHILLI} />
      </g>
      <g className="ps-sparkle" style={origin(388, 180)} fill={TURMERIC}>
        <path d="M388 168l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
      </g>

      {/* Picking arm, with the spice in its hand */}
      <g className="ps-pick-arm" style={origin(270, 142)}>
        <path d="M270 142v72" stroke={SHIRT} strokeWidth="13" strokeLinecap="round" />
        <circle cx="270" cy="218" r="8" fill={SKIN} />
        <g className="ps-pick-held">
          <ellipse cx="270" cy="226" rx="6" ry="3" fill={CHILLI} />
        </g>
      </g>
    </>
  );
}

function DryerScene() {
  const trays = [100, 136, 172, 208];
  return (
    <>
      <rect width="480" height="300" fill="#EAF2EC" />
      <g stroke="#DCE7DF" strokeWidth="2">
        <path d="M0 60h480M0 120h480M0 180h480M80 0v240M180 0v240M300 0v240M400 0v240" />
      </g>
      <rect y="258" width="480" height="42" fill="#BFCBC4" />
      <rect y="258" width="480" height="4" fill="#A9B6AF" />

      {/* Steam from the exhaust */}
      <rect x="196" y="26" width="26" height="24" fill={STEEL_D} />
      <rect x="191" y="20" width="36" height="8" rx="2" fill={STEEL} />
      {[0, 0.9, 1.7].map((d, i) => (
        <circle key={i} className="ps-rise" cx={204 + i * 6} cy="16" r="7" fill="#fff" style={origin(204 + i * 6, 16, -d)} />
      ))}

      {/* Dryer cabinet */}
      <ellipse cx="240" cy="264" rx="150" ry="7" fill={INK} opacity="0.18" />
      <rect x="130" y="44" width="240" height="214" rx="10" fill={STEEL} />
      <rect x="130" y="44" width="240" height="10" rx="5" fill={STEEL_L} />
      <rect x="150" y="256" width="20" height="8" fill={STEEL_D} />
      <rect x="330" y="256" width="20" height="8" fill={STEEL_D} />

      {/* Door window with trays */}
      <rect x="146" y="64" width="160" height="182" rx="8" fill={STEEL_D} />
      <rect x="152" y="70" width="148" height="170" rx="5" fill="#2B2320" />
      <rect x="152" y="70" width="148" height="170" rx="5" fill="#F08A2C" opacity="0.5" className="ps-pulse" />
      {trays.map((y, i) => (
        <g key={y}>
          <rect x="158" y={y + 8} width="136" height="4" rx="1" fill={STEEL} />
          {Array.from({ length: 11 }, (_, k) => (
            <ellipse key={k} cx={166 + k * 12} cy={y + 4} rx="5.5" ry="3.4" fill={[CHILLI, TURMERIC, CUMIN, CORIANDER][i]} transform={`rotate(${(k * 37) % 40 - 20} ${166 + k * 12} ${y + 4})`} />
          ))}
        </g>
      ))}
      {/* Warm air moving across the trays */}
      <g stroke="#FFE3B3" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.9">
        {[88, 124, 160, 196, 228].map((y) => (
          <path key={y} className="ps-flow" d={`M156 ${y}c24-5 48 5 72 0s46-5 68 0`} />
        ))}
      </g>
      <rect x="152" y="70" width="48" height="170" rx="5" fill="#fff" opacity="0.07" />

      {/* Door handle */}
      <rect x="310" y="130" width="6" height="50" rx="3" fill={STEEL_D} />

      {/* Control panel */}
      <rect x="322" y="62" width="40" height="44" rx="4" fill={DEEP} />
      <rect x="328" y="68" width="28" height="12" rx="2" fill="#8FE39A" className="ps-pulse" />
      <circle cx="333" cy="93" r="3.4" fill="#58D36B" className="ps-blink" />
      <circle cx="351" cy="93" r="3.4" fill="#F08A2C" className="ps-blink" style={{ animationDelay: "-0.6s" }} />

      {/* Fan */}
      <circle cx="342" cy="210" r="20" fill={STEEL_D} />
      <circle cx="342" cy="210" r="16" fill="#3C4644" />
      <g className="ps-spin" style={origin(342, 210)} fill={STEEL_L}>
        {[0, 90, 180, 270].map((a) => (
          <path key={a} d="M342 210c-5-5-5-11 0-13 5 2 5 8 0 13z" transform={`rotate(${a} 342 210)`} />
        ))}
      </g>
      <circle cx="342" cy="210" r="3" fill={STEEL} />

      {/* Crate of spices waiting */}
      <g>
        <rect x="396" y="214" width="66" height="44" rx="3" fill="#B9814D" />
        <path d="M396 229h66M396 243h66" stroke="#8F5F33" strokeWidth="2" />
        <Heap cx={429} cy={212} rx={28} ry={6} />
      </g>
      <g>
        <rect x="26" y="222" width="72" height="36" rx="3" fill="#B9814D" />
        <path d="M26 235h72M26 247h72" stroke="#8F5F33" strokeWidth="2" />
        <Heap cx={62} cy={220} rx={30} ry={5} />
      </g>
    </>
  );
}

function HammerMillScene() {
  return (
    <>
      <rect width="480" height="300" fill="#EEF1EA" />
      <g stroke="#E0E5DC" strokeWidth="2">
        <path d="M0 70h480M0 140h480M0 210h480" />
      </g>
      <rect y="278" width="480" height="22" fill="#BFCBC4" />

      {/* Motor and drive belt */}
      <rect x="28" y="176" width="86" height="58" rx="8" fill={FOREST} />
      <path d="M40 182v46M52 182v46M64 182v46M76 182v46" stroke={DEEP} strokeWidth="3" />
      <rect x="40" y="234" width="62" height="10" fill={STEEL_D} />
      <rect x="28" y="244" width="86" height="34" fill={STEEL_D} opacity="0.5" />
      <path d="M122 193 240 128M122 219 240 172" stroke={INK} strokeWidth="5" className="ps-belt" />
      <g className="ps-spin" style={origin(122, 206)}>
        <circle cx="122" cy="206" r="14" fill={STEEL} stroke={STEEL_D} strokeWidth="3" />
        <path d="M122 193v26M109 206h26" stroke={STEEL_D} strokeWidth="3" />
      </g>

      {/* Frame */}
      <path d="M186 208 170 278M294 208l16 70" stroke={STEEL_D} strokeWidth="10" strokeLinecap="round" />

      {/* Hopper with spices falling in */}
      <path d="M180 18h120l-34 66h-52z" fill={STEEL} />
      <path d="M180 18h120l-6 12H186z" fill={STEEL_L} />
      {[0, 0.6, 1.2].map((d, i) => (
        <g key={i} className="ps-fall" style={origin(226 + i * 14, 12, -d)}>
          {i === 1 ? <Chilli x={236} y={2} s={0.6} /> : <ellipse cx={226 + i * 14} cy="10" rx="5" ry="3" fill={i ? TURMERIC : CUMIN} />}
        </g>
      ))}

      {/* Grinding chamber, cut away so the hammers show */}
      <circle cx="240" cy="150" r="66" fill={STEEL_D} />
      <circle cx="240" cy="150" r="60" fill={STEEL} />
      <circle cx="240" cy="150" r="49" fill="#2F2A26" />
      {/* Grinding screen */}
      <path d="M197 150a43 43 0 0 0 86 0" fill="none" stroke={STEEL_L} strokeWidth="4" strokeDasharray="2 4" />
      {/* Spices being broken up, swirling the other way */}
      <g className="ps-spin-back" style={origin(240, 150)}>
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={(240 + Math.cos(i * 0.9) * (22 + (i % 4) * 5)).toFixed(2)} cy={(150 + Math.sin(i * 0.9) * (22 + (i % 4) * 5)).toFixed(2)} r={(1.6 + (i % 3) * 0.7).toFixed(1)} fill={[CHILLI, TURMERIC, CUMIN, CORIANDER][i % 4]} />
        ))}
      </g>
      {/* Rotor and swinging hammers */}
      <g className="ps-spin" style={{ ...origin(240, 150), animationDuration: "0.55s" }}>
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a} 240 150)`}>
            <rect x="237" y="118" width="6" height="26" fill={STEEL_L} />
            <rect x="232" y="108" width="16" height="16" rx="2" fill="#E8B23C" stroke="#9A7420" strokeWidth="1.5" />
          </g>
        ))}
        <circle cx="240" cy="150" r="10" fill={STEEL_L} stroke={STEEL_D} strokeWidth="3" />
      </g>
      <circle cx="240" cy="150" r="3" fill={STEEL_D} />

      {/* Cold air feed */}
      <g>
        <rect x="372" y="104" width="84" height="70" rx="8" fill="#DCEFF7" stroke="#A7CFE0" strokeWidth="3" />
        <g className="ps-spin-slow" style={origin(414, 139)} stroke="#4A9CC2" strokeWidth="3.4" strokeLinecap="round">
          {[0, 60, 120].map((a) => (
            <g key={a} transform={`rotate(${a} 414 139)`}>
              <path d="M414 117v44M408 123l6 6 6-6M408 155l6-6 6 6" fill="none" />
            </g>
          ))}
        </g>
        <path d="M372 139h-68" stroke="#A7CFE0" strokeWidth="13" />
        <path d="M372 139h-68" stroke="#EAF7FC" strokeWidth="7" />
        <path d="M372 139h-68" stroke="#4A9CC2" strokeWidth="3" strokeLinecap="round" className="ps-flow" />
      </g>

      {/* Chute, powder and bin */}
      <path d="M216 208h48l-7 24h-34z" fill={STEEL} />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} className="ps-powder" cx={229 + (i % 4) * 7} cy="232" r={1.8 + (i % 2) * 0.8} fill={i % 3 ? "#C8741E" : "#E0932E"} style={{ animationDelay: `${-i * 0.075}s` }} />
      ))}
      <path d="M194 254h92l-6 32a4 4 0 0 1-4 3h-72a4 4 0 0 1-4-3z" fill={STEEL_L} stroke={STEEL_D} strokeWidth="2" />
      <ellipse cx="240" cy="255" rx="45" ry="7" fill="#C8741E" />
      <path d="M212 256c10-9 44-9 56 0z" fill="#D98A2E" />
    </>
  );
}

function PackingScene() {
  const pouch = (x: number) => (
    <g key={x} transform={`translate(${x} 142)`}>
      <rect width="56" height="86" rx="3" fill={FOREST} />
      <rect width="56" height="7" fill={DEEP} />
      <rect y="79" width="56" height="7" fill={DEEP} />
      <ellipse cx="28" cy="28" rx="21" ry="11" fill="#fff" />
      <rect x="14" y="25" width="19" height="4" rx="1" fill={INK} />
      <rect x="34" y="24" width="9" height="6" rx="1" fill={GREEN} />
      <rect x="7" y="50" width="42" height="22" rx="3" fill="#F4EFE4" />
      <circle cx="19" cy="61" r="6" fill={TURMERIC} />
      <circle cx="36" cy="61" r="7" fill={INK} />
    </g>
  );
  return (
    <>
      <rect width="480" height="300" fill="#EEF3EE" />
      <rect y="272" width="480" height="28" fill="#BFCBC4" />

      {/* Machine frame */}
      <rect x="62" y="56" width="12" height="176" fill={STEEL_D} />
      <rect x="430" y="56" width="12" height="176" fill={STEEL_D} />
      <rect x="50" y="44" width="404" height="30" rx="6" fill={FOREST} />
      <path d="M50 66h404" stroke={DEEP} strokeWidth="3" />
      <g className="ps-spin-back" style={origin(92, 59)}>
        <circle cx="92" cy="59" r="9" fill={STEEL_L} />
        <path d="M92 49v20M82 59h20M85 52l14 14M99 52 85 66" stroke={STEEL_D} strokeWidth="2.5" />
      </g>
      {/* Status lights */}
      <circle cx="396" cy="59" r="4.5" fill="#58D36B" className="ps-blink" />
      <circle cx="414" cy="59" r="4.5" fill="#F7C948" className="ps-blink" style={{ animationDelay: "-0.6s" }} />
      <circle cx="432" cy="59" r="4.5" fill="#F4F4F4" />

      {/* Hopper and filling nozzle */}
      <path d="M180 4h76l-22 42h-32z" fill={STEEL} />
      <path d="M186 10h64l-5 10h-54z" fill="#C8741E" />
      <rect x="210" y="74" width="16" height="34" fill={STEEL} />
      <path d="M206 108h24l-7 12h-10z" fill={STEEL_D} />
      <g className="ps-fill">
        {Array.from({ length: 8 }, (_, i) => (
          <circle key={i} className="ps-powder" cx={213 + (i % 3) * 5} cy="122" r="1.9" fill="#C8741E" style={{ animationDelay: `${-i * 0.11}s` }} />
        ))}
      </g>

      {/* Sealing head */}
      <rect x="360" y="74" width="16" height="26" fill={STEEL} />
      <g className="ps-seal">
        <rect x="336" y="94" width="64" height="16" rx="3" fill={STEEL_D} />
        <rect x="336" y="106" width="64" height="5" fill="#F08A2C" />
      </g>

      {/* Pouches stepping along the belt */}
      <g className="ps-step">
        {[-260, -110, 40, 190, 340].map(pouch)}
      </g>

      {/* Conveyor */}
      <rect x="20" y="228" width="440" height="24" rx="12" fill="#2F3331" />
      <path d="M32 231h416" stroke="#555B58" strokeWidth="2" />
      {[44, 104, 164, 224, 284, 344, 404, 436].map((x) => (
        <g key={x} className="ps-roller" style={origin(x, 240)}>
          <circle cx={x} cy="240" r="8" fill={STEEL_D} />
          <path d={`M${x - 7} 240h14M${x} 233v14`} stroke="#3C4644" strokeWidth="2" />
        </g>
      ))}
      <path d="M90 252 80 272M390 252l10 20" stroke={STEEL_D} strokeWidth="9" strokeLinecap="round" />
    </>
  );
}

const SCENES: (() => ReactNode)[] = [FarmScene, HandPickScene, DryerScene, HammerMillScene, PackingScene];

export function ProcessScene({ index, label }: { index: number; label: string }) {
  const Scene = SCENES[index];
  return (
    <SceneFrame viewBox="0 0 480 300" label={label}>
      <Scene />
    </SceneFrame>
  );
}
