# Developer handover: Nectar Pure website

**Owner:** Nectar Pure Lifestyle LLP (Purnea, Bihar). The owner is not a developer: please explain changes in plain English.
**State on 9 November 2026:** production-ready, not yet deployed. Builds pass, version history is clean, and nothing secret is in the repository.

Read in this order:
1. This file: the whole picture and what to do next.
2. [REPORT.md](REPORT.md): what was audited and fixed, with real before/after measurements.
3. [README.md](README.md): architecture, services, security model, order flow.
4. [DEPLOY.md](DEPLOY.md): Cloudflare setup, written for the owner.
5. [MANUAL-CHECKLIST.md](MANUAL-CHECKLIST.md): owner tasks and live-site tests.
6. [UPDATING.md](UPDATING.md): the owner's own editing routine. Please keep it accurate if you change file locations.

---

## 1. Ground rules from the owner

- **Don't change the design, wording or brand look** (green / black / red / white, layout, animations) without the owner's written OK.
- Most customers use ₹8k–20k Android phones on 4G. **Test every change on a phone-sized screen**, and protect phone performance.
- The site must **never handle card or UPI details**. Payment happens only in Razorpay's own checkout window or on a hosted payment page.
- **No secrets in front-end code** or in any `NEXT_PUBLIC_*` variable.
- Work in **small Git commits** with clear messages, so the owner can undo any one of them.

## 2. Stack at a glance

| Layer | What |
| --- | --- |
| Framework | Next.js **16.4.5** (App Router, Turbopack), React 19.3, TypeScript 7, Tailwind CSS 4 |
| Motion | GSAP 3.15 (ScrollTrigger, SplitText) loaded lazily; Lenis on desktop only; Framer Motion 14 (LazyMotion) |
| 3D | three 0.187 + @react-three/fiber 9 + drei 10. No GLB: the pouch is built in code (`components/three/`) from two WebP textures |
| Forms | react-hook-form + zod (same schemas on client and server, `lib/validation.ts`) |
| Back end | Next.js route handlers in `app/api/*`: Razorpay (order, verify, webhook), Supabase (orders, customers, sessions), Shiprocket (delivery), Resend (email), email-code accounts |
| Hosting | **Cloudflare Workers** through `@opennextjs/cloudflare` 1.20.16 + Wrangler 4.158.0. Config: `wrangler.jsonc`, `open-next.config.ts` |
| Bot protection | Cloudflare Turnstile on contact and sign-in-code forms (`lib/turnstile.ts`, `components/ui/Turnstile.tsx`), honeypot, same-origin check, two-layer rate limiting |

Every dependency is pinned to an exact version in `package.json` and `package-lock.json`. `npm audit --omit=dev` reports 0 issues. The 5 dev-only findings (glob and minimatch inside the OpenNext adapter) are explained in REPORT.md section 5.

## 3. Getting started

```bash
npm install
cp .env.example .env.local      # fill in whatever keys you have; everything works without them locally
npm run dev                     # http://localhost:3000 (test payment mode, codes shown on screen)
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Plain Next.js production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run cf:build` | Writes `public/_headers`, then `next build` + OpenNext bundle into `.open-next/` |
| `npm run cf:preview` | The above, served in the real Workers runtime at http://localhost:8787 (local keys go in `.dev.vars`) |
| `npm run cf:deploy` | Build and deploy with your own Cloudflare login (normally Cloudflare builds from GitHub instead) |
| `npm run headers` | Regenerate `public/_headers` from `security-headers.mjs` |
| `npm run fonts` | Regenerate the Hindi tagline font subset after changing `taglineHindi` |
| `npm run assets` | Regenerate pack images from `assets/` |
| `npm run check` | Test the keys in `.env.local` against each service (never prints secrets) |
| `npm run qa:smoke` / `qa:browser` / `qa:fps` / `qa:lighthouse` | Test scripts, see section 7 |

On Windows, OpenNext prints "not fully compatible with Windows". It still built and ran fine on the owner's Windows 11 machine. Cloudflare's own build runs on Linux.

