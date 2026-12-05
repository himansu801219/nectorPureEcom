# Your admin panel: how to use it

The admin panel is your private control room. It shows sales, orders, customers and messages, and lets you update orders.

**Address:** `https://YOUR-DOMAIN/admin`, for example https://nectarpurelifestyle.com/admin. It works on your phone and on a computer.

---

## 1. Switch it on (one time)

You need three things in Cloudflare (Workers & Pages → `nectar-pure` → Settings → Variables and Secrets, and also Settings → Build → Variables and secrets). After adding them, redeploy, as described in DEPLOY.md step 3.

| Setting | What to put |
| --- | --- |
| `ADMIN_EMAILS` | The emails allowed in, separated by commas, e.g. `owner@gmail.com, manager@gmail.com` |
| Supabase keys | Already needed for orders (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) |
| Resend keys | Already needed for emails (`RESEND_API_KEY`, `EMAIL_FROM`). Sign-in codes are sent by email |

**Also update the database once:** in Supabase → **SQL Editor**, open `supabase/schema.sql` from this folder, paste the whole file and click **Run**. It is safe to run again. It adds the new parts: saved contact messages, admin sign-ins, the activity log, order notes and the WhatsApp channel.

Until all of this is done, `/admin` shows "The admin panel isn't switched on yet", and nobody can get in.

## 2. Signing in

1. Open `/admin`.
2. Type your email and tap **Send me a sign-in code**.
3. Check your email (and spam) for a 6-digit code, then type it in. You stay signed in for 12 hours.

There is no password to remember or leak. Only emails in `ADMIN_EMAILS` ever receive a code. Anyone else sees the same message, but no code is sent, so outsiders can't even tell which emails are admins.

**To add or remove a staff member**, change `ADMIN_EMAILS` in Cloudflare and redeploy. Someone removed from the list is locked out immediately, even if they were signed in.

**Lost your phone?** Sign in on another device → **Settings** → **Sign out on all devices**.

## 3. What each page does

### Dashboard
- Choose a period at the top: Today, 7 days, 30 days, 90 days, 12 months or All time. All dates use Indian time.
- **Sales, paid orders, average order, buyers**, each compared with the previous period of the same length.
- **Waiting to ship:** paid orders you haven't shipped. Tap the card to see them. Check this every day.
- **Unpaid checkouts:** people who started paying but didn't finish, and what percentage of checkouts end up paid.
- **Refunded**, **new messages**, **sales by day** (a chart), **order progress**, **pack sizes sold**, **top states** and **top cities**.
- **Follow up:** people from the last 7 days who didn't finish paying and haven't ordered since, each with a WhatsApp button and a ready-made polite message.

### Orders
- Search by order ID, mobile number, name, email or city. Filter by payment, delivery status or dates.
- **Download Excel (CSV):** the orders matching your filters, with full address, items, amounts, payment ID and channel. Use it for accounts and GST. It opens in Excel or Google Sheets.
- **+ Add WhatsApp order:** record an order taken on WhatsApp or by phone. Prices are calculated exactly as on the website. Choose "Already paid" (UPI, cash or bank) or "Not paid yet". Tick the box if you want the courier booked and emails sent automatically.

### One order (tap an order ID)
- Items, totals, customer details, the delivery address (ready to copy onto the parcel), and payment and courier details.
- **WhatsApp** the customer in one tap, and **Send tracking link** once a link is added.
- **Update the order:**
  - **Delivery status:** To pack → Packed → Shipped → Delivered (or Cancelled). Unpaid orders can't be packed or shipped.
  - **Courier, AWB and tracking link:** the customer sees these on the website's Track order page. Links must start with `https://`.
  - **Private note:** only admins see it.
  - **Mark as paid:** only for WhatsApp/phone orders, once the money has reached you. Website payments are always confirmed by Razorpay itself.
  - **Mark as refunded:** do the refund in Razorpay first (or by UPI), then record it here. This button does **not** send money.
- **History:** who changed what on this order, and when.

### Inventory
- **Live stock balance:** displays current physical pouches (250 g) in the warehouse and total kilograms of finished masala available.
- **Available to sell:** automatically deducts pouches reserved in orders that are paid and waiting to ship.
- **Pack capacity:** shows maximum deliverable packs for 250 g, 500 g, and 1 kg bundles based on available stock.
- **Restock batch:** add newly packaged production batches with lot/batch numbers and notes.
- **Physical recount:** update the stock count directly after conducting a warehouse physical audit.
- **Write off damaged:** record torn pouches, sealing defects, or expired samples with reason tracking.
- **Low stock alert:** customizable threshold (e.g. 20 pouches) that flags warning banners on the dashboard and storefront.
- **Pack toggle:** temporarily turn off a specific pack size (e.g. if carton boxes for 1 kg run out).
- **Movement log:** full audit trail of every addition, online order sale deduction, refund restock, and manual adjustment.

### Customers
Everyone who has paid, grouped by mobile number: how many orders, how much they spent, and their first and latest order. Sort by latest, most spent or most orders.

### Messages
Messages from the website's Contact page. Reply by email or WhatsApp, then mark the message **Replied** or **Archive** it. Your privacy policy promises messages are deleted once dealt with, so **Delete** old ones.

### Activity
Every sign-in, failed sign-in attempt and change, newest first. Red rows are failed sign-ins. Many of them from an IP address you don't recognise could mean someone is trying to get in. Change your email password, and remove unknown emails from `ADMIN_EMAILS`.

### Settings
Which services are connected (Razorpay live or test, Supabase, email, Shiprocket, Turnstile), who can sign in, and links to Razorpay, Supabase, Shiprocket, Resend, Cloudflare and Google Search Console.

## 4. Your daily routine (5 minutes)

1. Open **Dashboard** and check **Waiting to ship** and **Physical stock**. If stock is low, tap it to see the **Inventory** panel and record a new batch.
2. For each order: pack it, then set it to **Packed**. Once handed to the courier, set **Shipped** and add the tracking link, then tap **Send tracking link**.
3. Look at **Follow up** and WhatsApp anyone who might need help finishing their order.
4. Check **Messages**.
5. Once a month: **Download Excel** for your accountant, and delete old messages.

## 5. Safety rules

- Use only your own email account, protected by a strong password and two-step verification. Whoever can read your email can sign in.
- Don't share sign-in codes with anyone. Nectar Pure will never ask for one.
- Customer details are personal data under India's DPDP Act. Use them only to deliver orders and answer questions. Don't send offers unless the customer agreed to receive them. Keep downloaded Excel files private and delete them when you no longer need them.
- **Extra lock (optional, free):** Cloudflare **Zero Trust → Access** can require a second email check before the `/admin` page even loads. Ask your developer to protect the path `/admin*` with your email.

## 6. On your own computer (testing)

Run `Open Website.bat`, then open http://localhost:3000/admin.
- With `ADMIN_EMAILS` empty, any email can sign in, and the code is shown on screen (a red "Test mode" bar says so).
- Place test orders through the shop to see them in the admin. Test data disappears when you close the black window.
- Test orders are always left out of the numbers on the live site.
