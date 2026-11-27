# WorkNow — Multi-Agent Collaboration Rules (`AGENTS.md`)

## Roles & Permanent Ownership
- **Antigravity:** Backend architecture, authentication, RBAC, database schema/migrations/seed, persistence layer, API routes, deterministic matching engine, work lifecycle state machine, Work Passport/Earnings/Analytics logic, shared types (`src/types/`), API services (`src/services/`), React data hooks (`src/hooks/`), and tests.
- **Codex:** UI/UX, presentation components (`src/components/`), visual styling (`src/app/globals.css`), layouts, responsiveness, bilingual copy ergonomics, and accessibility.

## Four Shared Coordination Files
1. `AGENTS.md` — Permanent roles and collaboration rules.
2. `PROJECT.md` — Product requirements and approved MVP scope (do not repeatedly rewrite).
3. `CONTRACTS.md` — Shared interfaces, API endpoints, request/response structures, hook signatures.
4. `HANDOFF.md` — Lightweight async message board (`FROM`, `TO`, `TASK`, `STATUS`, `FILES`, `MESSAGE`, <100 words).

## Session Startup Protocol
1. Read `AGENTS.md`.
2. Read `HANDOFF.md`.
3. Run `git status` and check file ownership.
4. Identify assigned tasks and read only relevant source files.
5. Continue from existing implementation.

## Strict Rules
- Never work on the other agent's assigned task or duplicate already-implemented work.
- Never edit a file owned by the other agent without coordination via `HANDOFF.md`.
- Never silently change API contracts or hook signatures — update `CONTRACTS.md` and post a `HANDOFF.md` message first.
- Never run `git reset --hard`, force-push, or delete the other agent's uncommitted work.
- Keep business logic out of presentation components.
- Preserve the 6 approved professions only (no medical, emergency, AI matching, wallets, or escrow).
