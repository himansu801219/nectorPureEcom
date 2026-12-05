# Put the website live on Cloudflare: step by step

For the owner. No coding needed. It takes about an hour the first time.

**What you need:** a free GitHub account, a free Cloudflare account, and your domain (for example `nectarpurelifestyle.com`). For payments you also need your Razorpay, Supabase and other keys (step 3).

**How it works:** your website folder lives on GitHub. Cloudflare watches it. Every time you save a change to GitHub, Cloudflare rebuilds and updates the live site within 2–4 minutes.

> Cloudflare's screens change from time to time. If a button has a slightly different name, look for the closest match.

---

## Step 1: Put the folder on GitHub (private)

The easiest way is **GitHub Desktop**:

1. Create an account at https://github.com (free).
2. Install GitHub Desktop from https://desktop.github.com and sign in.
3. **File → Add local repository…** → choose the `nectar-pure-site` folder → **Add repository**. It already has its version history.
4. Click **Publish repository**. Keep **"Keep this code private" ticked**. Click **Publish**.

Your `.env.local` file (with your keys) is never uploaded: the project is set up to skip it. Check by opening the repository on github.com: there must be no `.env.local` file.

## Step 2: Connect Cloudflare to GitHub

1. Create an account at https://dash.cloudflare.com (free plan).
2. In the left menu, click **Workers & Pages** → **Create** (or **Create application**) → **Import a repository** (sometimes shown as **Connect to Git**).
3. Click **Connect GitHub**, allow access to the `nectar-pure-site` repository only, and select it.
4. Fill in the build settings:

   | Setting | Value |
   | --- | --- |
   | Project / Worker name | `nectar-pure` (must match `name` in `wrangler.jsonc`) |
   | Production branch | `main` |
   | Build command | `npm run cf:build` |
   | Deploy command | `npx opennextjs-cloudflare deploy` |
   | Non-production branch deploy command (if asked) | `npx opennextjs-cloudflare upload` |
   | Root directory / path | `/` (leave empty) |

   There is no separate "output folder" to type: `wrangler.jsonc` already tells Cloudflare to use `.open-next`.
5. Before the first deploy, open **Build variables** (on the same screen, or after creating the project: **Settings → Build → Variables and secrets**) and add the variables in step 3.
6. Click **Deploy**. The first build takes about 3–5 minutes. You get a test address like `nectar-pure.<your-name>.workers.dev`. Open it and check the site.

## Step 3: Add your settings and keys

Every setting is listed in `.env.example`. Add each one **in two places**, because some are needed while building and some while running:

- **Build:** Workers & Pages → `nectar-pure` → **Settings → Build → Variables and secrets**.
- **Running site:** Workers & Pages → `nectar-pure` → **Settings → Variables and Secrets** → **Add**. Choose type **Secret** for anything marked secret below.

| Name | Value | Secret? |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://nectarpurelifestyle.com` (your domain, no `/` at the end; use the workers.dev address until the domain is ready) | No |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `919334691830` (digits only) | No |
| `RAZORPAY_KEY_ID` | from Razorpay → Settings → API Keys | Yes |
| `RAZORPAY_KEY_SECRET` | from Razorpay → Settings → API Keys | Yes |
| `RAZORPAY_WEBHOOK_SECRET` | the secret you type when adding the webhook (step 7) | Yes |
| `SUPABASE_URL` | Supabase → Project → Settings → API | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project → Settings → API (service_role) | Yes |
| `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION`, `SHIPROCKET_WEBHOOK_TOKEN` | see README section 3 | Yes |
| `RESEND_API_KEY` | Resend → API Keys | Yes |
| `EMAIL_FROM` | for example `Nectar Pure <orders@nectarpurelifestyle.com>` | No |
| `OWNER_EMAIL` | where order and contact emails go | No |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | step 5 | No (it is public) |
| `TURNSTILE_SECRET_KEY` | step 5 | Yes |
| `ADMIN_EMAILS` | emails allowed into the admin panel, comma-separated, e.g. `owner@gmail.com, manager@gmail.com` (see ADMIN.md) | Yes |
| `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID` | only if you use Google Analytics / Meta Pixel | No |

**Rules:**
- Anything starting with `NEXT_PUBLIC_` is visible to visitors. Never put a secret in one.
- After adding or changing any setting, **redeploy**: Workers & Pages → `nectar-pure` → **Deployments** → ⋯ on the latest → **Retry deployment**, or save any change to GitHub.
- Never paste keys into WhatsApp, email or chat.

## Step 4: Add your domain

1. If your domain isn't on Cloudflare yet: Cloudflare home → **Add a domain** → type your domain → choose the **Free** plan. Cloudflare shows you two **nameservers**.
2. Log in where you bought the domain (GoDaddy, Hostinger, etc.), find **Nameservers**, choose **Custom**, and paste Cloudflare's two nameservers. This can take from a few minutes to 24 hours. Cloudflare emails you when it's active.
3. Workers & Pages → `nectar-pure` → **Settings → Domains & Routes → Add → Custom domain** → type `nectarpurelifestyle.com` → **Add**.
4. Change `NEXT_PUBLIC_SITE_URL` to `https://nectarpurelifestyle.com` in both places from step 3, then redeploy.

