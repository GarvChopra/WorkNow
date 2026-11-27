# WorkNow — Location-Independent Blue-Collar Employment Platform (MVP v1)

**Work Anywhere. Earn Anywhere.**

WorkNow is a mobile-first Progressive Web Application (PWA) built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase/PostgreSQL. It connects skilled and semi-skilled blue-collar workers with nearby short-term paid work across six approved trade categories, featuring availability-based deterministic matching, a portable **Work Passport**, and **New City Mode**.

## Approved MVP Categories
1. Carpenter (बढ़ई)
2. General Helper (सामान्य सहायक)
3. Painter (पेंटर)
4. Plumber (प्लंबर)
5. Electrician (इलेक्ट्रीशियन)
6. Loading and Unloading Worker (लोडिंग और अनलोडिंग कामगार)

## Quick Start (Local Demo Mode — Zero External Setup)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

When Supabase environment variables are not configured, WorkNow automatically runs in **clearly labelled Local Demo Mode**:
- Data is persisted locally in `.worknow-data/db.json` (real read/write state across reloads).
- Phone OTP authentication accepts demo OTP `123456` (displayed in the demo banner) and also provides 1-click Demo Account sign-in for Worker, Employer, and Admin roles.

### Demo Accounts
| Role | Name | Phone | Demo OTP | Notes |
| --- | --- | --- | --- | --- |
| Worker (Relocating) | Ramesh Kumar (Carpenter) | `+919811001001` | `123456` | Previously worked in Patna; relocated to Delhi (Civil Lines) with portable Work Passport |
| Worker (Local) | Sunil Yadav (Electrician / Plumber) | `+919811001002` | `123456` | Verified local worker in North Delhi |
| Employer (Property Manager) | Rajesh Sharma (North Campus PG) | `+919811002001` | `123456` | Verified PG operator in Civil Lines, Delhi |
| Employer (Contractor) | Anita Verma (Verma Interiors & Logistics) | `+919811002002` | `123456` | Bulk hiring contractor (Loading/Unloading & Carpentry) |
| Admin (Protected) | WorkNow Operations Admin | `+919999000001` | `123456` | Protected admin panel at `/admin` |

## Production Supabase Setup

1. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_APP_MODE=supabase`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `WORKNOW_SESSION_SECRET` (random 32+ char string)
2. Apply database schema and seed data:
   - Run `supabase/migrations/0001_initial_schema.sql` in your Supabase SQL Editor (or via `supabase db push`).
   - Optionally run `supabase/seed.sql` for clearly labelled demo records.
3. Configure Phone Auth (SMS provider) in Supabase Authentication settings.

> **Security Note:** `SUPABASE_SERVICE_ROLE_KEY` and `WORKNOW_SESSION_SECRET` are strictly server-side and are never imported into client components.

## Scripts
- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run typecheck` — TypeScript strict check
- `npm run test` — Run Vitest unit & domain tests

## Installing WorkNow as a Mobile App (PWA)

Once deployed on an HTTPS URL (e.g. Vercel):

### Android (Chrome / Edge)
1. Open the deployed HTTPS URL in **Google Chrome**.
2. Tap the **Install App** banner at the top of the screen (or tap the browser menu `⋮` → **Add to Home screen** / **Install app**).
3. Tap **Install**. WorkNow opens fullscreen in standalone mode with its green icon.

### iPhone / iPad (Safari)
1. Open the deployed HTTPS URL in **Safari**.
2. Tap the **Share** button (square with upward arrow) at the bottom bar.
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.
4. Launch **WorkNow** from your home screen in standalone mode.

> **Offline & Privacy Guarantee:** The service worker (`public/sw.js`) caches only static UI assets and the `/offline` screen. It **never** caches `/api/*`, authentication sessions, or live job availability.

## Deploying Free on Vercel (HTTPS)
1. Push this repository to a private GitHub repository.
2. Import the repository in [vercel.com](https://vercel.com) (Hobby free tier) — Next.js 15 is auto-detected.
3. Set environment variables:
   - `NEXT_PUBLIC_APP_MODE=demo` (or `supabase` once Supabase credentials are configured)
   - `WORKNOW_SESSION_SECRET=<random-32-char-secret>`
4. Deploy. HTTPS, `/manifest.json`, `/sw.js`, and `/offline` work automatically.

## Multi-Agent Workflow
See `AGENTS.md`, `PROJECT.md`, `CONTRACTS.md`, `HANDOFF.md`, and `QA_REPORT.md` for shared engineering, QA, and UI handoff guidelines.
