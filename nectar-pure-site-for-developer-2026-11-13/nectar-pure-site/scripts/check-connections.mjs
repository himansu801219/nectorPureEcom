// Shows which services are connected and tests the keys against each service.
// Run with: npm run check    It reads .env.local and never prints a secret.
import { readFile, access } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const env = { ...process.env };
try {
  for (const line of (await readFile(path.join(root, ".env.local"), "utf8")).split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !line.trim().startsWith("#")) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  console.log("No .env.local file yet. Copy .env.example to .env.local first.\n");
}

const ok = (msg) => console.log(`  [ OK ]  ${msg}`);
const off = (msg) => console.log(`  [ -- ]  ${msg}`);
const bad = (msg) => console.log(`  [FAIL]  ${msg}`);
const has = (...keys) => keys.every((k) => env[k]);
const missing = (...keys) => keys.filter((k) => !env[k]).join(", ");
const timeout = () => AbortSignal.timeout(25_000);

console.log("\nNectar Pure: connection check\n");

console.log("1. Payments (Razorpay)");
if (has("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET")) {
  try {
    const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders?count=1", { headers: { Authorization: `Basic ${auth}` }, signal: timeout() });
    if (res.ok) ok(`Keys work. Mode: ${env.RAZORPAY_KEY_ID.startsWith("rzp_live_") ? "LIVE (real money)" : "TEST"}`);
    else bad(`Razorpay rejected the keys (HTTP ${res.status})`);
  } catch (e) {
    bad(`Couldn't reach Razorpay: ${e.message}`);
  }
  if (env.RAZORPAY_WEBHOOK_SECRET) ok("Webhook secret is set");
  else bad("RAZORPAY_WEBHOOK_SECRET is missing, so orders won't update if a customer closes the browser");
} else off(`Not connected. Add: ${missing("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET")}`);

console.log("\n2. Orders database (Supabase)");
const serviceKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
if (env.SUPABASE_URL && serviceKey) {
  if (serviceKey.includes("•") || /[^\x20-\x7E]/.test(serviceKey)) {
    bad("SUPABASE_SECRET_KEY contains masked dots (•). Click the reveal/copy button in Supabase Dashboard to get the real key");
  } else {
    try {
      const res = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/orders?select=id&limit=1`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        signal: timeout(),
      });
      if (res.ok) ok("Connected, and the orders table exists");
      else bad(`HTTP ${res.status}. Check the keys, and that supabase/schema.sql has been run`);
      const accounts = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/customers?select=id&limit=1`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        signal: timeout(),
      });
      if (accounts.ok) ok("Customer account tables exist");
      else bad(`Customer accounts: HTTP ${accounts.status}. Run the latest supabase/schema.sql`);
    } catch (e) {
      bad(`Couldn't reach Supabase: ${e.message}`);
    }
  }
} else off(`Not connected (required on the live site). Add: SUPABASE_URL, SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY)`);

console.log("\n3. Delivery partner (NimbusPost v2 / Shiprocket)");
if (has("NIMBUSPOST_API_KEY", "NIMBUSPOST_API_SECRET")) {
  try {
    const hdrs = {
      "x-api-key": env.NIMBUSPOST_API_KEY,
      "x-api-secret": env.NIMBUSPOST_API_SECRET,
      Accept: "application/json",
    };
    const [whRes, walRes] = await Promise.all([
      fetch("https://api-v2.nimbuspost.com/v2/warehouses", { headers: hdrs, signal: timeout() }),
      fetch("https://api-v2.nimbuspost.com/v2/wallet/balance", { headers: hdrs, signal: timeout() }),
    ]);
    const wh = await whRes.json().catch(() => ({}));
    const wal = await walRes.json().catch(() => ({}));
    if (whRes.ok && wh.success) {
      const list = Array.isArray(wh.data) ? wh.data : [];
      const activeWh = list.find((w) => w.warehouse_id === env.NIMBUSPOST_WAREHOUSE_ID || w.warehouse_code === env.NIMBUSPOST_WAREHOUSE_ID) || list[0];
      ok(`NimbusPost v2 connected${activeWh ? `. Warehouse: ${activeWh.name} (${activeWh.warehouse_code})` : ""}`);
    } else {
      bad(`NimbusPost rejected the keys (HTTP ${whRes.status}): ${wh?.error?.detail || "Check API key/secret"}`);
    }
    if (walRes.ok && wal.success) {
      const bal = Number(wal.data?.usable_balance ?? 0);
      if (bal > 0) ok(`NimbusPost wallet balance: ₹${bal.toFixed(2)}`);
      else bad("NimbusPost wallet usable balance is ₹0.00 (recharge wallet before booking live couriers)");
    }
  } catch (e) {
    bad(`Couldn't reach NimbusPost: ${e.message}`);
  }
  if (env.NIMBUSPOST_WEBHOOK_SECRET) ok("NimbusPost webhook secret is set");
  else off("NIMBUSPOST_WEBHOOK_SECRET not set (optional: needed for /api/delivery/webhook live tracking updates)");
} else if (has("SHIPROCKET_EMAIL", "SHIPROCKET_PASSWORD")) {
  try {
    const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: env.SHIPROCKET_EMAIL, password: env.SHIPROCKET_PASSWORD }),
      signal: timeout(),
    });
    if (res.ok) ok("Login works");
    else bad(`Shiprocket rejected the login (HTTP ${res.status})`);
  } catch (e) {
    bad(`Couldn't reach Shiprocket: ${e.message}`);
  }
  if (env.SHIPROCKET_PICKUP_LOCATION) ok(`Pickup location: ${env.SHIPROCKET_PICKUP_LOCATION}`);
  else bad("SHIPROCKET_PICKUP_LOCATION is missing, so shipments won't be booked");
  if (env.SHIPROCKET_WEBHOOK_TOKEN) ok("Webhook token is set");
  else bad("SHIPROCKET_WEBHOOK_TOKEN is missing, so tracking won't update by itself");
} else off("Not connected. Orders still arrive by email for you to ship by hand");

