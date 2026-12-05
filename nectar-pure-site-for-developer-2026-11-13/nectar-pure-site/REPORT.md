# Nectar Pure website: production-readiness report

Date: 7 November 2026. Written for the owner, in plain English.

**In one line:** the site was already well built and secure. I made it much lighter on phones, moved it to Cloudflare, added bot protection and the deployment files, and tested it. One target was **not** reached: the mobile Lighthouse score is about 55–66, not 90. Section 4 explains why and what it would take.

Every change is a separate step in the site's version history (Git), so any of them can be undone. See [UPDATING.md](UPDATING.md).

---

## 1. What I found (before)

| Area | What was wrong |
| --- | --- |
| **Phones** | The 3D pouch (about 300 KB of 3D code) started loading about 2 seconds after the page opened. On a mid-range phone this froze the page for 5–6.5 seconds, right when people start scrolling. |
| **Fonts** | The Hindi tagline font downloaded 137 KB for 16 letters. Fonts were 305 KB in total. |
| **Hosting** | The site was set up for Vercel. You chose Cloudflare. The site has a real back end (payments, orders, tracking, accounts), so plain Cloudflare Pages could not run it. |
| **Forms** | Contact and sign-in forms had a hidden bot trap and rate limits, but no real "are you human?" check. Rate limits were per server, so a spread-out attack could get past them. |
| **Deploy files** | There was no `_headers`, `_redirects` or Cloudflare setup. |
| **Version history** | Git was not installed, so changes could not be undone. |
| **Tablet layout** | On the About page, the pack photo stuck out sideways at tablet width (768 px). |

What was already good: no keys or passwords in the code, 0 known security problems in the live-site packages, prices re-checked on the server, Razorpay payments signed and verified, strict input checks, legal pages, FSSAI numbers, Google product data, and a custom 404 page.

## 2. What I changed (7 steps, each one undoable)

1. **Baseline snapshot:** I installed Git and saved the site exactly as it was.
2. **3D on phones:**
   - The 3D now loads only after the visitor first touches, scrolls or moves the mouse. On computers it also loads after 6 seconds if nobody does.
   - Phones get a lighter version: no edge smoothing, one fewer light, half the mesh detail, and no extra gloss layer.
   - New **frame-rate guard:** if the phone runs below 30 frames per second, the 3D drops to a lower resolution. If it stays below 24, it switches to the pack photo for the rest of the visit, so the phone never janks or heats up.
   - Phones with under 4 GB of memory get the photo from the start.
   - Textures are freed when the 3D closes.
3. **Speed:**
   - The Hindi tagline font is now an 11 KB cut-down file. It looks identical, and `npm run fonts` rebuilds it.
   - Scroll animations are now set up after the page has loaded.
   - Large blur effects (the glow behind the pouch, its floor shadow and the gallery glow) are now gradients. They look the same but cost much less for phone graphics chips.
4. **Cloudflare hosting:** the site now runs as a Cloudflare Worker through the official OpenNext adapter. Everything keeps working (checkout, accounts, tracking).
   - Settings are in `wrangler.jsonc` and `open-next.config.ts`.
   - Next.js went from 16.4.3 to 16.4.5, a small patch the adapter needs.
