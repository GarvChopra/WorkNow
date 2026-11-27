# WorkNow — Project Context & MVP Specification

## Vision
**Work Anywhere. Earn Anywhere.**

WorkNow is a location-independent, availability-based blue-collar employment platform for India. A skilled or semi-skilled worker moving to a new city (for example, a carpenter relocating from Patna, Bihar to Delhi without local contacts) can switch their location, go online, discover nearby paid work opportunities, accept suitable assignments, complete them, confirm payment, and retain a portable **Work Passport** wherever they travel.

This is **not** a corporate job board, emergency service, or medical marketplace. It is inspired by ride-hailing availability and deterministic dispatch workflows, adapted for real-world blue-collar assignments.

## Strategic Guardrails
- **SmartPoli Boundary:** SmartPoli (medication adherence) remains completely separate. WorkNow is an independent exploratory MVP.
- **No False Promises:** Never promise guaranteed employment, guaranteed income, or guaranteed 10-minute arrival. Show actual availability and realistic timelines.
- **Free MVP Validation:** Both workers and employers use MVP v1 for free. Workers are never charged merely to access job opportunities.

## Approved MVP Service Categories (Strictly 6)
1. `carpenter` — Carpenter (बढ़ई)
2. `general_helper` — General Helper (सामान्य सहायक)
3. `painter` — Painter (पेंटर)
4. `plumber` — Plumber (प्लंबर)
5. `electrician` — Electrician (इलेक्ट्रीशियन)
6. `loading_unloading` — Loading and Unloading Worker (लोडिंग और अनलोडिंग कामगार)

> **Hard Scope Restriction:** Do NOT add medical/healthcare professionals, emergency dispatch, corporate jobs, AI matching, in-app wallets, escrow, paid subscriptions, continuous GPS tracking, social feeds, or advanced map routing in MVP v1.

## Operational City
- **Initial operational city:** Delhi (e.g., Civil Lines, Rohini, Laxmi Nagar, Saket, Karol Bagh, Dwarka).
- **Demo relocation cities:** Patna, Noida, Gurugram, Jaipur (clearly labelled as demonstration locations for New City Mode).

## User Roles
1. **Worker:** Availability toggle, nearby work discovery, deterministic offers, job acceptance/decline, My Work lifecycle, Earnings ledger (Cash/UPI confirmations), Work Passport, New City Mode, Notifications.
2. **Employer / Customer:** Post single or multi-worker jobs (bulk hiring), browse available workers, inspect Work Passports, confirm workers (atomic overbooking guard), track attendance, confirm completion, confirm direct Cash/UPI payment, leave feedback, report disputes/fraud.
3. **Admin (Protected):** Platform analytics from live stored data, worker/employer verification (separating verified vs self-reported skills), manual worker-job matching, booking/job oversight, dispute resolution, fraud review, account suspension, and service category view.

## Trust, Safety & Payments
- Direct Cash or UPI payments between employer and worker; WorkNow records confirmations only (no custody, wallet, or escrow).
- Pending and disputed wages are strictly separated from confirmed earnings.
- Private worksite address is hidden from workers until their booking is `confirmed`.
- Adult worker eligibility (18+) and explicit location-sharing consent are collected at onboarding.
- Never display unverified users or self-reported skills as independently verified.
- No public identity document exposure.
