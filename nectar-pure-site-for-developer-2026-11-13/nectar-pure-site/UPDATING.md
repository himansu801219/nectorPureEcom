# How to update the website safely

The short version: **change one thing, preview it, save it as a step, then publish.** If anything goes wrong, you can always go back.

## The safe routine (every time)

1. **Open GitHub Desktop.** The top-left should show `nectar-pure-site` and the branch `main`. Click **Fetch origin** so you have the latest version.
2. **Make one change.** Edit with VS Code or Notepad++, never Word. Change only the text between the quote marks. [START-HERE.md](START-HERE.md) section 3 shows which file holds which text or price.
3. **Preview it on your computer:** double-click `Open Website.bat`. Check the page you changed on a narrow window (phone size) and a wide one. If you see a red error, undo your last edit (Ctrl+Z), save, and look again.
4. **Save it as a step:** in GitHub Desktop, the left panel lists the changed files. Check they are only the ones you meant to change. Write a short summary (for example "Price 250 g to ₹159") and click **Commit to main**.
5. **Publish:** click **Push origin**. Cloudflare rebuilds the live site within 2–4 minutes. Its progress shows in Cloudflare → Workers & Pages → `nectar-pure` → **Deployments**.
6. **Check the live site** on your phone. Open it in a private tab so you don't see an old saved copy.

## If something goes wrong

| Situation | What to do |
| --- | --- |
| The live site is broken right now | Cloudflare → Workers & Pages → `nectar-pure` → **Deployments** → the last good deployment → ⋯ → **Rollback**. The site is fixed in seconds. Then fix the files calmly. |
| You want to undo a saved step | GitHub Desktop → **History** → right-click the step → **Revert changes in commit** → **Push origin**. This adds an "undo" step; nothing is deleted. |
| You changed files but haven't saved a step yet, and want to throw the changes away | GitHub Desktop → right-click the file → **Discard changes**. |
| The Cloudflare build failed | Deployments → click the failed one → **View build log**. The live site keeps the last good version until a build succeeds. Undo your last step, or send the log (never your keys) to a developer. |

## Rules that keep the site safe

- **Never put keys or passwords in the code**, and never in anything that starts with `NEXT_PUBLIC_`. Keys go only into Cloudflare's settings (DEPLOY.md step 3) and your own `.env.local`.
- **Never upload `.env.local`.** It's already excluded; GitHub Desktop won't list it.
- **Prices live in one place:** `lib/products.ts`. The server re-checks every price, so nobody can change a price from their browser.
- After changing **keys or settings** in Cloudflare, **redeploy** (Deployments → Retry deployment). Settings are read when the site is built.
- After changing the **Hindi tagline** (`taglineHindi` in `content/site-copy.ts`), run `npm run fonts` once. The site uses a small font file made only for those letters.
- After replacing **pack photos** in `assets/`, run `npm run assets` (START-HERE.md section 5).
- **Security headers** (what other websites the site may load) are in `security-headers.mjs`. If a new service (for example a chat widget) doesn't load, its address must be added there. Ask a developer: an over-wide rule weakens protection.
- **Don't add big new libraries** without a developer: the free Cloudflare plan allows 3 MB of server code, and the site uses 2.64 MB.

## Small changes that are safe to do yourself

- Wording, FAQs, reviews (real ones only), About story: `content/site-copy.ts`
- Prices, delivery charge, delivery time: `lib/products.ts` (then reread the policies and FAQ so the words still match)
- Policy text: `content/policies.ts`
- WhatsApp number: `NEXT_PUBLIC_WHATSAPP_NUMBER` in Cloudflare settings (then redeploy), and `company.whatsapp` in `content/site-copy.ts`

## Ask a developer for

- Anything in the `components/three/` folder (the 3D pouch)
- Payment, order, account or email code (`app/api/`, `lib/`)
- Adding a new third-party script or service
- Updating packages (`npm update`), because they can break the build
