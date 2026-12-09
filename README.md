# TravelTattoo — Bogotá Flagship Studio & Curated Weekend Platform

Full-stack production web application for **TravelTattoo**, connecting collectors from the United States and Canada with Bogotá's flagship multi-story tattoo studio led by **Cinturia**, paired with boutique lodging, private transfers, healing-aware local experiences, **Wompi Colombia** deposit checkout, a self-hosted dual calendar system, and an authenticated Supabase Admin Dashboard.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Database, Auth & Storage:** Supabase (PostgreSQL + Row Level Security, Supabase Auth, Supabase Storage buckets `artist-portfolios` and `assessment-references`)
- **Payments:** Wompi Colombia (`WidgetCheckout` + SHA-256 integrity signatures + dynamic webhook checksum verification + server-side transaction verification fallback)
- **Self-Hosted Calendars & Timezones:** Native TypeScript + `date-fns` + `Intl.DateTimeFormat` + RFC 5545 `.ics` generator
- **Transactional Emails:** Resend (`resend` SDK) with `.ics` attachments

---

## 1. Environment Setup

Copy `.env.example` to `.env.local` and populate all variables:

```bash
cp .env.example .env.local
```

Required variables:

- `NEXT_PUBLIC_APP_URL` — Public site URL (e.g. `http://localhost:3000` locally or `https://traveltattoo.co` in production)
- `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase public anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (server-side only, never exposed to client)
- `NEXT_PUBLIC_WOMPI_PUBLIC_KEY` — Wompi public key (`pub_test_...` for Sandbox, `pub_prod_...` for Live)
- `WOMPI_PRIVATE_KEY` — Wompi private key (`prv_test_...` for Sandbox, `prv_prod_...` for Live)
- `WOMPI_INTEGRITY_SECRET` — Wompi integrity secret (`test_integrity_...` / `prod_integrity_...`)
- `WOMPI_EVENTS_SECRET` — Wompi events secret (`test_events_...` / `prod_events_...`)
- `WOMPI_API_BASE_URL` — `https://sandbox.wompi.co/v1` for Sandbox, `https://production.wompi.co/v1` for Live
- `RESEND_API_KEY` — Resend API key
- `RESEND_FROM_EMAIL` — Verified sender address (e.g. `TravelTattoo Concierge <concierge@yourdomain.com>`)
- `ADMIN_NOTIFICATION_EMAIL` — Default `carlirows@gmail.com`
- `NEXT_PUBLIC_WHATSAPP_NUMBER` — Studio WhatsApp number without `+` (e.g. `573001234567`)
- `DEFAULT_CONSULTATION_MEETING_URL` — Default Google Meet or Zoom URL for consultation `.ics` invites

---

## 2. Supabase Migrations, Seed & Admin User Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the contents of:
   - `supabase/migrations/001_initial_schema.sql` (creates all 11 tables, RLS policies, `is_admin()` helper, and storage buckets `artist-portfolios` and `assessment-references`)
   - `supabase/seed.sql` (seeds `admin_users` with `carlirows@gmail.com`, 10 resident artists including Cinturia, 3 packages, 2 pain-management add-ons, and default `studio_settings`)
3. **Create the Initial Admin Auth User:**
   - Go to **Authentication → Users → Add User** in your Supabase Dashboard.
   - Create a user with email `carlirows@gmail.com` and a strong password (check **Auto Confirm User**).
   - Verify `carlirows@gmail.com` is present in `public.admin_users` (inserted by `seed.sql`).
4. Sign in at `/admin/login` using `carlirows@gmail.com` and your password.

---

## 3. Wompi Colombia Configuration (Sandbox → Production)

TravelTattoo enforces **COP** (`currency: "COP"`) integer `amountInCents` for Wompi while displaying all storefront prices in **USD**. The 25% deposit is converted server-side using `usd_to_cop_rate` from `studio_settings`.

### Sandbox Setup & Testing
1. Log in to your **Wompi Comercio Dashboard (Sandbox)** (`comercios.wompi.co` → Sandbox mode).
2. Copy the 4 Sandbox keys into `.env.local` / Vercel:
   - `NEXT_PUBLIC_WOMPI_PUBLIC_KEY=pub_test_...`
   - `WOMPI_PRIVATE_KEY=prv_test_...`
   - `WOMPI_INTEGRITY_SECRET=test_integrity_...`
   - `WOMPI_EVENTS_SECRET=test_events_...`
   - `WOMPI_API_BASE_URL=https://sandbox.wompi.co/v1`
3. Register your webhook endpoint in Wompi Dashboard under **Desarrolladores → URL de eventos**:
   - `https://<your-domain>/api/webhooks/wompi`
   - (For local testing, expose localhost via `ngrok` or `cloudflared` and set that HTTPS URL as your Sandbox URL de eventos.)
4. Test end-to-end payments on `/book` using Wompi's official Sandbox test cards (e.g., approved/declined test cards listed in Wompi's Colombia documentation).
   - Note: Even if a webhook arrives a few seconds after redirect, `/booking/confirmation` automatically invokes `/api/bookings/verify-wompi` using `WOMPI_PRIVATE_KEY` to sync the transaction immediately.

### Switching to Production
Strictly update these 5 environment variables in Vercel (zero code changes required):
- `NEXT_PUBLIC_WOMPI_PUBLIC_KEY=pub_prod_...`
- `WOMPI_PRIVATE_KEY=prv_prod_...`
- `WOMPI_INTEGRITY_SECRET=prod_integrity_...`
- `WOMPI_EVENTS_SECRET=prod_events_...`
- `WOMPI_API_BASE_URL=https://production.wompi.co/v1`

And register `https://<your-production-domain>/api/webhooks/wompi` in your Production Wompi Dashboard ("URL de eventos").

---

## 4. Resend, Exchange Rate & Consultation Hours

- **Resend:** Add and verify your sending domain in [resend.com](https://resend.com), set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Emails with `.ics` calendar attachments are automatically sent upon deposit confirmation and consultation booking.
- **USD → COP Exchange Rate:** Log into `/admin` → **Calendar & FX Rate** tab. Click **Live Rate** to fetch the current market rate or type a custom studio rate and click **Save Studio Settings**.
- **Consultation Hours & Video Link:** In `/admin` → **Calendar & FX Rate**, configure open days of the week, start/end hours in Bogotá time (`COT / UTC-5`), slot duration, and the default Google Meet/Zoom URL included in `.ics` invites.

---

## 5. Local Development & Verification

```bash
npm install
npm run test       # Run Vitest unit tests
npm run typecheck  # Run TypeScript check
npm run lint       # Run ESLint
npm run build      # Verify production build
npm run dev        # Start local dev server at http://localhost:3000
```

---

## 6. Deploying to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket and import into Vercel.
2. Add all environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
3. Deploy. Update `NEXT_PUBLIC_APP_URL` to your Vercel domain and register `https://<your-vercel-domain>/api/webhooks/wompi` in Wompi.
