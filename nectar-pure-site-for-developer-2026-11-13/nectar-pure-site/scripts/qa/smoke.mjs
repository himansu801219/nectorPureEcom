// Smoke test of a running build: pages, redirects, headers, API guards. Usage: node smoke.mjs http://127.0.0.1:8787
const base = process.argv[2] ?? "http://127.0.0.1:8787";
const results = [];
const check = (name, ok, info = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${info ? "  — " + info : ""}`);
const get = (p, init = {}) => fetch(base + p, { redirect: "manual", ...init });

// Pages
for (const p of ["/", "/about", "/contact", "/track", "/checkout", "/account", "/privacy-policy", "/refund-policy", "/shipping-policy", "/terms", "/sitemap.xml", "/robots.txt", "/manifest.webmanifest", "/opengraph-image.png", "/icon.png"]) {
  const r = await get(p);
  check(`GET ${p} → 200`, r.status === 200, String(r.status));
}
const nf = await get("/no-such-page-xyz");
const nfBody = await nf.text();
check("Unknown page → 404 with custom page", nf.status === 404 && nfBody.includes("wandered off"), String(nf.status));
check("404 page leaks no stack trace", !/at\s+\w+\s+\(|node_modules|Error:/.test(nfBody));

// Redirects
for (const [from, to] of [["/privacy", "/privacy-policy"], ["/contact-us", "/contact"], ["/terms-and-conditions", "/terms"], ["/shop", "/#buy"]]) {
  const r = await get(from);
  const loc = r.headers.get("location") ?? "";
  check(`${from} → 301 ${to}`, r.status === 301 && loc.endsWith(to), `${r.status} ${loc}`);
}

// Headers on a page and on a static file
const home = await get("/");
const homeHtml = await home.text();
const want = ["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options"];
for (const h of want) check(`page header ${h}`, home.headers.has(h), (home.headers.get(h) ?? "").slice(0, 60));
check("CSP has frame-ancestors 'none'", (home.headers.get("content-security-policy") ?? "").includes("frame-ancestors 'none'"));
check("page Cache-Control is short (no long max-age)", !/max-age=(\d{5,})/.test(home.headers.get("cache-control") ?? "") || /s-maxage/.test(home.headers.get("cache-control") ?? ""), home.headers.get("cache-control") ?? "(none)");
check("no X-Powered-By", !home.headers.has("x-powered-by"));
const js = homeHtml.match(/\/_next\/static\/chunks\/[^"]+\.js/)?.[0];
if (js) {
  const r = await get(js);
  check("static JS cached 1 year, immutable", /max-age=31536000/.test(r.headers.get("cache-control") ?? "") && /immutable/.test(r.headers.get("cache-control") ?? ""), r.headers.get("cache-control") ?? "");
  check("static JS has nosniff + HSTS", r.headers.has("x-content-type-options") && r.headers.has("strict-transport-security"));
  const map = await get(js + ".map");
  check("no public source map", map.status === 404 || map.status >= 300, String(map.status));
}
check("no http:// mixed-content URLs in page", !/(src|href)="http:\/\//.test(homeHtml));
check("Product JSON-LD with INR price", /"@type":"Product"/.test(homeHtml) && /"priceCurrency":"INR"/.test(homeHtml));
check("canonical present", /<link rel="canonical"/.test(homeHtml));
check("og:image present", /property="og:image"/.test(homeHtml));
check("FSSAI number in footer", /Lic\. No\./.test(homeHtml));
check("WhatsApp link present", /https:\/\/wa\.me\/\d+/.test(homeHtml));
check("price shown in HTML without JS", /₹\s?149|&#x20B9;149|₹149/.test(homeHtml));

// Image optimisation
const img = await get("/_next/image?url=%2Fproduct%2Fpack-front.webp&w=640&q=75", { headers: { accept: "image/avif,image/webp,*/*" } });
check("next/image optimiser works", img.status === 200 && /image\//.test(img.headers.get("content-type") ?? ""), `${img.status} ${img.headers.get("content-type")}`);

// API guards
const post = (p, body, headers = {}) => get(p, { method: "POST", headers: { "content-type": "application/json", origin: base, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
let r = await post("/api/contact", { name: "Test", email: "t@example.com", message: "hello there" }, { origin: "https://evil.example" });
check("cross-site POST blocked (403)", r.status === 403, String(r.status));
r = await post("/api/contact", "x".repeat(20000));
check("oversized / non-JSON body rejected (400)", r.status === 400, String(r.status));
r = await post("/api/contact", { name: "<script>", email: "bad", message: "x" });
check("invalid contact input rejected (422)", r.status === 422, String(r.status));
r = await post("/api/razorpay/order", { customer: {}, pouches: 1, clientTotal: 1 });
check("order with bad data rejected (4xx/503)", r.status >= 400 && r.status < 600, String(r.status));
r = await post("/api/razorpay/webhook", { event: "payment.captured" }, { "x-razorpay-signature": "forged" });
check("forged Razorpay webhook rejected", r.status >= 400, String(r.status));
r = await get("/api/test-payment", { method: "POST", headers: { "content-type": "application/json", origin: base }, body: "{}" });
check("test-payment route disabled in production (404)", r.status === 404, String(r.status));
r = await get("/api/pincode?pin=abc");
check("pincode input validated (400)", r.status === 400, String(r.status));
const apiHdr = await get("/api/pincode?pin=abc");
check("API answers are no-store", /no-store/.test(apiHdr.headers.get("cache-control") ?? ""), apiHdr.headers.get("cache-control") ?? "");
const errBody = await (await post("/api/contact", "{bad json")).text();
check("API errors reveal no internals", !/stack|node_modules|TypeError|at \w+/.test(errBody), errBody.slice(0, 80));

console.log(results.join("\n"));
console.log(`\n${results.filter((x) => x.startsWith("PASS")).length}/${results.length} passed`);