## 4. Where things live

| What | Where |
| --- | --- |
| All wording, company details, FSSAI, reviews | `content/site-copy.ts` |
| Policy pages | `content/policies.ts` |
| **Prices, delivery rules, order limits (only place)** | `lib/products.ts` |
| Security headers (single source) | `security-headers.mjs` → used by `next.config.ts` and `scripts/write-headers.mjs` → `public/_headers` |
| Redirects | `public/_redirects` (old URLs); `next.config.ts` `redirects()` (www → apex, from `NEXT_PUBLIC_SITE_URL`) |
| Rate limiting | `lib/rate-limit.ts` (in-memory, per isolate) + `edgeRateLimit()` in `lib/http.ts` (bindings `RL_API` 30/min, `RL_STRICT` 5/min) |
| API guard (same-origin, JSON size cap, limits) | `guardPost()` in `lib/http.ts` |
| Feature switches by available keys | `lib/env.ts` (`features`) |
| 3D loading and fallback logic | `components/three/SceneLoader.tsx`, `lib/capabilities.ts`, `FrameGuard` in `components/three/Scene.tsx` |
| Lazy GSAP | `lib/use-lazy-gsap.ts` (setup waits for `pageSettled()` in `lib/page-settled.ts`) |
| Database schema | `supabase/schema.sql` (RLS on, no public policies) |

## 5. Decisions you should know about (and why)

