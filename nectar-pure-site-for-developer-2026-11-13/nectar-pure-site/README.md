# Nectar Pure: All-in-1 Masala website

Animated single-product store for **Nectar Pure All-in-1 Masala**, selling in India (prepaid only).
Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS 4 · GSAP + ScrollTrigger · Lenis · Framer Motion ·
React Three Fiber · Zustand · React Hook Form + Zod · Razorpay · Supabase · Shiprocket · Resend.

**Owner?** Read [START-HERE.md](START-HERE.md) instead. This file is the developer handover.

> `AGENTS.md`: this Next.js version has breaking changes. Read `node_modules/next/dist/docs/` before relying on an unfamiliar API.

---

## 1. Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

On Windows, `Open Website.bat` does all of this and opens http://localhost:3000.

Without keys, the site still runs locally:

- Orders are kept **in memory** (development only). Production refuses orders without a database.
- **Test payment mode:** checkout opens a stand-in payment screen, so a full order can be placed through to confirmation and tracking. See below.
- Emails are logged to the terminal.
- Sample review blocks appear with a note. They are compiled out of production builds.

URL switches: `/?3d=0` forces the static version, `/?3d=1` forces 3D on a low-end device.

### Test payment mode

Active when `features.testPayments` is true: not a production build, and no Razorpay keys.

- `app/api/test-payment/route.ts` creates and settles orders. It returns 404 in production and once Razorpay keys exist.
- `app/checkout/TestPaymentDialog.tsx` is compiled out of production builds.
- Test orders have a `test_` payment ID, use `testShipment()` and never reach the delivery partner, even when it is connected. Emails get a `[TEST]` subject prefix.

**In production without Razorpay keys**, the Pay button is disabled and WhatsApp ordering is offered.

### Customer accounts

Sign-in is by one-time email code (`lib/account.ts`, `app/api/account/*`, `app/account/`). There are no passwords, and sign-up and sign-in are the same step. Guest checkout stays available.

- Enabled by `features.accounts`: always in development, and in production only with Supabase **and** Resend.
- In development without Resend, `/api/account/code` returns the code as `devCode` so it can be shown on screen. In production it never does.
- Orders are linked through `orders.customer_id`, taken from the session on the server. Checkout details entered while signed in are saved to the profile, and only paid or refunded orders are listed.
- Sessions live in `customer_sessions` for 30 days. Delete a customer's rows there to sign them out everywhere.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build (also type-checks) |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript only |
| `npm run check` | Tests the keys in `.env.local` against each service. Never prints secrets |
| `npm run assets` | Rebuilds optimised images from `/assets` |

## 2. Environment variables

Every variable is documented in [`.env.example`](.env.example). Never commit `.env.local`. Only `NEXT_PUBLIC_*` values reach the browser.
Each integration switches on when its keys exist (`features` in `lib/env.ts`).

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | SEO, sitemap, link previews. No trailing slash |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | WhatsApp buttons. Digits only |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Payment |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Orders. **Required in production** |
| `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION`, `SHIPROCKET_WEBHOOK_TOKEN` | Delivery |
| `RESEND_API_KEY`, `EMAIL_FROM`, `OWNER_EMAIL` | Emails |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile on the contact and sign-in forms. Skipped when empty |
| `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_META_PIXEL_ID` | Analytics (optional). Scripts load only when set |

`TEST_RAZORPAY_API` and `TEST_SHIPROCKET_API` point the server at stand-in services. They are ignored in production.

After changing variables on the host, **redeploy**: the checkout page and public variables are fixed at build time.

## 3. Connect the services

### Orders database: Supabase

1. Create a project, then run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
   It creates `orders`, `customers`, `login_codes` and `customer_sessions` with strict checks and turns on Row Level Security with no policies, so only the server can touch them. It is safe to run again on an existing database.
2. Copy the *Project URL* and *service_role* key.

### Payment: Razorpay

1. Dashboard → Test mode → Settings → API Keys. Put both keys in the environment.
2. Settings → Payment capture → enable **automatic capture**.
3. Settings → Webhooks → add `https://YOUR-DOMAIN/api/razorpay/webhook` with a secret, ticking `payment.captured`, `payment.failed` and `order.paid`.
   For local testing, tunnel with `ngrok http 3000`.
4. Pay with Razorpay's published test cards or test UPI ID.

**Going live:** complete KYC (the policy pages they check are linked in the footer), switch to Live, generate live keys, create the webhook again in live mode with its own secret, redeploy, and place one small real order.

### Delivery: Shiprocket

1. Settings → API → Configure: create a separate API user, not your main login.
2. Settings → Pickup Addresses: copy the exact name into `SHIPROCKET_PICKUP_LOCATION`.
3. Settings → API → Webhooks: URL `https://YOUR-DOMAIN/api/delivery/webhook`, token equal to `SHIPROCKET_WEBHOOK_TOKEN`.
   The URL deliberately avoids the partner's name, because guides report that Shiprocket's webhook screen rejects it.

