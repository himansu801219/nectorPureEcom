// Rebuilds the tiny Hindi tagline font in public/fonts/ from the full Mukta
// Devanagari files in assets/fonts/. Run it after changing taglineHindi:
//   npm run fonts
// Mukta is licensed under the SIL Open Font License 1.1 (fonts.google.com/specimen/Mukta).
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const root = fileURLToPath(new URL("..", import.meta.url));
const copy = await readFile(`${root}content/site-copy.ts`, "utf8");
const tagline = /taglineHindi:\s*"([^"]+)"/.exec(copy)?.[1];
if (!tagline) throw new Error("taglineHindi not found in content/site-copy.ts");

await mkdir(`${root}public/fonts`, { recursive: true });
for (const weight of ["500", "700"]) {
  const src = await readFile(`${root}assets/fonts/mukta-${weight}-devanagari.woff2`);
  const out = await subsetFont(src, ` ${tagline}`, { targetFormat: "woff2" });
  await writeFile(`${root}public/fonts/mukta-${weight}-tagline.woff2`, out);
  console.log(`Mukta ${weight}: ${src.length} → ${out.length} bytes for "${tagline}"`);
}