## Step 5: Turn on Turnstile (bot check for forms)

1. Cloudflare home → **Turnstile** (left menu; sometimes under **Application security**) → **Add widget**.
2. Name: `Nectar Pure forms`. Hostnames: `nectarpurelifestyle.com` (and your `workers.dev` address while testing). Widget mode: **Managed**. Click **Create**.
3. Copy the **Site key** into `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **Secret key** into `TURNSTILE_SECRET_KEY` (step 3, both places). Redeploy.
4. Test: send yourself a message from the Contact page. Most people see no check at all.

## Step 6: Security switches in Cloudflare (your domain's settings)

Open Cloudflare home → click your domain:

1. **Always Use HTTPS:** **SSL/TLS → Edge Certificates → Always Use HTTPS → On**. On the same page, set **Minimum TLS Version** to **TLS 1.2**.
2. **Bot Fight Mode & Bot Trap:**
   - In Cloudflare Dashboard: **Security → Bots → Bot Fight Mode → On**.
   - Built into the website: An invisible honeypot bot trap runs at `/api/bot-trap`. It is blocked in `robots.txt` and hidden from human visitors. Any automated rogue bot or scraper that crawls it has its IP banned from all `/api/` endpoints for 24 hours.
   - Form Honeypots: Form spam submissions (filling hidden trap fields like `website` or `company`) are trapped silently and dropped without executing server or email actions.
   - Cloudflare Threat Score Inspection: Requests with high threat scores (`cf-threat-score >= 50`) are rejected at the edge.
   **Important:** on the free plan, Bot Fight Mode can occasionally challenge Razorpay and Shiprocket webhooks. If webhooks show as failed in Razorpay, add a WAF skip rule for `/api/razorpay/webhook` or turn Bot Fight Mode off.
3. **www → main domain:**
   - **DNS → Records → Add record:** Type `AAAA`, Name `www`, IPv6 address `100::`, Proxy status **Proxied** (orange cloud) → Save.
   - **Rules → Redirect Rules → Create rule → choose the template "Redirect from WWW to root"** (or create one: when hostname equals `www.nectarpurelifestyle.com`, redirect to `https://nectarpurelifestyle.com` + path, status 301, keep query string) → Deploy.
4. **Cloudflare Rate Limiting:**
   - **Workers Edge Rate Limiting:** The site has global edge rate limit bindings configured in `wrangler.jsonc` (`RL_API` at 30 req/min and `RL_STRICT` at 5 req/min for auth/contact).
   - **Cloudflare WAF Rule (optional, recommended):** **Security → WAF → Rate limiting rules** (free plan includes 1 rule). When URI path starts with `/api/`, rate limit to 60 requests per 1 minute per IP, block for 60 seconds.

## Step 7: Point Razorpay and Shiprocket at the live site

- Razorpay → Settings → **Webhooks → Add**: URL `https://nectarpurelifestyle.com/api/razorpay/webhook`, a secret of your choice (also in `RAZORPAY_WEBHOOK_SECRET`), events `payment.captured`, `payment.failed`, `order.paid`.
- Shiprocket → Settings → API → **Webhooks**: URL `https://nectarpurelifestyle.com/api/delivery/webhook`, token = your `SHIPROCKET_WEBHOOK_TOKEN`.

## Step 7b: Switch on the admin panel

1. Supabase → **SQL Editor** → paste the whole of `supabase/schema.sql` → **Run**. Safe to run again; do it after every update that changes this file.
2. Make sure `ADMIN_EMAILS`, the Supabase keys and the Resend keys are set (step 3), then redeploy.
3. Open `https://nectarpurelifestyle.com/admin` and sign in with the code sent to your email. How to use it: [ADMIN.md](ADMIN.md).

## Step 8: Final checks after going live

Work through [MANUAL-CHECKLIST.md](MANUAL-CHECKLIST.md), section "After launch". Most importantly:

1. https://securityheaders.com → type your domain → expect **A** (the CSP allows inline scripts, which Next.js needs, so A+ may not show).
2. https://pagespeed.web.dev → type your domain → note the mobile and desktop scores.
3. Place one small real order with test keys, then with live keys.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Build fails with "Your Worker exceeded the size limit" | The server code is 2.64 MB of the 3 MB free limit. Remove big new libraries, or switch to Workers Paid (US$5/month). |
| Product photos don't show on the live site | Cloudflare home → **Images** → make sure Images/transformations are enabled for your account. If that's not possible, ask a developer to set `images.unoptimized: true` in `next.config.ts` (photos still show, just not resized per phone). |
| Pay button stays grey on the live site | `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are missing in **Build** variables, or you didn't redeploy after adding them. |
| Contact form says "Please confirm you're human" | The Turnstile keys don't match each other, or your domain isn't in the widget's hostname list. |
| Something broke after an update | Workers & Pages → `nectar-pure` → **Deployments** → choose the last good one → **Rollback**. Then see UPDATING.md. |

## For a developer: run the Cloudflare version locally

```bash
npm run cf:preview
```

This builds and serves the site at http://localhost:8787 inside Cloudflare's real runtime. Keys for local testing go in `.dev.vars`, using the same names as `.env.local`. On Windows it works, but OpenNext recommends WSL.