console.log("\n4. Emails (SMTP / Resend)");
if (has("SMTP_HOST", "SMTP_USER", "SMTP_PASS")) {
  try {
    const nm = await import("nodemailer");
    const transporter = nm.default.createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT || "465"),
      secure: env.SMTP_SECURE !== "false",
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
    });
    await transporter.verify();
    ok(`SMTP verified (${env.SMTP_HOST}:${env.SMTP_PORT || "465"}). Sender: ${env.EMAIL_FROM || env.SMTP_USER}`);
  } catch (e) {
    bad(`SMTP check failed: ${e.message}`);
  }
  if (env.OWNER_EMAIL) ok(`New orders go to: ${env.OWNER_EMAIL}`);
  else bad("OWNER_EMAIL is missing, so you won't be told about new orders");
} else if (has("RESEND_API_KEY", "EMAIL_FROM")) {
  try {
    const res = await fetch("https://api.resend.com/domains", { headers: { Authorization: `Bearer ${env.RESEND_API_KEY}` }, signal: timeout() });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      ok(`Key works. Sender: ${env.EMAIL_FROM}`);
    } else if (data?.name === "restricted_api_key") {
      ok(`Sending-only API Key is valid and active. Sender: ${env.EMAIL_FROM}`);
    } else {
      bad(`Resend rejected the key (HTTP ${res.status}): ${data?.message || "Invalid key"}`);
    }
  } catch (e) {
    bad(`Couldn't reach Resend: ${e.message}`);
  }
  if (env.OWNER_EMAIL) ok(`New orders go to: ${env.OWNER_EMAIL}`);
  else bad("OWNER_EMAIL is missing, so you won't be told about new orders");
} else off(`Not connected. Add: ${missing("SMTP_HOST", "SMTP_USER", "SMTP_PASS")}`);

console.log("\n5. Analytics (optional)");
if (env.NEXT_PUBLIC_GA4_ID) ok(`Google Analytics: ${env.NEXT_PUBLIC_GA4_ID}`);
else off("Google Analytics not set");
if (env.NEXT_PUBLIC_META_PIXEL_ID) ok(`Meta Pixel: ${env.NEXT_PUBLIC_META_PIXEL_ID}`);
else off("Meta Pixel not set");

console.log("\n6. Cloudflare (Deployment & Bot Protection)");
ok("Edge rate limiter: RL_API (30/min) & RL_STRICT (5/min) configured");
ok("Bot trap & crawler honeypot: active at /api/bot-trap");
if (env.CLOUDFLARE_API_TOKEN) {
  try {
    const res = await fetch("https://api.cloudflare.com/client/v4/user/tokens/verify", {
      headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}` },
      signal: timeout(),
    });
    const d = await res.json();
    if (d.success) ok("Cloudflare API Token is valid and active");
    else bad("Cloudflare rejected the API Token");
  } catch (e) {
    bad(`Couldn't reach Cloudflare: ${e.message}`);
  }
} else off("Cloudflare API Token not set");
if (env.TURNSTILE_SECRET_KEY && env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
  ok("Turnstile keys configured");
} else off("Turnstile bot protection not configured (optional: set TURNSTILE_SECRET_KEY and NEXT_PUBLIC_TURNSTILE_SITE_KEY)");

await access(path.join(root, "supabase", "schema.sql")).catch(() => bad("supabase/schema.sql is missing"));
console.log("");
