# ShareDrobe — Vercel Deployment & Native Phone Install Guide

This guide covers shipping `sheen93/sharedrobe` to Vercel and installing ShareDrobe natively on Android (Chrome WebAPK / Samsung Internet) and iOS (Safari Home Screen App).

---

## 1. Vercel Project Configuration

### Environment Variables
Set these under **Vercel Project → Settings → Environment Variables** (for **Production** and **Preview**):

| Key | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project HTTPS URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase public anon/publishable key |
| `RESEND_API_KEY` | Resend API key for transactional friend, circle & nudge emails *(recommended)* |

### Function Region Matching
- Under **Vercel Project → Settings → Functions**, match your Vercel **Function Region** to your Supabase Postgres database region (e.g., both `iad1` US-East) so SSR page hops and Server Actions run with minimal database RTT.

---

## 2. Supabase Auth URL Configuration (Required for Mobile & PWA Links)

Open **Supabase Dashboard → Authentication → URL Configuration**:

1. Set **Site URL** to your production domain:
   - `https://<your-production-domain>`
2. Under **Redirect URLs**, add ALL of the following patterns:
   - `https://<your-production-domain>/**`
   - `https://<your-production-domain>/auth/confirm`
   - `https://*.vercel.app/**`
   - `https://*.vercel.app/auth/confirm`

> [!IMPORTANT]
> Adding `/auth/confirm` and wildcard preview URLs ensures email sign-up confirmations and `/handoff?token=...` deep-link logins redirect smoothly back into your installed PWA on HTTPS without falling back to `localhost`.

---

## 3. Phone Install & QA Verification Checklist

### Android (Chrome WebAPK & Samsung Internet)
1. Open your HTTPS Vercel URL in **Chrome** or **Samsung Internet**.
2. Tap **Install** on the floating ShareDrobe banner (or open **Profile → ShareDrobe Mobile App → Install ShareDrobe App**).
3. Accept the native WebAPK prompt.
4. Launch ShareDrobe from the Android home screen / app drawer:
   - Opens standalone with `#FAF7F2` theme header and masked rounded adaptive icon (`icon-maskable-512.png`).
   - Install prompts automatically disappear inside standalone mode (`Installed on Device`).

### iPhone / iPad (iOS Safari)
1. Open your HTTPS Vercel URL in **Safari** (if opened inside Instagram, WhatsApp, or iMessage, tap **How to Open → Open in Safari** or **Copy App Link** first).
2. Tap **How to Add** on the banner (or **Profile → Add to Home Screen**).
3. Tap the Safari **Share** button → **Add to Home Screen** → **Add**.
4. Launch from your Home Screen:
   - Displays opaque `180×180` Apple touch icon (`apple-touch-icon.png`) with zero black-transparency artifacts.

### Offline Fallback, Handoff Camera & Live Updates
1. Toggle **Airplane Mode** and tap any page / refresh → confirms the branded **`You're Offline`** screen (`/offline`) appears without redirecting to `/login` or serving stale authenticated closet HTML.
2. Disable Airplane Mode and tap **Try Again** → loads live SSR content cleanly.
3. Open a 24h QR Handoff link (`/handoff?token=...`) and scan from a friend's screen → rear camera opens cleanly in standalone mode (`Permissions-Policy: camera=(self)`).
4. Push a new Vercel deployment → open an already-installed PWA, confirm the **`New ShareDrobe version ready · Refresh`** toast appears and switches cleanly without stale chunk errors.
