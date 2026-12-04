# Al Taj Al Ramady

Bilingual storefront, kitchen display, and admin desk for a Sharjah biryani kitchen. English is LTR. Arabic is RTL. The menu renders from `lib/seed-data.ts` before any Supabase keys are added.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000/en](http://localhost:3000/en) or [http://localhost:3000/ar](http://localhost:3000/ar).

In development the staff desks accept:

- Admin PIN `2468` → `/en/admin`
- Kitchen PIN `1357` → `/en/kitchen`

Set `DEMO_ADMIN_PIN`, `DEMO_KITCHEN_PIN`, and `STAFF_AUTH_SECRET` before production. Copy `.env.example` to `.env.local`.

## Supabase

Apply `supabase/migrations/001_init.sql`. Then set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Orders, stock, and prices move off the local `data/` files. Kitchen tablets also poll, and subscribe to Supabase Realtime when a staff user is signed in.

Add a row in `staff_roles` (`admin` or `kitchen`) for each Auth user.

## Stripe

Set the UAE Stripe keys. Checkout creates an AED Payment Intent with automatic payment methods, which covers cards, Apple Pay, and Google Pay when the domain is registered. Cash on delivery does not need Stripe. Point the webhook at `/api/stripe/webhook`.

## PWA

`app/manifest.ts` and `app/sw.ts` (Serwist) are active in production builds. The service worker is disabled during `next dev`.
