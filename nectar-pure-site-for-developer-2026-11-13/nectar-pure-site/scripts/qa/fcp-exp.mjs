// Cold-start first-paint time of the home page with parts switched off (CSS injected into the HTML itself).
import puppeteer from "puppeteer-core";
const url = process.argv[2] ?? "http://localhost:3001/";
const only = process.argv[3];
const all = {
  normal: "",
  noPreloader: ".preloader{display:none!important}",
  noGrain: ".grain::after{display:none!important}",
  noFilters: "*,*::before,*::after{filter:none!important;backdrop-filter:none!important}",
  noImages: "img{display:none!important}",
  heroOnly: "main > *:not(#top), footer{display:none!important}",
  bodyHidden: "body > *{display:none!important}",
  noAnim: "*,*::before,*::after{animation:none!important;transition:none!important}",
  sysFonts: "*,*::before,*::after{font-family:Arial,sans-serif!important}",
  noGradients: "*,*::before,*::after{background-image:none!important}",
  minimal: "*,*::before,*::after{font-family:Arial!important;background-image:none!important;filter:none!important;backdrop-filter:none!important;animation:none!important;box-shadow:none!important;mask:none!important;clip-path:none!important} img{display:none!important} .preloader{display:none!important}",
};
const variants = only ? Object.fromEntries(only.split(",").map((k) => [k, all[k]])) : all;
const html = await (await fetch(url)).text();
for (const [name, css] of Object.entries(variants)) {
  const times = [];
  for (let i = 0; i < 3; i++) {
    const browser = await puppeteer.launch({ executablePath: (process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"), headless: "new", args: ["--no-sandbox"] });
    const page = await browser.newPage();
    await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (r) => {
      if (r.url() === url) r.respond({ status: 200, contentType: "text/html", body: html.replace("</head>", `<style>${css}</style></head>`) });
      else r.continue();
    });
    await page.goto(url, { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, 800));
    await page.setJavaScriptEnabled(true);
    times.push(Math.round(await page.evaluate(() => performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1)));
    await browser.close();
  }
  console.log(name.padEnd(14), times.join(", "));
}