1. **Cloudflare Workers, not Cloudflare Pages.** The site needs a server for payments, orders and accounts. OpenNext runs the full Next.js app on Workers. `_headers` and `_redirects` are honoured by Workers static assets.
2. **Static-assets incremental cache** (`open-next.config.ts`). No ISR or revalidation is used, so no R2 or KV bucket is needed. If you add `revalidate` or ISR, switch to the R2 or KV cache (see OpenNext docs) and create the bucket.
3. **Worker size: 2.73 MiB gzip of the 3 MiB free-plan limit** (2.64 before the admin panel) (from `wrangler deploy --dry-run`). Check this after adding dependencies. Paid Workers allow 10 MiB.
4. **Variables:** `NEXT_PUBLIC_*` and the Razorpay keys must be present at **build** time (the checkout page is prerendered with the payment switch). All secrets are also needed at **runtime**. DEPLOY.md tells the owner to set them in both places.
5. **3D loads only after the first interaction** (touch, scroll, pointer, key). Desktop also loads it after 6 s. Phones with ≤4 cores, under 4 GB `deviceMemory`, reduced motion, Save-Data or no WebGL2 get the static poster. `FrameGuard` drops to 1× DPR below 30 fps, and to the poster below 24 fps. Testing switches: `?3d=0` forces the poster, `?3d=1` forces 3D.
6. **Phones get a lighter 3D look:** MeshStandardMaterial instead of Physical (no clear-coat), 48×48 mesh, no antialiasing, one fewer point light, 64 px environment map. The owner accepted this as part of the brief.
7. **Large CSS blur filters were replaced with radial gradients** (`.glow-green`, `.glow-white`, `.floor-shadow` in `globals.css`). They look the same (compared on screenshots) and cost far less on phone GPUs. Please don't reintroduce `blur-2xl`/`blur-3xl` on large elements.
8. **The Hindi font is a self-hosted 11 KB subset** (`public/fonts/`, built from `assets/fonts/` by `npm run fonts`), replacing the 137 KB Google Mukta files.
9. **CSP keeps `'unsafe-inline'` for scripts**, because Next.js inlines start-up scripts in static pages. A nonce CSP would force dynamic rendering of every page. HSTS has no `preload` on purpose: the owner should opt in later.
10. **Turnstile fails closed** (if verification can't run, the request is refused) and is skipped entirely when `TURNSTILE_SECRET_KEY` is empty.

## 5b. Admin panel (`/admin`, added 13 November 2026)

Owner guide: [ADMIN.md](ADMIN.md). Code: `app/admin/*` (server pages), `app/api/admin/*` (route handlers), `lib/admin/*`, `components/admin/*`, `lib/messages.ts`.

- **Auth:** reuses the email one-time-code store (`login_codes`) but has its own session table `admin_sessions`, 12-hour TTL, `__Host-np_admin` cookie (HttpOnly, Secure, SameSite=Strict). `ADMIN_EMAILS` (comma-separated, lowercased) is re-checked on **every** request, so removing an email revokes access at once. In development, an empty `ADMIN_EMAILS` means open test mode (red banner). In production the panel is off unless Supabase + Resend + `ADMIN_EMAILS` are set (`features.admin`).
- **Every page** calls `requireAdmin()` itself (the layout is not a security boundary). Every mutating API goes through `adminPost()`: same-origin, rate limit, JSON cap, session. The code request has Turnstile, a strict per-IP limit, and gives the same answer for non-admin emails.
- **Audit log** `admin_audit`: append-only; logins, failed logins, every order/message change and CSV export.
- **Data:** `lib/admin/data.ts`. Dashboard aggregates in memory over all orders, fetched in 1000-row pages up to 20k (fine for years at this volume; move to SQL views / RPC if orders pass ~20k). All day boundaries are IST. Test orders are excluded in production.
- **Schema additions** (in `supabase/schema.sql`, idempotent): `orders.admin_note`, `orders.channel` ('website' | 'whatsapp'), `admin_sessions`, `admin_audit`, `contact_messages`. All have RLS on, no policies, and no grants to anon/authenticated. **The owner must re-run the file in Supabase.**
- **Manual (WhatsApp) orders** are priced by `computeTotals`. A manual payment gets the payment ID `manual_<method>_<id>`. "Mark paid" is refused for any order with a `razorpay_order_id`. "Mark refunded" only records the refund; it moves no money.
- The shop's header/footer/cart/cursor/analytics are hidden on `/admin` by `components/layout/SiteChrome.tsx`. `/admin` is `noindex`, `no-store` and disallowed in robots.txt.
- **Tests:** `npm run qa:admin -- http://localhost:3000 owner@example.com [non-admin@example.com]` runs 30–31 checks (needs dev mode, because it reads the on-screen dev code). Last result: 30/30 in open test mode, 31/31 with `ADMIN_EMAILS` set. All 16 admin page/width combinations had no sideways scroll and no console errors.
- **Not tested:** the Supabase code paths of the admin (only the in-memory store was exercised locally). Test on staging with a real Supabase project first. The PostgREST `or(...ilike...)` search in `listOrders` is the piece to watch.

## 6. Open work: suggested next tasks, in priority order

| # | Task | Why | Done when |
| --- | --- | --- | --- |
| 0 | **Admin on staging:** re-run `supabase/schema.sql`, set `ADMIN_EMAILS`, sign in, exercise every admin action and the CSV export against real Supabase | Admin was only tested against the in-memory store | All actions work and appear in Activity |
| 1 | **Deploy** following DEPLOY.md, with Razorpay **test** keys, Supabase, Resend and Turnstile | The site isn't live yet | A test order goes end to end on the live domain, and the Razorpay webhook shows "delivered" |
| 2 | **Live checks** in MANUAL-CHECKLIST.md section D | Can't be done locally | securityheaders.com grade A; PageSpeed scores recorded in REPORT.md |
| 3 | **Bot Fight Mode vs. webhooks** | On the free plan it can't be bypassed and may block Razorpay and Shiprocket webhooks | Webhooks confirmed working, or Bot Fight Mode off with the reason noted |
| 4 | **Raise mobile Lighthouse** (lab 54–66, target 90) | The biggest remaining gap. LCP in the lab is about 4.5 s because Lantern charges hydration of about 194 KB of JS against LCP; the first paint in headless Chrome is about 0.5 s (cold GPU start). See REPORT.md section 4 | Convert sections that are only animated by GSAP after load into Server Components with small client islands, so less JS hydrates. Measure with `qa:lighthouse` (median of 3) before and after. No visual change allowed |
| 5 | **Real-device and other-browser tests** | Only Chrome was available; fps was measured with emulated CPU on a laptop GPU | Smooth on one budget Android (Mali/Adreno GPU), plus Safari iOS and Firefox, at 360, 390, 768 and 1280 |
| 6 | **Verify Shiprocket request/response shapes** in `lib/shipping.ts` | Written from guides, tested only against a stand-in | One real test shipment |
| 7 | **Cloudflare Images** check | `next/image` uses the `IMAGES` binding (free: 5,000 unique transformations a month) | Product photos load on the live site; otherwise set `images.unoptimized` or a custom loader |
| 8 | Keep an eye on `@opennextjs/cloudflare` updates | Fixes the dev-only audit findings; it also requires `next >=16.4.5` | `npm audit` clean after updating |

The owner's business tasks (real prices, legal review, FSSAI questions) are in MANUAL-CHECKLIST.md sections A–C. They are content edits, not code.

## 7. Testing

All scripts take the base URL as the first argument (default http://127.0.0.1:8787). Start `npm run cf:preview` first. They use your installed Chrome (set `CHROME_PATH` if it isn't at the default Windows path).

| Script | What it checks | Last result |
| --- | --- | --- |
| `npm run qa:smoke` (`scripts/qa/smoke.mjs`) | 15 pages, custom 404, redirects, security headers, cache headers, no source maps, JSON-LD, FSSAI, WhatsApp, image optimiser, API guards (cross-site 403, oversize 400, invalid 422, forged webhook 401, test route 404, no-store, no internals in errors) | 50 / 50 pass |
| `npm run qa:browser` (`scripts/qa/browser-checks.mjs`) | 11 pages × 360/390/768/1280: console errors, sideways scroll, `noopener noreferrer`, every internal link, WhatsApp links, add to cart → checkout, no-JS rendering | 148 / 148 pass |
| `npm run qa:fps` (`scripts/qa/fps.mjs`, 2nd argument = CPU slowdown) | Emulated budget Android + Fast 4G: fps per 3D section | 4×: 48–131 fps across runs (lowest in #buy); 6×: 37–78 fps (laptop Intel GPU; varies with machine load) |
| `scripts/qa/fcp-exp.mjs`, `scripts/qa/trace.mjs` | Tools used to investigate the first-paint delay (cold-start FCP with parts of the CSS switched off; main-thread tasks in a Lighthouse trace) | See REPORT.md section 4 |
| `npm run qa:lighthouse` | One Lighthouse run with report | Mobile 54–66, desktop 85–92 |

Also run `npm run typecheck`, `npm run build` and `npm run cf:build` before every push. All three pass with 0 errors today.

## 8. Version history

The repository has a clean history, one commit per step. Read it with `git log --oneline`:

```
5904513 Readability: spice name labels and Value badges at least 12px on phones
2a6a19e Docs: REPORT, DEPLOY, MANUAL-CHECKLIST, UPDATING
b5ae936 Fix: About page pack image overflowed sideways on tablets
9a4a9cd Forms: Cloudflare Turnstile on contact and sign-in code, DPDP privacy notices
e4b62be Hosting: Cloudflare Workers via OpenNext; shared security headers, _headers, _redirects, global rate limits
9166bb9 Perf: Hindi font subset, defer GSAP setup until page settles, gradient glows
1873d3a 3D: load after first interaction, lighter phone rendering, fps guard, low-RAM fallback
0b2ed94 Baseline: Nectar Pure site as received
```

Commits are authored as "Nectar Pure <support@nectarpurelifestyle.com>". Use your own name for your commits.

## 9. Access the developer will need from the owner

- **GitHub:** the owner adds you as a collaborator on the private repository (github.com → repository → Settings → Collaborators).
- **Cloudflare:** the owner invites you as a member with limited access (dash.cloudflare.com → Manage Account → Members). Don't ask for the owner's password.
- **Keys:** the owner pastes them into Cloudflare directly (DEPLOY.md step 3). Ask for test keys for your own `.env.local`, and never send live keys over chat or email.