5. **Security:**
   - Security headers live in one file, `security-headers.mjs`. It feeds both the pages and `public/_headers`.
   - The content security policy (CSP) now also allows Cloudflare Turnstile.
   - HSTS (forcing HTTPS) lasts 2 years. I left out "preload" for safety; see section 5.
   - Cloudflare's global rate limits are added on top of the existing per-route limits.
   - The site reads the visitor's real IP address from Cloudflare.
   - **Turnstile** (Cloudflare's free human check) is on the contact form and the sign-in code form. It switches on when you add its two keys.
   - Common old addresses (`/privacy`, `/contact-us` and others) redirect to the right pages.
   - www redirects to the main domain.
6. **Privacy notices (DPDP Act 2023):** a short notice with a Privacy Policy link now sits under the contact form and the sign-in form. The checkout already had one.
7. **Bug fix:** the About page pack photo on tablets.

I did **not** change any colours, wording, layout or animation style, apart from the two privacy notices the brief asked for. The gradient swaps were checked against before/after screenshots and look the same.

## 3. Scores: before and after (real runs, not estimates)

I ran Lighthouse 13.6.0 in Chrome on this PC against a production build. Mobile uses Lighthouse's standard test: a mid-range phone with the CPU slowed 4× on slow 4G. I ran each test 3 times.

| | Before | After (Next.js server) | After (Cloudflare runtime, run locally) |
| --- | --- | --- | --- |
| **Mobile Performance** | 42 / 43 / 45 | 57 / 61 / 62 | 54 / 66 / 55 |
| Mobile LCP (main image shown) | 5.3 – 7.1 s | 4.5 – 6.0 s | 4.6 – 4.9 s |
| Mobile TBT (page frozen) | 5.2 – 6.6 s | 0.8 – 1.0 s | 0.6 – 1.8 s |
| Mobile CLS (layout jumps) | 0 | 0 | 0.002 |
| **Desktop Performance** | 63 | 92 | 85 / 86 / 86 |
| Desktop TBT | 1.27 s | 0.20 s | 0.27 s |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 |

| Weight of the home page (mobile test) | Before | After |
| --- | --- | --- |
| Everything downloaded | 1,385 KB | 782 KB |
| Fonts | 305 KB | 148 KB |
| JavaScript downloaded during the test | 640 KB | 348 KB |
| JavaScript needed to start the page (compressed) | 194 KB | 194 KB (target was under ~200 KB: met) |

INP (how fast the page reacts to a tap) can only be measured on real visitors. TBT is the lab stand-in, and it dropped by about 85%.

## 4. Why mobile is not 90 yet (honest answer)

- The phone freeze is mostly gone: TBT went from about 6 seconds to under 1 second in most runs.
- What remains is Lighthouse's estimate of when the pouch image appears (about 4.5 seconds). Its phone model adds the time to download and start all of the framework's start-up code (React and Next.js, 194 KB). It also adds a slow first paint in the test browser, which I traced to graphics start-up, not to your design.
- Real phones with a working graphics cache are faster than this lab model. Google ranks on real-visitor data, which appears in Google Search Console after launch.

Ways to push the lab score higher. Each one is your call:

1. **Rebuild the static sections as "server components"**, so less code runs in the phone. This is the real fix. It is a few days of careful engineering and doesn't change the look.
2. **Remove the film-grain texture on phones only.** About a 0.1 s gain in my tests. It is a small visual change, so I didn't do it.
3. **Check again on the live site with PageSpeed Insights** after launch. Cloudflare's network is faster than this PC's test server.

## 5. What is still risky

| Risk | What to do |
| --- | --- |
| **Mobile lab score about 60** | See section 4. After launch, watch Search Console → Core Web Vitals. |
| **Server code size is close to the free limit:** 2.64 MB of 3 MB (compressed) | Adding big libraries could push it over. If deploy fails with "script too large", tell your developer, or move to the Workers Paid plan (US$5/month, 10 MB). |
| **Bot Fight Mode can block Razorpay and Shiprocket webhooks** (server-to-server messages). On the free plan you can't make an exception for them. | After turning it on, place a test order and check Razorpay → Webhooks shows "delivered". If they fail, turn Bot Fight Mode off. Orders still complete through the browser check; the webhook is only the back-up. |
| **Image resizing uses Cloudflare Images** (free: 5,000 sizes a month; each size is made once, then cached) | If product photos don't show on the live site, see DEPLOY.md → Troubleshooting. |
| **The Cloudflare adapter officially prefers Linux and Mac** | It built and ran fine on this Windows PC. On the live site, Cloudflare builds on Linux, so this doesn't matter. |
| **5 known issues in build-only tools** (`glob` and `minimatch` inside the Cloudflare adapter) | They are never sent to visitors and are not reachable from the site. The live-site packages have 0 issues (`npm audit --omit=dev`). Update the adapter when a fixed version appears. |
| **Things only real accounts can test:** real Razorpay payment, webhooks, Shiprocket booking, Supabase, emails, Turnstile, the security-header grade | Do the tests in [MANUAL-CHECKLIST.md](MANUAL-CHECKLIST.md) before announcing the site. |
| **HSTS "preload"** is left out | Add it only when you're sure every subdomain (email, shop, anything) will always have HTTPS. Once preloaded it is very hard to undo. |

## 6. Every brief item, done or not

**Step 1: 3D and animation**

| Item | Status |
| --- | --- |
| Compress GLB with Draco/Meshopt; total 3D under 2–3 MB | **Not needed:** there are no GLB files. The pouch is built in code from two WebP images. Total 3D download is about 0.5 MB. |
| Textures WebP, max 1024 px | Done: WebP, 697 × 1024. |
| Device pixel ratio capped at 1.5 | Done. |
| Fewer shadows, effects, antialiasing and lights on phones | Done. There were no real-time shadows or post-processing to begin with. |
| 3D loads after the main content, with a poster first | Done: it now waits for the first interaction. |
| Pause off-screen and when the tab is hidden | Done. This was already built: the render loop sleeps when no pouch spot is on screen. |
| Low-end, WebGL-failure and reduced-motion fallback | Done. Added a memory check and the frame-rate guard. |
| CSS animations use only transform/opacity | Mostly. A few small SVG line-drawing animations use stroke-dashoffset; they pause off-screen. |
| Dispose 3D objects on close | Done. Two textures that were never freed are now freed. |
| 50–60 fps on mid-range Android | Measured with the CPU slowed 4× (emulated): 60–130 fps in all 3D sections. At 6×: 37–78 fps. The test used this laptop's Intel graphics; a phone's graphics can't be emulated, so test on a real phone (checklist). |

**Step 2: General performance**

| Item | Status |
| --- | --- |
| Mobile Lighthouse ≥ 90 | **Not met** (about 55–66). See section 4. |
| LCP under 2.5 s | **Not met in the lab** (about 4.5 s). Desktop is 0.9 s. |
| CLS under 0.1 | Met: 0 to 0.002. |
| INP under 200 ms | Can't be measured in the lab. TBT, its stand-in, dropped about 85%. |
| Initial JS under ~200 KB compressed | Met: 194 KB. |
| WebP/AVIF images, multiple sizes, lazy loading, sizes set | Done. This was already built. |
| Fonts self-hosted, swap, only used weights | Done. The Hindi font is now a tiny subset. |
| Code splitting, removing unused code | Done. Already split; nothing unused found. |
| Long cache for built files, short for pages | Done: built files are cached 1 year; pages are re-checked by browsers each visit. |
| Third-party scripts deferred | Done: analytics load only if their IDs are set, after the page is interactive. |

**Step 3: Security**

| Item | Status |
| --- | --- |
| `_headers` with strict CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy, frame-ancestors 'none' | Done. |
| Force HTTPS, no mixed content | Done: `upgrade-insecure-requests`, HSTS, and the Always Use HTTPS step in DEPLOY.md. No `http://` links found. |
| Search code and history for secrets | Done: none found. All keys are environment variables, listed in `.env.example` and DEPLOY.md. |
| npm audit, fix, lockfile | Done: live-site packages have 0 issues; versions pinned in `package-lock.json`. The 5 build-tool issues are in section 5. |
| Forms: validation, length limits, escaping, Turnstile | Done. Turnstile needs your keys. |
| Payments only via hosted checkout; webhooks verified by signature; never trust browser prices | Done (already built): Razorpay's own window, HMAC signature check, prices recalculated on the server. |
| External links use noopener noreferrer | Done: checked on every page. |
| No public source maps; no console logs or debug code | Done: source maps return 404; only server-side error logs remain. |
| Custom 404; errors reveal no internals | Done and tested. |

**Step 4: High traffic and reliability**

| Item | Status |
| --- | --- |
| Static / pre-rendered pages | Done: every page is pre-rendered except the two order-result pages (payment success and failure), which have to be built per order. |
| Dynamic parts are rate-limited serverless functions | Done: two limit layers. |
| Product, price and WhatsApp/buy still work if 3D or scripts fail | Done. Tested with JavaScript fully off: the name, ₹149, pack photo and WhatsApp link all show. |

**Step 5: SEO, trust and legal**

| Item | Status |
| --- | --- |
| Title, description, Open Graph/WhatsApp image, favicon, sitemap, robots, canonical | Done (already built). |
| Product JSON-LD with INR price and availability | Done (already built). |
| Privacy, Terms, Refund/Cancellation, Shipping, Contact pages | Done (already built). Assumed values to confirm are in the checklist. |
| FSSAI number in footer | Done: both licence numbers are shown. |
| DPDP privacy notice on forms | Done (added). |
| Accessibility: alt text, contrast, keyboard, readable sizes | Accessibility scores 100. With your OK, the 14 spice name labels (were 10.5 px on phones) and the "Value" badges on the pack options (were 11.2 px) are now 12 px. Desktop sizes are unchanged. Checked at 360, 390 and 768 px: nothing overlaps. |

**Step 6: Testing**

| Item | Status |
| --- | --- |
| Lighthouse mobile and desktop, before and after | Done (section 3). |
| Low-end Android emulation with fps | Done (step 1 table). |
| 360, 390, 768 and 1280 px | Done in Chrome: 11 pages × 4 widths, no sideways scroll (one bug found and fixed), no console errors. **Safari (iOS) and Firefox not tested:** they aren't on this PC. See the checklist. |
| Every link, button, form, WhatsApp and buy link | Done: every internal link opens; all WhatsApp links are well-formed. Add to cart → checkout works; the Pay button stays off until Razorpay keys are added, and WhatsApp ordering is offered. Contact form errors and rate limits tested. A real payment is in the checklist. |
| Security headers aiming for an A grade | All the headers that grade checks are present. The grade itself needs the live address (checklist). |
| Build passes, zero console errors on load | Done: `next build` and the Cloudflare build pass with no errors; 0 console errors on 11 pages × 4 widths. |
| Load test | Done on this PC, against the local Cloudflare runtime, with 50 visitors at once for 15 s: home page 348 per second, built JS files about 1,090 per second, 0 errors. API rate limits return "Too many requests" as designed. The live Cloudflare network handles far more. |

**Step 7: Deployment files**

| Item | Status |
| --- | --- |
| `_headers`, `_redirects`, build command, output folder | Done: `public/_headers` and `public/_redirects`. Build command `npm run cf:build`; deploy command `npx opennextjs-cloudflare deploy`. The output folder is `.open-next` (handled by `wrangler.jsonc`). |
| DEPLOY.md, click by click | Done: [DEPLOY.md](DEPLOY.md). |

## 7. Your other documents

- [MANUAL-CHECKLIST.md](MANUAL-CHECKLIST.md): things only you can do (legal details, keys, domain, real tests).
- [DEPLOY.md](DEPLOY.md): how to put the site live on Cloudflare.
- [UPDATING.md](UPDATING.md): how to change the site safely and undo mistakes.
- [START-HERE.md](START-HERE.md) and [README.md](README.md): the earlier owner and developer guides (README now points to Cloudflare).
