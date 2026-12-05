// Admin security checks against a running site. Usage: node admin-security.mjs http://localhost:3000 [adminEmail] [nonAdminEmail]
const base = process.argv[2] ?? "http://localhost:3000";
const adminEmail = process.argv[3] ?? "owner@example.com";
const outsider = process.argv[4];
const out = [];
const check = (name, ok, info = "") => out.push(`${ok ? "PASS" : "FAIL"}  ${name}${info ? "  — " + info : ""}`);
const req = (p, init = {}) => fetch(base + p, { redirect: "manual", ...init });
const jpost = (p, body, headers = {}) => req(p, { method: "POST", headers: { "content-type": "application/json", origin: base, ...headers }, body: JSON.stringify(body) });

// 1. Not signed in
for (const p of ["/admin", "/admin/orders", "/admin/orders/NP-ABCDEF", "/admin/customers", "/admin/messages", "/admin/activity", "/admin/settings", "/admin/orders/new"]) {
  const r = await req(p);
  const loc = r.headers.get("location") ?? "";
  const body = r.status === 200 ? await r.text() : "";
  check(`${p} without sign-in → sign-in page`, (r.status >= 300 && r.status < 400 && loc.includes("/admin/login")) || (r.status === 200 && body.includes("admin-email") && !body.includes("Waiting to ship")), `${r.status} ${loc}`);
}
for (const [p, body] of [["/api/admin/orders/NP-ABCDEF", { action: "refunded" }], ["/api/admin/orders/new", {}], ["/api/admin/messages/00000000-0000-4000-8000-000000000000", { action: "delete" }]]) {
  const r = await jpost(p, body);
  check(`POST ${p} without sign-in → 401`, r.status === 401, String(r.status));
}
let r = await req("/api/admin/orders/export");
check("CSV export without sign-in → 401", r.status === 401, String(r.status));
r = await req("/api/admin/orders/export", { headers: { cookie: "np_admin=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA; __Host-np_admin=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" } });
check("CSV export with a made-up session cookie → 401", r.status === 401, String(r.status));
r = await req("/admin", { headers: { cookie: "np_admin=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" } });
check("Dashboard with a made-up session cookie → sign-in", r.status >= 300 && (r.headers.get("location") ?? "").includes("/admin/login"), String(r.status));

// 2. Headers on admin pages
r = await req("/admin/login");
check("admin pages: no-store", /no-store/.test(r.headers.get("cache-control") ?? ""), r.headers.get("cache-control") ?? "");
check("admin pages: noindex header", /noindex/.test(r.headers.get("x-robots-tag") ?? ""), r.headers.get("x-robots-tag") ?? "");
const loginHtml = await r.text();
check("admin pages: robots noindex meta", /<meta name="robots" content="noindex/.test(loginHtml));
check("admin pages: no shop analytics or cart", !/googletagmanager|fbevents|Open cart/.test(loginHtml));
const robots = await (await req("/robots.txt")).text();
check("robots.txt disallows /admin", /Disallow: \/admin/.test(robots));

// 3. Sign in (dev shows the code), then cross-site and cookie checks
r = await jpost("/api/admin/login/code", { email: adminEmail }, { "x-forwarded-for": "10.9.0.1" });
const codeRes = await r.json();
check("code request accepted", r.status === 200, String(r.status));
r = await jpost("/api/admin/login/code", { email: adminEmail }, { origin: "https://evil.example", "x-forwarded-for": "10.9.0.2" });
check("code request from another website → 403", r.status === 403, String(r.status));
let cookie = "";
if (codeRes.devCode) {
  r = await jpost("/api/admin/login/verify", { email: adminEmail, code: codeRes.devCode }, { "x-forwarded-for": "10.9.0.1" });
  const set = r.headers.get("set-cookie") ?? "";
  cookie = set.split(";")[0];
  check("correct code signs in", r.status === 200 && /np_admin=/.test(set), String(r.status));
  check("session cookie is HttpOnly + SameSite=Strict", /HttpOnly/i.test(set) && /SameSite=Strict/i.test(set), set.replace(/=[\w-]{43}/, "=…"));
  r = await jpost("/api/admin/login/verify", { email: adminEmail, code: codeRes.devCode }, { "x-forwarded-for": "10.9.0.1" });
  check("same code can't be used twice", r.status === 400, String(r.status));
}
if (cookie) {
  r = await jpost("/api/admin/orders/NP-ABCDEF", { action: "refunded" }, { cookie, origin: "https://evil.example" });
  check("signed-in admin, request from another website → 403", r.status === 403, String(r.status));
  r = await req("/admin", { headers: { cookie } });
  check("signed-in admin sees dashboard", r.status === 200 && (await r.text()).includes("Waiting to ship"), String(r.status));
  r = await jpost("/api/admin/logout", {}, { cookie });
  check("sign out", r.status === 200 && /Max-Age=0/i.test(r.headers.get("set-cookie") ?? ""), String(r.status));
  r = await req("/admin", { headers: { cookie } });
  check("old cookie is useless after sign-out", r.status >= 300 && (r.headers.get("location") ?? "").includes("/admin/login"), String(r.status));
}

// 4. Guessing codes: after 5 wrong tries the code is dead
r = await jpost("/api/admin/login/code", { email: adminEmail }, { "x-forwarded-for": "10.9.0.3" });
const second = await r.json();
if (second.devCode) {
  const wrong = second.devCode === "111111" ? "222222" : "111111";
  for (let i = 0; i < 5; i++) await jpost("/api/admin/login/verify", { email: adminEmail, code: wrong }, { "x-forwarded-for": `10.9.1.${i}` });
  r = await jpost("/api/admin/login/verify", { email: adminEmail, code: second.devCode }, { "x-forwarded-for": "10.9.2.1" });
  check("after 5 wrong codes even the right code is refused", r.status === 400, String(r.status));
} else out.push(`INFO  second code not issued (${r.status}: ${JSON.stringify(second)}) — resend limit of 1 per minute`);

// 5. Rate limit on code requests
const statuses = [];
for (let i = 0; i < 7; i++) statuses.push((await jpost("/api/admin/login/code", { email: `x${i}@example.com` }, { "x-forwarded-for": "10.9.3.3" })).status);
check("code requests rate-limited per IP", statuses.includes(429), statuses.join(","));

// 6. Outsider email (only meaningful when ADMIN_EMAILS is set)
if (outsider) {
  r = await jpost("/api/admin/login/code", { email: outsider }, { "x-forwarded-for": "10.9.4.4" });
  const j = await r.json();
  check("non-admin email: same answer, but no code issued", r.status === 200 && !j.devCode, `${r.status} ${JSON.stringify(j)}`);
}

console.log(out.join("\n"));
console.log(`\n${out.filter((x) => x.startsWith("PASS")).length}/${out.filter((x) => !x.startsWith("INFO")).length} passed`);
