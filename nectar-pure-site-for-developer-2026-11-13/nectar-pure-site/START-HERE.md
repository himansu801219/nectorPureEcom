# Nectar Pure website: start here

This guide is for you, the owner. It needs no coding knowledge. Technical details for your developer are in [README.md](README.md).

**New (7 November 2026):** the site now runs on Cloudflare.
- [REPORT.md](REPORT.md): what was checked and fixed, with before and after scores.
- [MANUAL-CHECKLIST.md](MANUAL-CHECKLIST.md): what only you can do.
- [DEPLOY.md](DEPLOY.md): how to put the site live.
- [UPDATING.md](UPDATING.md): how to change it safely and undo mistakes.
- [ADMIN.md](ADMIN.md): your admin panel at `/admin` for sales, orders, customers and messages.

---

## 1. Open the website on your computer

1. Install **Node.js (LTS version)** from https://nodejs.org. You only do this once.
2. Double-click **`Open Website.bat`** in this folder.
3. Wait. The first time takes a few minutes. Your browser opens by itself at http://localhost:3000.
4. Keep the black window open while you use the site. Close it to stop the site.

The site updates by itself when you save a file. No restart is needed for text and prices.

### Try a full order

You can do this now, with nothing connected. No money moves and no parcel is booked.

1. Click **Add to cart**, then go to checkout and fill in your details.
2. Click **Pay securely**. A **Test payment** window opens.
3. Click **Payment succeeds** to see the order confirmation, or **Payment fails** to see what a customer sees when a payment fails.
4. Open **Track order** and enter the order ID and mobile number.

Test orders disappear when you close the black window. The test window appears only on your computer: on the live website it can never open.

### Try a customer account

Click the **person icon** at the top of the site and enter any email. On your computer, the code appears on screen because no email service is connected. On the live site, customers get it by email.

Customers never have to make an account: they can still check out as a guest. With an account, they sign in with a code (no password), their details fill in at checkout, and they can see all their orders, update their details, or delete their account.

## 2. How to edit safely

- Edit with **Notepad++** or **VS Code**. Both are free. Avoid plain Word for these files.
- Change only the text **between the quote marks**. Keep the quotes, commas and brackets exactly as they are.
- Make a copy of a file before you change it, so you can go back.
- If the site shows a red error after you save, undo your last change and save again.

## 3. What to change, and where

| I want to change | File | What to look for |
| --- | --- | --- |
| **Prices and MRP** | `lib/products.ts` | `PACKS`. `price` is the selling price, `mrp` is the MRP |
| **Delivery charge (₹40)** | `lib/products.ts` | `SHIPPING`, then `deliveryFee` |
| **Delivery time** | `lib/products.ts` | `SHIPPING`, then `deliveryEstimate` |
| Email, address, GST number | `content/site-copy.ts` | `company`, at the very top |
| **FSSAI licences** | `content/site-copy.ts` | `company`, then `manufacturer` and `marketer` |
| Number shown for WhatsApp | `content/site-copy.ts` | `company`, then `whatsapp` |
| Number the WhatsApp buttons open | `.env.local` | `NEXT_PUBLIC_WHATSAPP_NUMBER` (digits only: `919334691830`) |
| Instagram, YouTube, Facebook | `content/site-copy.ts` | `company`, then `social`. Paste full links and the icons appear |
| Ingredients, nutrition, storage | `content/site-copy.ts` | `product` |
| Hero heading and Hindi slogan | `content/site-copy.ts` | `hero`, and `taglineHindi` in `company` |
| "Honest masala" blocks | `content/site-copy.ts` | `why` |
| Questions and answers | `content/site-copy.ts` | `faq` |
| About us story | `content/site-copy.ts` | `about`, then `story` |
| **Customer reviews** | `content/site-copy.ts` | `reviews` (see section 4) |
| **Terms, privacy, refund, shipping** | `content/policies.ts` | Each policy has its own section, written in plain sentences |
| Pack photos | `assets/` folder | See section 5 |

**Change a price or legal detail in one place only.** The cart, checkout, emails and policies all read from these files.
If you change the delivery charge or delivery time, also read `content/policies.ts` and the FAQ to make sure the words still match.

## 4. Add a real customer review

Only real reviews, with the customer's permission to use their name and photo. Fake reviews are illegal in India.

