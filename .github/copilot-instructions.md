# Guest House workspace

This repository is a Node/npm workspace. Keep new code in the service that owns it:

- `frontend/`: guest-facing React + TypeScript + Vite app
- `admin/`: separately served React + TypeScript + Vite operations app
- `databaz/`: Express API, Sequelize/MySQL models, migrations, and domain services
- `shared/`: shared API TypeScript types and request schemas

## Conventions

- Add public API client methods in `frontend/src/api/` and keep `frontend/src/api/index.ts` as the frontend API seam.
- Organize backend routers and handlers by feature. All API routes are under `/api`.
- Use Sequelize migrations under `databaz/migrations/`; migrations must not insert sample bookings or customer data.
- Keep Stripe, SMTP, database, and admin credentials in environment variables only. Do not expose secrets through `VITE_*` variables.
- Payment state is authoritative on the API. Never treat a browser redirect as proof that a card payment succeeded; verify Stripe sessions/webhooks.
- Email is best-effort and must not prevent a booking or payment state update from succeeding.
- Keep property photos under `frontend/public/Picture/`.

## Commands

- `npm run dev` — API and both Vite applications
- `npm test` — Mocha + Vitest workspaces
- `npm run build` — public and admin production builds
- `docker compose up --build` — MySQL, API, public site, and admin site

Do not add a separate login/register URL; guest authentication stays in the public home-page modal.
