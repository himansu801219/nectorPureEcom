// Browser checks on a running build: console errors, horizontal overflow at 4 widths,
// every internal link, WhatsApp links, buy flow, no-JS rendering.
import { mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";
const base = process.argv[2] ?? "http://127.0.0.1:8787";
const shots = process.argv[3];
if (shots) mkdirSync(shots, { recursive: true });
const pages = ["/", "/about", "/contact", "/track", "/checkout", "/account", "/privacy-policy", "/refund-policy", "/shipping-policy", "/terms", "/nope-404"];
const widths = [360, 390, 768, 1280];
const out = [];
const log = (ok, msg) => out.push(`${ok ? "PASS" : "FAIL"}  ${msg}`);

const browser = await puppeteer.launch({ executablePath: (process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"), headless: "new", args: ["--no-sandbox"] });
const links = new Set();
const wa = new Set();
for (const w of widths) {
  for (const p of pages) {
    const page = await browser.newPage();
    const mobile = w < 768;
    await page.setViewport({ width: w, height: mobile ? 800 : 900, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(base + p + (p === "/" ? "?3d=0" : ""), { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1800));
    // Scroll through so lazy sections mount.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await new Promise((r) => setTimeout(r, 500));
    const info = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      links: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
      blank: [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.href),
      tiny: [...document.querySelectorAll("p, li, a, button, span, label")].filter((e) => e.offsetParent && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12).length,
    }));
    const is404 = p === "/nope-404";
    const realErrors = errors.filter((e) => !(is404 && /404/.test(e)));
    log(realErrors.length === 0, `${w}px ${p}: console errors ${realErrors.length}${realErrors.length ? " — " + realErrors[0].slice(0, 120) : ""}`);
    log(info.overflow <= 0, `${w}px ${p}: no sideways scroll (overflow ${info.overflow}px)`);
    log(info.blank.length === 0, `${w}px ${p}: new-tab links have noopener noreferrer`);
    if (info.tiny) out.push(`INFO  ${w}px ${p}: ${info.tiny} visible text elements under 12px`);
    info.links.forEach((h) => (/^https:\/\/wa\.me\//.test(h) ? wa.add(h) : h.startsWith("/") && links.add(h.split("#")[0] || "/")));
    if (shots && (p === "/" || p === "/checkout")) await page.screenshot({ path: `${shots}/${w}${p.replace(/\//g, "_") || "_home"}.png` });
    await page.close();
  }
}
for (const l of links) {
  const r = await fetch(base + l, { redirect: "manual" });
  log(r.status < 400, `internal link ${l} → ${r.status}`);
}
log(wa.size > 0 && [...wa].every((u) => /^https:\/\/wa\.me\/91\d{10}\?text=/.test(u)), `WhatsApp links well-formed (${wa.size} distinct)`);

// Buy flow: add to cart, go to checkout. Without Razorpay keys the Pay button is off and WhatsApp is offered.
{
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(base + "/?3d=0", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 2000));
  const added = await page.evaluate(() => { const b = document.getElementById("add-to-cart"); if (!b) return false; b.click(); return true; });
  await new Promise((r) => setTimeout(r, 800));
  const cartCount = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /cart/i.test(k)) ?? "") ?? "null"); } catch { return null; } });
  log(added, "Add to cart button found and clicked");
  out.push(`INFO  cart storage after add: ${JSON.stringify(cartCount)?.slice(0, 120)}`);
  await page.goto(base + "/checkout", { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1200));
  const co = await page.evaluate(() => ({
    text: document.body.innerText.slice(0, 4000),
    payDisabled: [...document.querySelectorAll("button")].filter((b) => /Pay securely/.test(b.textContent)).map((b) => b.disabled),
    wa: [...document.querySelectorAll('a[href^="https://wa.me/"]')].length,
  }));
  log(/₹/.test(co.text), "checkout shows the price in ₹");
  log(co.wa > 0, `checkout offers WhatsApp ordering (${co.wa} links)`);
  out.push(`INFO  checkout Pay button disabled states: ${JSON.stringify(co.payDisabled)} (disabled until Razorpay keys are set)`);
  await page.close();
}

// No JavaScript at all: product, price and WhatsApp still visible.
{
  const page = await browser.newPage();
  await page.setJavaScriptEnabled(false);
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(base + "/", { waitUntil: "load" });
  await new Promise((r) => setTimeout(r, 2500));
  const t = await page.evaluate(() => ({ text: document.body.innerText, wa: document.querySelectorAll('a[href^="https://wa.me/"]').length, img: [...document.images].some((i) => /pack-front/.test(i.currentSrc || i.src) && i.complete && i.naturalWidth > 0) }));
  log(/All-in-1/i.test(t.text) && /₹\s?149/.test(t.text), "without JavaScript: product name and price visible");
  log(t.wa > 0, "without JavaScript: WhatsApp order link present");
  log(t.img, "without JavaScript: pack photo shows");
  if (shots) await page.screenshot({ path: `${shots}/nojs_home.png` });
  await page.close();
}
await browser.close();
console.log(out.join("\n"));
console.log(`\n${out.filter((x) => x.startsWith("PASS")).length} passed, ${out.filter((x) => x.startsWith("FAIL")).length} failed`);