After payment, `lib/after-payment.ts` books the shipment and then sends emails. If booking fails, the order stays paid and the owner email flags it for manual booking.

With a Razorpay **test** key, the order is created in the Shiprocket panel but no courier is assigned, so no wallet money is spent. Couriers are assigned only with an `rzp_live_` key. In development without Shiprocket keys, a stand-in shipment is attached.

**Check first:** the request and response shapes in `lib/shipping.ts` were written from third-party guides and tested only against a stand-in. Compare with https://apidocs.shiprocket.in and place one real test shipment.

**Other partner:** replace `createShipment()`, `mapDeliveryStatus()` and `verifyDeliveryWebhook()` in `lib/shipping.ts`. Nothing else changes.

### Email: Resend

Verify the sending domain, then set `RESEND_API_KEY`, `EMAIL_FROM` and `OWNER_EMAIL`.

### Check everything

```bash
npm run check
```

## 4. Deploy (Cloudflare Workers)

The site runs on Cloudflare Workers through the OpenNext adapter (`@opennextjs/cloudflare`). Click-by-click steps for the owner are in [DEPLOY.md](DEPLOY.md).

| | |
| --- | --- |
| Config | `wrangler.jsonc` (bindings: `ASSETS`, `IMAGES`, `WORKER_SELF_REFERENCE`, rate limiters `RL_API` 30/min and `RL_STRICT` 5/min), `open-next.config.ts` (static-assets incremental cache: no ISR is used) |
| Build command | `npm run cf:build` (writes `public/_headers` from `security-headers.mjs`, then `next build` + OpenNext bundle into `.open-next/`) |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Local Cloudflare runtime | `npm run cf:preview` → http://localhost:8787 (keys in `.dev.vars`) |
| Worker size | 2.64 MiB gzip of the 3 MiB free-plan limit (measured with `wrangler deploy --dry-run`) |

Variables: `NEXT_PUBLIC_*` and the Razorpay keys must exist at **build** time (the checkout page is prerendered with the payment switch), and all secrets at **runtime**. Add them in both places.

Rate limiting has two layers: the in-memory limiter in `lib/rate-limit.ts` (per isolate) and Cloudflare's global rate-limit bindings (`edgeRateLimit` in `lib/http.ts`). The Shiprocket token cache is still per isolate.

Images use the Cloudflare Images binding for `next/image` optimisation. The old Vercel route still works too: `npm run build` and `next start` are unchanged.

## 5. How the code is organised

| What | Where |
| --- | --- |
| All wording, company details, licences, reviews | `content/site-copy.ts` |
| Policy pages | `content/policies.ts` |
| **Prices, delivery rules, order limits** | `lib/products.ts` (the only place prices live) |
| Cart state (persisted) | `lib/cart-store.ts` |
| Order storage and state changes | `lib/orders.ts` |
| Request pricing and validation | `lib/order-request.ts`, `lib/validation.ts` |
| Payment | `lib/razorpay.ts`, `app/api/razorpay/*` |
| Delivery | `lib/shipping.ts`, `lib/after-payment.ts`, `app/api/delivery/webhook` |
| Email | `lib/email.ts` |
| Colours and fonts | `app/globals.css` |
| Security headers | `security-headers.mjs` (used by `next.config.ts` and `public/_headers`) |
| Redirects | `public/_redirects` (old URLs), `next.config.ts` (www → apex) |
| Process and Why animations | `components/sections/ProcessScenes.tsx`, `WhyScenes.tsx`, `process-scenes.css` |
| 3D pouch | `components/three/` |
| Image pipeline | `scripts/prepare-assets.mjs` |
| **Admin panel** (`/admin`) | Pages `app/admin/*`, APIs `app/api/admin/*`, logic `lib/admin/*` (auth, data, audit, format, guard), UI `components/admin/*`, contact messages `lib/messages.ts`. Owner guide: [ADMIN.md](ADMIN.md) |

### Pricing model

The cart holds a **number of 250 g pouches**. `computeTotals(pouches)` bundles greedily into 1 kg, 500 g and 250 g prices.

| Pouches | Net weight | Total | Why |
| --- | --- | --- | --- |
| 1 | 250 g | ₹189 | ₹149 + ₹40 delivery |
| 2 | 500 g | ₹289 | 500 g price, free delivery |
| 3 | 750 g | ₹438 | 500 g + 250 g, free delivery |
| 4 | 1 kg | ₹559 | 1 kg price, free delivery |
| 5 | 1.25 kg | ₹708 | 1 kg + 250 g, free delivery |

Three pouches matches no pack option, so no pill is highlighted. That is intended.

### Order flow

`/api/razorpay/order` re-prices the cart on the server, saves a `pending` order and creates the Razorpay order → Checkout opens → `/api/razorpay/verify` checks the signature and marks it `paid` → the webhook does the same if the customer closes the browser. Both paths are idempotent, so shipping and emails happen once.

To fulfil manually, edit rows in Supabase: `fulfilment_status` (`new → packed → shipped → delivered`) and `tracking_url` (must start with `https://`). Customers see this on `/track`.

