# Owner checklist: things only you can do

Tick each box as you go. The words in `code` style are the files to edit, explained in [START-HERE.md](START-HERE.md).

## A. Business and legal details (before launch)

- [ ] **Prices and MRP:** ₹149 (250 g), ₹289 (500 g), ₹559 (1 kg) are placeholders. Set the real ones in `lib/products.ts` (`PACKS`). The MRP must match the printed pack.
- [ ] **Delivery charge and time:** ₹40 below 2 packs; dispatch in 1–2 days, delivery in 3–7 working days. Change in `lib/products.ts` (`SHIPPING`) if wrong.
- [ ] **Company name:** "Nectar Pure Lifestyle LLP". Change in `content/site-copy.ts` → `company.legalName` if your registration is spelt differently.
- [ ] **Address, email, GSTIN:** check `content/site-copy.ts` → `company`. The address shown is "Chandpur Bhangha, Purnea, Bihar 854202" (from the pack). Also update it in `components/JsonLd.tsx` if it changes.
- [ ] **Phone:** the site shows the WhatsApp number +91 93346 91830 as the contact number. Confirm it is right (`company.whatsapp`, and `NEXT_PUBLIC_WHATSAPP_NUMBER`).
- [ ] **FSSAI licences:** the footer shows 20425343000029 (manufacturer, Himanshu Kumar) and 20426342000015 (marketer, the LLP). The pack prints only the first. Confirm both with your FSSAI consultant.
- [ ] **Sodium value:** it is left off the website because the printed value is a known mistake. Ask your FSSAI consultant about the pack label.
- [ ] **Process claims:** "hammer mill keeps spices cold" and "automatic packing machine" must be true.
- [ ] **Policy assumptions:** 48-hour complaint window, refunds in 5–7 working days, at least 30% shelf life (or 45 days) at delivery, Himanshu Kumar as Grievance Officer, courts at Purnea. Edit in `content/policies.ts`.
- [ ] **One lawyer review** of the Privacy, Terms, Refund and Shipping pages (Consumer Protection Act 2019, E-Commerce Rules 2020, DPDP Act 2023).
- [ ] **About us story:** `content/site-copy.ts` → `about`.
- [ ] **Social links:** add full `https://` links in `company.social` to show the icons.

## B. Accounts and keys

- [ ] **Razorpay:** complete KYC. Get **test** keys first, then **live** keys. Turn on automatic capture.
- [ ] **Supabase:** create a project and run `supabase/schema.sql` in its SQL Editor. Copy the Project URL and the service_role key. **The live site refuses orders without it**, so no paid order is ever lost.
- [ ] **Resend:** verify your domain, then create an API key. Needed for order emails and customer sign-in.
- [ ] **Shiprocket** (optional): create a separate API user and note your exact pickup address name.
- [ ] **Cloudflare Turnstile:** create the widget and copy both keys (DEPLOY.md step 5).
- [ ] **Google Analytics / Meta Pixel** (optional): IDs only.
- [ ] **Admin panel:** choose who may sign in and put their emails in `ADMIN_EMAILS`. Turn on two-step verification on those email accounts. Run `supabase/schema.sql` again (DEPLOY.md step 7b).
- [ ] Put every key into Cloudflare as in DEPLOY.md step 3. **Never** send keys over chat, email or WhatsApp.

## C. Domain and hosting

- [ ] Buy or confirm the domain. Move its nameservers to Cloudflare (DEPLOY.md step 4).
- [ ] Add the custom domain to the `nectar-pure` Worker.
- [ ] Turn on **Always Use HTTPS**, **Bot Fight Mode** and the **www redirect** (DEPLOY.md step 6).
- [ ] Set the Razorpay and Shiprocket **webhooks** to the live domain (DEPLOY.md step 7).

## D. After launch: tests to do on the live site

- [ ] **Real phone test:** open the site on a ₹8k–20k Android phone (Chrome) and an iPhone (Safari). Scroll the whole page twice. It should feel smooth, and the phone should not get warm. If the 3D stutters, it switches itself to the photo; that's expected on weak phones.
- [ ] **Firefox and Safari:** open the home page, checkout and contact page. *(Not tested yet: these browsers aren't on the development PC.)*
- [ ] **Test order with Razorpay test keys:** pay with a test card, then check you see the success page, the order in Supabase, the email, and Razorpay → Webhooks showing "delivered".
- [ ] **Bot Fight Mode check:** if the webhook above failed, turn Bot Fight Mode off and test again.
- [ ] **One real small order with live keys**, then refund it from Razorpay.
- [ ] **Contact form:** send a message and check it reaches `OWNER_EMAIL` and shows in admin → Messages.
- [ ] **Admin panel:** sign in at `/admin`, find your test order, set it Packed → Shipped with a tracking link, and check the customer's Track order page shows it. Download the Excel file once.
- [ ] **Sign-in:** request a code with your email and sign in.
- [ ] **Security grade:** https://securityheaders.com → your domain → expect **A**.
- [ ] **Speed:** https://pagespeed.web.dev → your domain → note mobile and desktop scores.
- [ ] **Google:** add the site to Google Search Console and submit `https://YOUR-DOMAIN/sitemap.xml`. After about 4 weeks, check **Core Web Vitals** (real-visitor speed).
- [ ] **WhatsApp preview:** send your link to yourself on WhatsApp and check the preview image and title.
