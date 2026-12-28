# Deploying to Vercel Free Tier (Hobby)

This portfolio is built specifically for **Vercel's Free Tier** (static Vite frontend + 3 lightweight Node.js serverless functions under `/api/`):

- `api/auth.js` — Stateless HMAC-SHA256 cookie auth for `/abhishek`
- `api/content.js` — Reads/writes blogs, featured work, and initial page settings
- `api/contact.js` — Receives Contact form messages, stores them in your `/abhishek` Inbox, and optionally emails them directly to your Gmail

## 1. Deploy to Vercel (Free)

Push the `portfolio/` directory to GitHub and import it in [vercel.com/new](https://vercel.com/new) (Framework Preset: **Vite**). `vercel.json` is already configured so `/abhishek`, `/blog`, and `/blog/:slug` work directly without 404s.

## 2. Add Free Persistent Storage (Upstash Redis via Vercel Marketplace)

Vercel serverless functions have an ephemeral filesystem, so to make edits made in `/abhishek` (blogs, featured work, settings, inbox messages) persist permanently for free:

1. In your Vercel Project → **Storage** → **Browse Marketplace** → choose **Upstash Redis** (**Free plan**: 500,000 commands/month, 256 MB).
2. Connect it to your project—Vercel automatically injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
3. Our backend (`api/_store.js`) detects those env vars automatically via native `fetch()`—zero code changes needed!

## 3. Set Admin Password Environment Variables

In Vercel Project → **Settings → Environment Variables**, add:

| Variable | Value | Purpose |
| :--- | :--- | :--- |
| `ADMIN_PASSWORD` | Your strong secret password | Unlocks `/abhishek` login |
| `AUTH_SECRET` | Random 32+ char string | Signs `HttpOnly` admin session cookies |
| `CONTACT_TO_EMAIL` | `abhishekgowtam102007@gmail.com` | Destination email for contact messages |

## 4. Receive Contact Messages Directly in Gmail (Free)

Every Contact form submission is **automatically saved in your `/abhishek` → Inbox tab**. To **also receive instant email notifications** in your Gmail for free, add **either** one of these in Vercel Environment Variables:

- **Option A — Web3Forms (Fastest, Free, Zero DNS setup)**:
  1. Go to [web3forms.com](https://web3forms.com), enter `abhishekgowtam102007@gmail.com`, and copy the free Access Key from your inbox.
  2. Add `WEB3FORMS_ACCESS_KEY=<your-key>` in Vercel Environment Variables and redeploy.
- **Option B — Resend (Free: 3,000 emails/month)**:
  1. Create a free API key at [resend.com](https://resend.com).
  2. Add `RESEND_API_KEY=re_...` (and optionally `RESEND_FROM_EMAIL`) in Vercel Environment Variables and redeploy.
