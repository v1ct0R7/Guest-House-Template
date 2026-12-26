# Guest House template

Modernized accommodation and guest-shop application: a React/Vite public site, a separate React/Vite operations dashboard, and an Express API backed by MySQL and Sequelize.

## Project layout

- `frontend/` — public site, guest accounts, booking requests, cash shop orders, and destination previews
- `admin/` — separately served booking approvals, cash-order fulfillment, product management, and legacy payment review
- `databaz/` — API, Sequelize models, MySQL migrations, payment/email services, and tests
- `shared/` — API TypeScript contracts
- `docker-compose.yml` — local MySQL + API + public site + admin app

## Make it yours

- Name, address, phone, email: `frontend/src/config/site.ts`
- Name in the admin app: `admin/src/config/site.ts`; in emails and payments: `databaz/src/config/site.js`
- Apartment record and shop products: `databaz/src/config/catalog.js`; nightly prices: `databaz/src/config/pricing.js`
- Photos: replace the placeholders in `frontend/public/Picture/vila/` and `thumbs/`, keeping the file names (listed in `frontend/src/data/gallery.ts`)
- Logo and icons: `logo.svg`, `favicon.svg`, `apple-touch-icon.png` in `frontend/public/` and `admin/public/`
- Page titles: `frontend/index.html`, `admin/index.html`
- Texts, amenities and the local travel tips (sample content about Albania): `frontend/src/contexts/SiteSettingsContext.tsx` and `frontend/src/pages/Home.tsx`

## Run the complete app with Docker

1. If `.env` does not already exist, copy `.env.example` to `.env`; otherwise merge the missing settings without overwriting existing credentials. Set `JWT_SECRET` and a strong `ADMIN_PASS`. Never commit `.env`.
2. From the repository root run:

   ```sh
   docker compose up --build
   ```

3. Open:
   - Public site: <http://localhost:5173>
   - Admin operations: <http://localhost:5174>
   - API health: <http://localhost:3000/api/health>

Compose starts MySQL, applies schema migrations (without inserting sample booking/customer data), and exposes the single apartment (up to six guests, priced per night by guest count: 1→€40, 2→€50, 3→€60, 4→€70, 5→€80, 6→€90). Booking requests require admin approval; no payment is collected online. Shop orders are itemized, priced by the API, and marked for cash collection in the admin dashboard.

The local admin login is controlled by `ADMIN_USER` and `ADMIN_PASS` in `.env`. Change the example credentials before exposing any service.

## Local development

Requirements: Node.js 20.19+ (22 recommended), npm, and MySQL 8 (or start only the MySQL service with `docker compose up -d mysql`).

```sh
npm install
npm run db:migrate
npm run dev
```

`npm run dev` starts Databaz on port 3000, the public Vite site on port 5173, and the admin Vite site on port 5174. Configure `DATABASE_URL` in `.env` to a reachable MySQL database.

## Integrations

- **Guest login:** Generate a unique `JWT_SECRET` with `openssl rand -hex 32`. Guest sessions are HTTP-only, same-site cookies that expire after 24 hours. Email/password registration requires at least 12 characters. Google login is enabled by setting the same Google OAuth Web client ID in server-only `GOOGLE_CLIENT_ID` and public build-time `VITE_GOOGLE_CLIENT_ID`; keep any Google client secret out of the frontend.
- **Bookings and shop:** Reservations are requests for admin approval; a phone number is required, and the owner approves or declines each request in the admin dashboard. Public booking and shop flows do not offer card or bank-transfer payment. Shop orders are paid in cash at the house; the dashboard shows the item list and amount due.
- **Legacy payment code:** Existing payment handlers and configuration are retained for possible future use, but the current guest-facing booking and shop flows do not call them.
- **Email:** SMTP is optional. Configure `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASS`, and `EMAIL_FROM` for best-effort transactional mail. Email outages do not roll back bookings or payment status updates.
- **CORS / URLs:** `CORS_ORIGIN`, `FRONTEND_URL`, and `ADMIN_URL` must match deployed frontend origins. For frontend builds set non-secret `VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID`, and (when available) `VITE_TOURISM_URL`; for the admin build set `VITE_PUBLIC_SITE_URL`. The Docker defaults are local development only.

Never put provider credentials or database secrets in Vite variables; `VITE_*` values are public build-time configuration.

## Verification commands

```sh
npm test
npm run build
docker compose config
```

The backend tests include route validation and API auth checks. Google sign-in requires OAuth client configuration. Legacy checkout/webhook or SMTP round trips require real test credentials and are not simulated by the project tests.

## API outline

The API is under `/api`. Guest booking and shop order creation require a guest session from email/password or Google sign-in. Admin dashboard/order/booking actions require an admin bearer session from `POST /api/auth/admin/login`.
