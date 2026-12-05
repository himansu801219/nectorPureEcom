// Emulated budget Android (4x CPU slowdown, Fast 4G): load the home page with 3D, scroll
// through the 3D sections and record frames per second in each.
import puppeteer from "puppeteer-core";
const base = process.argv[2] ?? "http://127.0.0.1:8787";
const cpu = Number(process.argv[3] ?? 4);
const browser = await puppeteer.launch({
  executablePath: (process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"),
  headless: "new",
  args: ["--no-sandbox", "--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-features=Vulkan"],
});
const page = await browser.newPage();
await page.setUserAgent("Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36");
await page.setViewport({ width: 393, height: 851, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true });
const cdp = await page.createCDPSession();
await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
await cdp.send("Network.enable");
await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 60, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 });
const t0 = Date.now();
await page.goto(base + "/?3d=1", { waitUntil: "load" });
const loadMs = Date.now() - t0;
const gpu = await page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2");
  const ext = gl?.getExtension("WEBGL_debug_renderer_info");
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
});
// First touch: this is what starts the 3D download on phones.
await page.touchscreen.tap(5, 400);
await page.evaluate(() => window.scrollBy(0, 1));
const started = Date.now();
await page.waitForFunction(() => /^(3d|fallback)/.test(document.documentElement.dataset.scene ?? ""), { timeout: 60000 }).catch(() => null);
const sceneState = await page.evaluate(() => document.documentElement.dataset.scene);
const readyMs = Date.now() - started;

async function measure(label, scroller) {
  await page.evaluate(() => {
    window.__f = 0;
    window.__run = true;
    const tick = () => { if (!window.__run) return; window.__f++; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const s = Date.now();
  await scroller();
  const secs = (Date.now() - s) / 1000;
  const frames = await page.evaluate(() => { window.__run = false; return window.__f; });
  return `${label}: ${(frames / secs).toFixed(1)} fps over ${secs.toFixed(1)} s`;
}
const scrollTo = (id) => page.evaluate((id) => document.getElementById(id)?.scrollIntoView({ block: "start" }), id);
const slowScroll = (px, steps) => async () => { for (let i = 0; i < steps; i++) { await page.evaluate((d) => window.scrollBy(0, d), px / steps); await new Promise((r) => setTimeout(r, 50)); } };
const idle = (ms) => () => new Promise((r) => setTimeout(r, ms));

const lines = [`GPU: ${gpu}`, `CPU slowdown ${cpu}x, Fast 4G. Page load ${loadMs} ms; after first tap, 3D state "${sceneState}" in ${readyMs} ms`];
await page.evaluate(() => window.scrollTo(0, 0));
lines.push(await measure("Hero, idle (pouch floating)", idle(3000)));
lines.push(await measure("Scroll hero → problem", slowScroll(1600, 40)));
for (const id of ["problem", "solution", "inside", "buy"]) {
  await scrollTo(id);
  await new Promise((r) => setTimeout(r, 400));
  lines.push(await measure(`Scroll through #${id}`, slowScroll(1400, 35)));
}
lines.push(`3D state at the end: "${await page.evaluate(() => document.documentElement.dataset.scene)}" (fallback:error = frame guard switched to the photo)`);
console.log(lines.join("\n"));
await browser.close();
