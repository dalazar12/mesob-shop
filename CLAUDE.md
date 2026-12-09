# Mesob Shop – project plan

Ethiopian e-commerce store. Prices and payments in ETB.

## Stack
Next.js 15 (App Router) · TypeScript · Tailwind CSS 3 · Lucide icons · Supabase (Postgres + Auth, `@supabase/ssr`) · Chapa (ETB payments: Telebirr, CBE Birr, cards)

## Structure
- `supabase/schema.sql` – tables, RLS, admin trigger, seed data (run once in the Supabase SQL editor)
- `src/lib/` – supabase clients (browser, server, service-role), cart context, ETB/phone helpers
- `src/middleware.ts` – refreshes session, protects `/admin`, `/checkout`
- `src/app/` – `/` home, `/products` (search, category, price filter), `/products/[id]`, `/cart`, `/checkout`, `/checkout/verify`, `/login`, `/signup`, `/admin`
- `src/app/api/checkout/route.ts` – validates cart server-side, creates order, initializes Chapa

## Rules
- Never trust client prices: the server re-reads prices from the database.
- Service-role key and Chapa secret stay server-side only.
- Orders become `paid` only after the server verifies the stored Chapa `payment_ref`.
- Admin = `profiles.role = 'admin'`.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill the keys.
3. Run `supabase/schema.sql` in Supabase → SQL Editor. For an existing database, also run `supabase/migrations/20261209_add_payment_ref.sql`.
4. Sign up in the app, then run: `update profiles set role='admin' where id = (select id from auth.users where email='YOU@EMAIL');`
5. `npm run dev`

## Status
- [x] Schema, config, auth, catalog, cart, checkout, Chapa init + verify, admin basics
- [ ] Chapa webhook, product image upload (Supabase Storage), order history page, email receipts
