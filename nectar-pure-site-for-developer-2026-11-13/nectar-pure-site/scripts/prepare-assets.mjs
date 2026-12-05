// Builds every optimized image the site uses from the source files in /assets.
// Run with `npm run assets` whenever logo.png, pack-front.jpg or pack-back.webp change.
import sharp from "sharp";
import { mkdir, writeFile, access } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = (f) => path.join(root, "assets", f);
const out = (f) => path.join(root, f);

const BRAND = {
  forest: "#1E5631",
  forestDeep: "#123A20",
  pureGreen: "#2E9E3F",
  leaf: "#E8F3EA",
  cream: "#FAF7F2",
  red: "#B5121B",
};

await Promise.all(
  ["public/brand", "public/product", "public/dishes", "public/icons"].map((d) =>
    mkdir(out(d), { recursive: true }),
  ),
);

const exists = (p) => access(p).then(() => true, () => false);
const hex = (r, g, b) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();

/* ---------- Cutting the pouch out of its photo ----------
   Only what lies OUTSIDE the pouch's outline is removed. Colour alone can't do this:
   the print has white brush strokes and a white table that run right to the pouch's
   edge, and treating those as background punches see-through holes in the pack. So
   each row's edges are measured, and inward notches caused by white print are filled. */
const rollingMin = (a, w) => a.map((_, i) => Math.min(...a.slice(Math.max(0, i - w), i + w + 1)));
const rollingMax = (a, w) => a.map((_, i) => Math.max(...a.slice(Math.max(0, i - w), i + w + 1)));
const median = (a, w) => a.map((_, i) => [...a.slice(Math.max(0, i - w), i + w + 1)].sort((p, q) => p - q)[Math.min(w, i, a.length - 1 - i)]);

async function cutOut(file, isPouch, notch) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const at = (x, y) => {
    const i = (y * w + x) * 3;
    return isPouch(data[i], data[i + 1], data[i + 2]);
  };

  // The crimped seals are the only rows that are pouch-coloured nearly all the way across.
  const count = (y) => {
    let n = 0;
    for (let x = 0; x < w; x++) if (at(x, y)) n++;
    return n;
  };
  let top = 0, bottom = h - 1;
  while (top < h && count(top) < w * 0.5) top++;
  while (bottom > top && count(bottom) < w * 0.5) bottom--;

  const run = 5;
  const firstRun = (y, from, step) => {
    for (let x = from; x >= 0 && x < w; x += step) {
      let solid = true;
      for (let k = 0; k < run && solid; k++) solid = x + step * k >= 0 && x + step * k < w && at(x + step * k, y);
      if (solid) return x;
    }
    return from;
  };
  // Nothing beside the pouch can count as pouch: start scanning at the seals' width.
  const sealRows = [];
  for (let n = 0; n < 16; n++) sealRows.push(top + n, bottom - n);
  const sealL = Math.min(...sealRows.map((y) => firstRun(y, 0, 1)));
  const sealR = Math.max(...sealRows.map((y) => firstRun(y, w - 1, -1)));

  let lefts = [], rights = [];
  for (let y = top; y <= bottom; y++) {
    lefts.push(firstRun(y, sealL, 1));
    rights.push(firstRun(y, sealR, -1));
  }
  // Morphological opening: removes inward notches narrower than the window, but keeps real
  // steps such as the seals being wider than the body.
  lefts = median(rollingMax(rollingMin(lefts, notch), notch), 3);
  rights = median(rollingMin(rollingMax(rights, notch), notch), 3);

  const cropL = Math.min(...lefts), cropR = Math.max(...rights);
  const cw = cropR - cropL + 1, ch = bottom - top + 1;
  const rgba = Buffer.alloc(cw * ch * 4);
  const filled = Buffer.alloc(cw * ch * 3); // same pixels, with the edge colour extended outwards
  for (let row = 0; row < ch; row++) {
    const y = top + row;
    const l = lefts[row] + 1, r = rights[row] - 1; // one pixel in, to lose the photo's edge halo
    for (let x = cropL; x <= cropR; x++) {
      const sx = Math.min(r, Math.max(l, x));
      const si = (y * w + sx) * 3, ci = (row * cw + (x - cropL));
      const a = Math.min(1, Math.max(0, Math.min(x - l + 1, r - x + 1)));
      for (let c = 0; c < 3; c++) {
        rgba[ci * 4 + c] = data[si + c];
        filled[ci * 3 + c] = data[si + c];
      }
      rgba[ci * 4 + 3] = Math.round(a * 255);
    }
  }
  return {
    width: cw,
    height: ch,
    cut: await sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } }).png().toBuffer(),
    filled: await sharp(filled, { raw: { width: cw, height: ch, channels: 3 } }).png().toBuffer(),
  };
}

