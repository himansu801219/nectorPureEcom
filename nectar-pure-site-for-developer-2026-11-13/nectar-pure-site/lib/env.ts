import "server-only";

const read = (k: string) => (process.env[k] ?? "").trim();
const isProd = process.env.NODE_ENV === "production";

const rawServiceKey = read("SUPABASE_SECRET_KEY") || read("SUPABASE_SERVICE_ROLE_KEY");
const isServiceKeyMasked = rawServiceKey.includes("•") || /[^\x20-\x7E]/.test(rawServiceKey);

if (isServiceKeyMasked && !isProd) {
  console.warn("[env] SUPABASE_SECRET_KEY contains masked characters (•). Please paste the unmasked key from your Supabase Dashboard.");
}

export const env = {
  razorpayKeyId: read("RAZORPAY_KEY_ID"),
  razorpayKeySecret: read("RAZORPAY_KEY_SECRET"),
  razorpayWebhookSecret: read("RAZORPAY_WEBHOOK_SECRET"),
  supabaseUrl: read("SUPABASE_URL"),
  supabaseServiceKey: isServiceKeyMasked ? "" : rawServiceKey,
  supabasePublishableKey: read("SUPABASE_PUBLISHABLE_KEY"),
  supabaseJwksUrl: read("SUPABASE_JWKS_URL"),
  resendKey: read("RESEND_API_KEY"),
  smtpHost: read("SMTP_HOST"),
  smtpPort: Number(read("SMTP_PORT") || "465"),
  smtpSecure: read("SMTP_SECURE") !== "false",
  smtpUser: read("SMTP_USER"),
  smtpPass: read("SMTP_PASS"),
  emailFrom: read("EMAIL_FROM") || (read("SMTP_USER") ? `Nectar Pure <${read("SMTP_USER")}>` : ""),
  ownerEmail: read("OWNER_EMAIL") || read("SMTP_USER"),
  shiprocketEmail: read("SHIPROCKET_EMAIL"),
  shiprocketPassword: read("SHIPROCKET_PASSWORD"),
  shiprocketPickup: read("SHIPROCKET_PICKUP_LOCATION"),
  shiprocketWebhookToken: read("SHIPROCKET_WEBHOOK_TOKEN"),
  nimbuspostApiKey: read("NIMBUSPOST_API_KEY"),
  nimbuspostApiSecret: read("NIMBUSPOST_API_SECRET"),
  nimbuspostWebhookSecret: read("NIMBUSPOST_WEBHOOK_SECRET"),
  nimbuspostWarehouseId: read("NIMBUSPOST_WAREHOUSE_ID") || "WH-001",
  cloudflareApiToken: read("CLOUDFLARE_API_TOKEN"),
  cloudflareApiKey: read("CLOUDFLARE_API_KEY"),
  // Local testing only: point the integrations at a stand-in server. Ignored in production.
  // Who may sign in to /admin: comma-separated emails, e.g. "owner@x.com, manager@x.com".
  adminEmails: read("ADMIN_EMAILS")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)),
  razorpayApi: (!isProd && read("TEST_RAZORPAY_API")) || "https://api.razorpay.com/v1",
  shiprocketApi: (!isProd && read("TEST_SHIPROCKET_API")) || "https://apiv2.shiprocket.in/v1/external",
  nimbuspostApi: (!isProd && read("TEST_NIMBUSPOST_API")) || "https://api-v2.nimbuspost.com",
  isProd,
};

const onlinePayments = Boolean(env.razorpayKeyId && env.razorpayKeySecret);
const database = Boolean(env.supabaseUrl && env.supabaseServiceKey);
const smtpEmail = Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
const resendEmail = Boolean(env.resendKey && env.emailFrom);
const email = smtpEmail || resendEmail;
const nimbuspost = Boolean(env.nimbuspostApiKey && env.nimbuspostApiSecret);
const shiprocket = Boolean(env.shiprocketEmail && env.shiprocketPassword && env.shiprocketPickup);

// Each integration switches on by itself as soon as its keys are present.
export const features = {
  onlinePayments,
  database,
  email,
  // Sign-in needs a place to keep profiles and a way to email codes. Locally both have stand-ins.
  accounts: !isProd || (database && email),
  delivery: nimbuspost || shiprocket,
  nimbuspost,
  shiprocket,
  // The admin panel needs the database, email (sign-in codes) and at least one admin email.
  // On your own computer it always works, with stand-ins for all three.
  admin: !isProd || (database && email && env.adminEmails.length > 0),
  // Local development only: lets a whole order be tried before Razorpay is connected. Never on the live site.
  testPayments: !isProd && !onlinePayments,
};

/** Razorpay mode, so a live/test mix-up is obvious. */
export const razorpayMode = env.razorpayKeyId.startsWith("rzp_live_") ? "live" : "test";