1. Save the customer's photo as a `.webp` or `.jpg` in `public/reviews/`, for example `priya.webp`. A portrait photo works best.
2. Open `content/site-copy.ts` and find this line:

   ```ts
   export const reviews: Review[] = [];
   ```

3. Replace it with this, using the customer's real details:

   ```ts
   export const reviews: Review[] = [
     { name: "Priya S.", city: "Patna", rating: 5, date: "2026-11-20", text: "Their review, in their own words.", photo: "/reviews/priya.webp" },
   ];
   ```

Add one line for each customer. Keep each review under about 300 characters so it fits the block nicely. If you have no photo, leave out `photo` and the block shows their first letter instead.

**Why you see "Sample customer" blocks:** those appear only on your own computer, so you can see the design. The live website never shows them. Until you add real reviews, it shows a "Be among our first customers" panel.

## 5. Change the pack photos

1. Replace `assets/pack-front.jpg` or `assets/pack-back.webp` with the new photo, using the same file name.
2. Ask your developer to run `npm run assets`, or run it yourself in a terminal. This cuts out the pack and makes every image size the site needs.

Dish pictures are in `public/dishes/`. Replace a file with one of the same name.

## 6. Connect payment, delivery and email

Everything is already built. It switches on by itself once you paste the keys into **`.env.local`** on your computer, or into your hosting settings for the live website.
Never send your keys in chat, email or WhatsApp, and never share the `.env.local` file.

**To take real orders on the live website you need Razorpay and Supabase.** Without Razorpay, the Pay button stays off and customers are sent to WhatsApp. Without Supabase, orders are refused, so that no paid order is ever lost. Shiprocket and Resend are optional: without them, you book couriers by hand and no emails go out, so check orders in Supabase.

**Customer accounts on the live website need Supabase and Resend,** because codes go out by email. Until both are connected, the My account page says accounts are being set up, and guest checkout keeps working.

What happens as you connect each one:

- **Razorpay added:** the real Razorpay window replaces the test window. No code changes.
- **Razorpay test keys (`rzp_test_`):** you pay with fake cards. If Shiprocket is connected, the order appears in its panel but no courier is bought, so no wallet money is spent.
- **Razorpay live keys (`rzp_live_`):** real money, and couriers are booked automatically.

| Service | What it does | Where to get the keys |
| --- | --- | --- |
| **Razorpay** | Takes payment | razorpay.com → Settings → API Keys |
| **Supabase** | Stores orders. **Required on the live site** | supabase.com → your project → Settings → API. Also run `supabase/schema.sql` once |
| **Shiprocket** | Books the courier automatically after payment | shiprocket.in → Settings → API. Create a separate API user |
| **Resend** | Sends order emails | resend.com → API Keys. Verify your domain first |

After pasting the keys, run this to test them. It shows OK or FAIL for each service and never prints your keys:

```bash
npm run check
```

**Using another delivery partner?** Your developer changes one file, `lib/shipping.ts`. Nothing else changes.

Your developer's step-by-step instructions are in [README.md](README.md).

## 7. Before you go live: please confirm

**You must check these**

- [ ] **Prices.** ₹149, ₹289 and ₹559 are my placeholders. The MRP must match what is printed on your pack.
- [ ] **Sodium on the pack.** It is removed from the website, but the back-of-pack photo and the real pack still print it. Ask your FSSAI consultant whether the label needs a corrected value instead.
- [ ] **Second licence on the pack.** The pack prints only 20425343000029. The website also shows 20426342000015.
- [ ] **Company name.** The site says "Nectar Pure Lifestyle LLP", as on the pack. Change it if your registration says "Nectarpure".
- [ ] **Process claims.** "Hammer mill keeps spices cold" and "automatic packing machine" must be true for your actual process.

**I assumed these. Change them if they are wrong**

- [ ] Delivery across India, dispatch in 1–2 days, delivery in 3–7 working days
- [ ] Damage or wrong-item complaints within 48 hours, refunds in 5–7 working days
- [ ] At least 30% of shelf life, or 45 days, left at delivery
- [ ] Himanshu Kumar as Grievance Officer
- [ ] Courts at Purnea for disputes
- [ ] The About us story

**Get one lawyer to read the policy pages once.** They are written for the Consumer Protection Act 2019, the E-Commerce Rules 2020 and the DPDP Act 2023, but they are not a lawyer's sign-off.

## 8. What to give your developer

Give them the zip file or this folder, and point them to `README.md`. Do **not** include `.env.local` unless you trust them with your keys.
