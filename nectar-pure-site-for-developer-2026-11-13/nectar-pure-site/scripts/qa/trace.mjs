// Summarise main-thread work in a Lighthouse trace up to a cut-off (ms after navigation).
import { readFileSync } from "node:fs";
const [file, cutArg] = process.argv.slice(2);
const cut = Number(cutArg ?? 800);
const raw = JSON.parse(readFileSync(file, "utf8"));
const ev = raw.traceEvents ?? raw;
const nav = ev.find((e) => e.name === "navigationStart" && String(e.args?.data?.documentLoaderURL ?? "").startsWith("http") && e.args?.data?.isLoadingMainFrame);
console.log("nav", nav?.args?.data?.documentLoaderURL, "pid", nav?.pid);
const t0 = nav.ts;
const main = ev.find((e) => e.name === "thread_name" && e.args?.name === "CrRendererMain" && e.pid === nav.pid);
const tid = main?.tid;
const ms = (ts) => ((ts - t0) / 1000).toFixed(0);
const tasks = ev.filter((e) => e.pid === nav.pid && e.tid === tid && e.ph === "X" && e.name === "RunTask" && e.ts >= t0 && e.ts - t0 < cut * 1000 && e.dur > 8000);
for (const t of tasks) {
  const inner = ev.filter((e) => e.pid === nav.pid && e.tid === tid && e.ph === "X" && e.ts >= t.ts && e.ts < t.ts + t.dur && e.name !== "RunTask" && e.dur > 3000);
  const top = inner.sort((a, b) => b.dur - a.dur).slice(0, 5).map((e) => `${e.name}${e.args?.data?.url ? "(" + e.args.data.url.split("/").pop() + ")" : ""}:${(e.dur / 1000).toFixed(0)}`);
  console.log(`task @${ms(t.ts)}ms ${(t.dur / 1000).toFixed(0)}ms  ${top.join(" | ")}`);
}
for (const name of ["firstPaint", "firstContentfulPaint", "largestContentfulPaint::Candidate", "MarkLoad", "MarkDOMContent"]) {
  ev.filter((e) => e.name === name && e.pid === nav.pid).forEach((e) => console.log(name, ms(e.ts), e.args?.data?.type ?? "", e.args?.data?.size ?? ""));
}
const frames = ev.filter((e) => e.pid === nav.pid && (e.name === "Commit" || e.name === "Paint") && e.ts - t0 < cut * 1000);
console.log("paints/commits before cut:", frames.map((e) => `${e.name}@${ms(e.ts)}`).join(" "));