/* ---------- Pack front ---------- */
const sat = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
const front = await cutOut(src("pack-front.jpg"), (r, g, b) => sat(r, g, b) > 26 || Math.max(r, g, b) < 90, 75);
const frontCut = front.cut;
const frontMeta = await sharp(frontCut).metadata();
console.log("pouch size:", frontMeta.width, "x", frontMeta.height, " aspect:", (frontMeta.width / frontMeta.height).toFixed(4));

await sharp(frontCut).png({ compressionLevel: 9 }).toFile(out("public/product/pack-front.png"));
await sharp(frontCut).webp({ quality: 86, alphaQuality: 90 }).toFile(out("public/product/pack-front.webp"));
await sharp(frontCut).avif({ quality: 60 }).toFile(out("public/product/pack-front.avif"));
// 3D texture: 1024 px tall keeps the label sharp while staying well under the 1.5 MB budget.
await sharp(frontCut).resize({ height: 1024 }).webp({ quality: 84, alphaQuality: 92 }).toFile(out("public/product/pack-texture-front.webp"));
await sharp(frontCut).resize({ height: 160 }).webp({ quality: 80 }).toFile(out("public/product/pack-thumb.webp"));

/* ---------- Pack back: lifted off its lifestyle photo onto transparency ---------- */
const back = await cutOut(src("pack-back.webp"), (r, g, b) => g > r + 25 && g > b + 8 && r < 90, 90);
console.log("back size:", back.width, "x", back.height);
await sharp(back.cut).webp({ quality: 88, alphaQuality: 90 }).toFile(out("public/product/pack-back-cut.webp"));
// 3D back: same aspect ratio as the front so it maps cleanly onto the back half of the pouch.
await sharp(back.filled)
  .resize({ width: Math.round(1024 * (frontMeta.width / frontMeta.height)), height: 1024, fit: "fill" })
  .webp({ quality: 82 })
  .toFile(out("public/product/pack-back.webp"));
await sharp(back.cut).resize({ width: 900 }).webp({ quality: 84 }).toFile(out("public/product/pack-back-label.webp"));

/* ---------- Catalog: front and back together ---------- */
{
  const S = 1200;
  const tilted = async (buf, height, angle) =>
    sharp(await sharp(buf).resize({ height }).png().toBuffer()).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const b = await tilted(back.cut, 860, -7);
  const f = await tilted(frontCut, 920, 5);
  const bm = await sharp(b).metadata(), fm = await sharp(f).metadata();
  await sharp({ create: { width: S, height: S, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: b, left: Math.round(S * 0.3 - bm.width / 2), top: Math.round((S - bm.height) / 2 - 20) },
      { input: f, left: Math.round(S * 0.66 - fm.width / 2), top: Math.round((S - fm.height) / 2 + 20) },
    ])
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(out("public/product/pack-both.webp"));
}

/* ---------- Logo: make the outer matte transparent, trim ---------- */
let logoBuf;
{
  const { data, info } = await sharp(src("logo.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height;
  const seen = new Uint8Array(w * h);
  const stack = [0, w - 1, (h - 1) * w, h * w - 1];
  const isBg = (p) => {
    const i = p * 4;
    return data[i] > 200 && data[i + 1] > 200 && data[i + 2] > 200;
  };
  while (stack.length) {
    const p = stack.pop();
    if (seen[p] || !isBg(p)) continue;
    seen[p] = 1;
    data[p * 4 + 3] = 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - w);
    if (y < h - 1) stack.push(p + w);
  }
  // Sample the PURE badge and the red tagline.
  let greenPx = [0, 0, 0, 0], redPx = [0, 0, 0, 0];
  for (let p = 0; p < w * h; p++) {
    const i = p * 4, r = data[i], g = data[i + 1], b = data[i + 2];
    if (g > 120 && g > r + 60 && g > b + 40) greenPx = [greenPx[0] + r, greenPx[1] + g, greenPx[2] + b, greenPx[3] + 1];
    if (r > 120 && r > g + 80 && r > b + 60) redPx = [redPx[0] + r, redPx[1] + g, redPx[2] + b, redPx[3] + 1];
  }
  const avg = (a) => hex(...a.slice(0, 3).map((v) => Math.round(v / a[3])));
  console.log("sampled logo PURE green:", avg(greenPx), " tagline red:", avg(redPx));
  logoBuf = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer();
}
await sharp(logoBuf).png({ compressionLevel: 9 }).toFile(out("public/brand/logo.png"));
await sharp(logoBuf).webp({ quality: 92, alphaQuality: 100 }).toFile(out("public/brand/logo.webp"));

/* ---------- Icons ---------- */
const logoMeta = await sharp(logoBuf).metadata();
async function icon(size, { pad = 0.08, bg = "#FFFFFF", radius = 0.22 } = {}) {
  const inner = Math.round(size * (1 - pad * 2));
  const logo = await sharp(logoBuf).resize({ width: inner, height: inner, fit: "inside" }).toBuffer();
  const r = Math.round(size * radius);
  const base = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" fill="${bg}"/></svg>`,
  );
  return sharp(base).composite([{ input: logo, gravity: "center" }]).png().toBuffer();
}
await writeFile(out("app/icon.png"), await icon(96, { pad: 0.03, radius: 0.24 }));
await writeFile(out("app/apple-icon.png"), await icon(180, { pad: 0.06, radius: 0 }));
await writeFile(out("public/icons/icon-192.png"), await icon(192));
await writeFile(out("public/icons/icon-512.png"), await icon(512));
await writeFile(out("public/icons/maskable-512.png"), await icon(512, { pad: 0.16, radius: 0 }));
console.log("logo aspect:", (logoMeta.width / logoMeta.height).toFixed(3));