### Design decisions

- **Brand palette is enforced:** Tailwind's default colours are removed in `globals.css`. Natural spice colours appear only in food illustrations.
- **Price colour is forest green**, not red. Red signals discount and warning; green fits a food brand and reads as trust and value.
- **One fixed 3D canvas** follows DOM anchors (`components/three/PouchAnchor.tsx`), so the static fallback sits in the same spot.
- **3D falls back to a poster** for reduced motion, Data Saver, missing WebGL2, phones with 4 or fewer CPU cores or under 4 GB RAM (`navigator.deviceMemory`). It loads only after the first interaction (desktop: or 6 s), and `FrameGuard` in `Scene.tsx` drops to 1× resolution under 30 fps and to the poster under 24 fps.
- Razorpay, Resend and Shiprocket use `fetch` rather than SDKs, to keep dependencies small.
- Animated scenes pause when offscreen (`SceneFrame.tsx`) and load lazily.

## 6. Security

- Prices are recalculated on the server. A mismatched total is rejected (409), and unknown fields are stripped by Zod.
- Every API input is validated (Indian mobile and pincode rules, safe text, size limits).
- Razorpay signatures are verified with HMAC-SHA256 and `timingSafeEqual`. Webhook amounts must equal the stored total.
- Delivery webhooks need the shared token.
- Order state changes are conditional (`pending → paid`, never `paid → failed`), so retries and races are safe.
- Supabase has RLS on with no public policies. The service-role key is used only in `server-only` modules.
- Public POST routes have a same-origin check, JSON-only bodies with a size cap, and per-IP rate limits.
- Tracking needs the order ID **and** the phone number.
- **Accounts:** no passwords. Codes are 6 random digits from a secure generator, stored salted and hashed, single-use, valid 10 minutes, locked after 5 wrong tries, and limited to one send a minute and 5 an hour per email (enforced in the database, across server instances).
- **Sessions:** 32 random bytes in an `HttpOnly`, `Secure`, `SameSite=Lax`, `__Host-` cookie. Only the hash is stored, and sign-out deletes it on the server.
- **Privacy of accounts:** replies don't reveal whether an email has an account. A customer's data is found from the session only, never from an ID in the request. `login_codes` stores a hash of the email, not the email.
- **Pending limits:** the per-IP limiter is per server instance, so a distributed attacker gets past it. The per-email limits above still hold.
- Email HTML is escaped and subjects are stripped of line breaks.
- Headers: CSP, HSTS (production), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- `script-src` allows `'unsafe-inline'` because Next.js injects inline bootstrap scripts on static pages. A nonce CSP would make every page dynamic.

## 7. What was verified (2 November 2026)

**Passed**

- `next build`, `tsc --noEmit`, and `npm audit --omit=dev` (0 vulnerabilities).
- Initial JS on the home page: **193 KB gzipped** (budget under 200 KB).
- Built output contains no sample reviews, no COD route and no server secrets.
- Order flow test of **25 checks, all passing**, against local stand-ins for Razorpay and Shiprocket: pricing, tampered total (409), oversized quantity (422), forged payment signature (400), forged webhooks (401), wrong amount, duplicate webhooks not shipping twice, failed then retried payment, late failure not undoing a paid order, delivery status updates, wrong phone on tracking (404).
- Client-side navigation away from the home page (fixed `removeChild` crash, see `lib/use-lazy-gsap.ts`): Buy now plus repeated page changes in development and in the production build with 3D on, no errors.
- Customer accounts: 47 attack checks passing against the in-memory store (guessing, single use, faked sessions, access to other customers' data, cross-site requests, deletion), plus sign-up, order, history and saved details in the browser.
- `supabase/schema.sql`: 14 checks passing on a real Postgres engine (PGlite), including running it twice, row security, no public grants and deletion rules.
- Test payment mode: 12 abuse checks passing, plus a full order in the browser through to confirmation and tracking.
- Key setups against stand-ins: Razorpay test key spends no courier money, test orders never reach the delivery partner even when connected, and the test route returns 404 once keys exist.
- Production build without keys: Pay button disabled, test route 404, no test dialog in the browser files.
- Browser, at 1280×800 and 375×812: hero fit, Why scenes, review hover with real photo and with initial fallback, quantity and delivery logic, footer details, checkout totals. Razorpay's script loads under the CSP.

**Not verified: needs real accounts**

- A real Razorpay payment and popup, real webhooks, a real Shiprocket shipment, Supabase writes, Resend emails, GA4 and Pixel events.
- Account code paths that talk to Supabase, the `__Host-` and `Secure` cookie on a live HTTPS domain, and code expiry and the hourly send limit, which were reviewed but not run because they need real time to pass. Test sign-in on staging first.
- Lighthouse on the deployed site.

## 8. Open items for the owner

Listed in [START-HERE.md](START-HERE.md), section 7: placeholder prices, sodium on the printed pack, second licence on the pack, legal name, process claims, assumed policy values, and one lawyer review.