/* ---------- Open Graph image: pouch on forest green with the headline ---------- */
{
  const W = 1200, H = 630;
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="g" cx="72%" cy="45%" r="75%">
        <stop offset="0" stop-color="${BRAND.forest}"/><stop offset="1" stop-color="${BRAND.forestDeep}"/>
      </radialGradient>
      <radialGradient id="glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="${BRAND.pureGreen}" stop-opacity=".45"/><stop offset="1" stop-color="${BRAND.pureGreen}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <ellipse cx="900" cy="330" rx="330" ry="300" fill="url(#glow)"/>
    <ellipse cx="900" cy="590" rx="190" ry="22" fill="#000" opacity=".28"/>
    <text x="70" y="250" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="78" fill="#fff">One masala.</text>
    <text x="70" y="340" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="78" fill="#fff">Every dish.</text>
    <text x="72" y="410" font-family="Segoe UI, Arial, sans-serif" font-weight="500" font-size="30" fill="${BRAND.leaf}">Nectar Pure All-in-1 Masala</text>
    <rect x="70" y="455" rx="16" width="250" height="56" fill="#fff"/>
    <text x="195" y="493" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="28" fill="${BRAND.red}">Taste of Purity</text>
  </svg>`);
  const pouch = await sharp(frontCut).resize({ height: 540 }).png().toBuffer();
  const pm = await sharp(pouch).metadata();
  const og = await sharp(bg)
    .composite([{ input: pouch, left: Math.round(900 - pm.width / 2), top: 40 }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  await writeFile(out("app/opengraph-image.png"), og);
  await writeFile(out("app/twitter-image.png"), og);
}

/* ---------- Placeholder dish illustrations (replace with real photos, same filenames) ---------- */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const dishes = [
  { file: "dal-tadka", curry: ["#E7A928", "#C9831A"], bits: [{ c: "#2F7D32", n: 26, r: [5, 11], shape: "leaf" }, { c: "#7A2E0E", n: 30, r: [3, 5], shape: "dot" }, { c: "#B5121B", n: 4, r: [8, 12], shape: "chilli" }] },
  { file: "mixed-sabzi", curry: ["#D88A2D", "#A85F1E"], bits: [{ c: "#F2C14E", n: 14, r: [16, 24], shape: "cube" }, { c: "#E46B2D", n: 14, r: [12, 18], shape: "cube" }, { c: "#3E8E41", n: 22, r: [8, 14], shape: "pea" }, { c: "#2F7D32", n: 14, r: [5, 9], shape: "leaf" }] },
  { file: "paneer-curry", curry: ["#D9531E", "#A8361A"], bits: [{ c: "#FFFFFF", n: 1, r: [70, 70], shape: "swirl" }, { c: "#FFF4DD", n: 13, r: [40, 52], shape: "cube" }, { c: "#2F7D32", n: 16, r: [5, 9], shape: "leaf" }] },
  { file: "chicken-curry", curry: ["#B8471A", "#7E2B10"], bits: [{ c: "#C9732E", n: 9, r: [30, 40], shape: "chunk" }, { c: "#2F7D32", n: 18, r: [5, 9], shape: "leaf" }, { c: "#F3E3C3", n: 1, r: [60, 60], shape: "swirl" }] },
  { file: "veg-pulao", curry: ["#F1D27A", "#E3B94F"], bits: [{ c: "#FFF8E6", n: 420, r: [3, 4], shape: "grain" }, { c: "#3E8E41", n: 26, r: [6, 9], shape: "pea" }, { c: "#E46B2D", n: 18, r: [7, 10], shape: "cube" }, { c: "#2F7D32", n: 10, r: [5, 8], shape: "leaf" }] },
  { file: "aloo-fry", curry: ["#E0A23A", "#B87422"], bits: [{ c: "#F4C55C", n: 22, r: [20, 28], shape: "cube" }, { c: "#7A2E0E", n: 40, r: [2, 4], shape: "dot" }, { c: "#2F7D32", n: 16, r: [5, 9], shape: "leaf" }] },
];
for (const [di, d] of dishes.entries()) {
  const R = rng(97 + di * 31);
  const W = 1200, H = 900, cx = 600, cy = 450, bowl = 330, inner = 270;
  let bits = "";
  for (const b of d.bits) {
    for (let k = 0; k < b.n; k++) {
      const a = R() * Math.PI * 2;
      const rr = b.shape === "swirl" ? 40 : Math.sqrt(R()) * (inner - 30);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      const s = b.r[0] + R() * (b.r[1] - b.r[0]);
      const rot = R() * 180;
      if (b.shape === "dot") bits += `<circle cx="${x}" cy="${y}" r="${s}" fill="${b.c}"/>`;
      if (b.shape === "pea") bits += `<circle cx="${x}" cy="${y}" r="${s}" fill="${b.c}"/><circle cx="${x - s * 0.3}" cy="${y - s * 0.3}" r="${s * 0.35}" fill="#fff" opacity=".35"/>`;
      if (b.shape === "leaf") bits += `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 0.55}" transform="rotate(${rot} ${x} ${y})" fill="${b.c}"/>`;
      if (b.shape === "grain") bits += `<ellipse cx="${x}" cy="${y}" rx="${s * 2.4}" ry="${s * 0.8}" transform="rotate(${rot} ${x} ${y})" fill="${b.c}" opacity=".9"/>`;
      if (b.shape === "cube") bits += `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${s * 0.18}" transform="rotate(${rot} ${x} ${y})" fill="${b.c}" stroke="#000" stroke-opacity=".12" stroke-width="2"/>`;
      if (b.shape === "chunk") bits += `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 0.75}" transform="rotate(${rot} ${x} ${y})" fill="${b.c}" stroke="#5B1E08" stroke-opacity=".35" stroke-width="4"/>`;
      if (b.shape === "chilli") bits += `<path d="M${x} ${y} q ${s * 2} ${-s} ${s * 4} ${s * 0.4}" stroke="${b.c}" stroke-width="${s * 0.7}" stroke-linecap="round" fill="none"/>`;
      if (b.shape === "swirl") bits += `<path d="M${cx - 150} ${cy} a 150 110 0 1 1 300 0 a 115 85 0 1 1 -230 0 a 80 58 0 1 1 160 0 a 45 32 0 1 1 -90 0" stroke="${b.c}" stroke-width="12" stroke-linecap="round" fill="none" opacity=".8"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <radialGradient id="bg" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#2A2420"/><stop offset="1" stop-color="#14100D"/></radialGradient>
      <radialGradient id="curry" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="${d.curry[0]}"/><stop offset="1" stop-color="${d.curry[1]}"/></radialGradient>
      <radialGradient id="bowl" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#C46A3C"/><stop offset="1" stop-color="#7E3B1C"/></radialGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="26"/></filter>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <ellipse cx="${cx + 24}" cy="${cy + 40}" rx="${bowl + 10}" ry="${bowl + 10}" fill="#000" opacity=".55" filter="url(#soft)"/>
    <circle cx="${cx}" cy="${cy}" r="${bowl}" fill="url(#bowl)"/>
    <circle cx="${cx}" cy="${cy}" r="${inner + 14}" fill="#5E2A12" opacity=".55"/>
    <circle cx="${cx}" cy="${cy}" r="${inner}" fill="url(#curry)"/>
    ${bits}
    <ellipse cx="${cx - 110}" cy="${cy - 140}" rx="120" ry="44" transform="rotate(-30 ${cx - 110} ${cy - 140})" fill="#fff" opacity=".10"/>
  </svg>`;
  const f = out(`public/dishes/${d.file}.webp`);
  if (await exists(f.replace(".webp", ".jpg"))) continue; // a real photo was dropped in — leave it alone
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(f);
}

console.log("Assets ready.");
