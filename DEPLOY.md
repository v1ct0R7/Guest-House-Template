# Si ta hedhësh Guest House live në Vercel

Një projekt i vetëm Vercel me tre shërbime ([Vercel Services](https://vercel.com/docs/services), në Beta) dhe një domen të vetëm:

```
https://guest-house.vercel.app/          → shërbimi "frontend" (Vite, faqja publike)
https://guest-house.vercel.app/admin     → shërbimi "admin"    (Vite, paneli i adminit)
https://guest-house.vercel.app/api/...   → shërbimi "databaz"  (Express si funksion)
                                                   │
                                                   ▼
                                     MySQL (Railway / Aiven / TiDB Cloud)
```

Të gjithë routing-un e cakton `vercel.json` në rrënjë të projektit. Meqë gjithçka është në të njëjtin domen:
- cookie-t e login-it punojnë edhe në Safari/iPhone;
- nuk ka probleme me CORS;
- domenet `*.vercel.app` të projektit lejohen automatikisht (`databaz/src/config/origins.js`).

Vercel nuk ofron MySQL, prandaj databaza mbahet jashtë Vercel.

## Hapi 1 – Databaza MySQL

**Railway**, rreth 5 $/muaj pas provës:
1. Te railway.com zgjidh **New Project → Deploy MySQL**.
2. Shko te shërbimi MySQL → **Variables** dhe kopjo `MYSQL_PUBLIC_URL`. Do duket si `mysql://root:...@xxx.proxy.rlwy.net:12345/railway`.
3. Lëre `DB_SSL=false`.

Alternativa falas: **Aiven for MySQL** ose **TiDB Cloud Serverless**. Për to vendos `DB_SSL=true`.

## Hapi 2 – Kodi në GitHub

```sh
git commit -m "chore: deploy to Vercel with services"
git push origin main
```

## Hapi 3 – Projekti në Vercel

1. Te <https://vercel.com/new> importo repo-n `Guest-House-Template`.
2. Lëre **Root Directory** bosh (rrënja e repo-s). Vercel e lexon `vercel.json` dhe i gjen vetë 3 shërbimet.
3. Hap **Environment Variables** dhe ngjit gjithë përmbajtjen e `.env.vercel`. Ky skedar është vetëm lokal dhe nuk shkon në git. Para kësaj:
   - vendos `DATABASE_URL` nga Hapi 1;
   - nëse emri i projektit nuk është `guest-house`, ndrysho `FRONTEND_URL` dhe `ADMIN_URL`.
4. Shtyp **Deploy**.
   - Gjatë build-it, shërbimi `databaz` ekzekuton `npm run db:migrate`, që krijon tabelat dhe katalogun.
   - Nëse build-i dështon te ky hap, `DATABASE_URL` nuk është i saktë ose databaza nuk pranon lidhje nga jashtë.

## Hapi 4 – Kontrollo

- `https://guest-house.vercel.app/api/health` duhet të japë `{"status":"ok", ... "mysql":"connected"}`.
- `https://guest-house.vercel.app/`: regjistrim, login dhe një kërkesë rezervimi.
- `https://guest-house.vercel.app/admin`: login me `ADMIN_USER` / `ADMIN_PASS` nga `.env.vercel`.

## Hapi 5 – (opsional) Domeni yt

1. Vercel → Settings → **Domains** → shto `example.com` dhe vendos DNS-in që të tregon Vercel.
2. Te Environment Variables:
   - `CORS_ORIGIN=https://example.com,https://www.example.com`
   - `FRONTEND_URL=https://example.com`
   - `ADMIN_URL=https://example.com/admin`
3. Bëj **Redeploy**.

## Google Login (opsional)

Te Google Cloud Console → OAuth Client → **Authorized JavaScript origins** shto domenin e Vercel (dhe domenin tënd).
Vendos të njëjtin Client ID te `GOOGLE_CLIENT_ID` dhe te `VITE_GOOGLE_CLIENT_ID`.

## Testim lokal i konfigurimit të Vercel

```sh
npm i -g vercel
vercel link
vercel env pull .env.vercel.local
vercel dev
```

## Probleme të zakonshme

| Simptoma | Zgjidhja |
|---|---|
| Build-i i `databaz` dështon me "Migration failed" | `DATABASE_URL` / `DB_SSL` janë gabim, ose databaza nuk pranon lidhje publike |
| `/api/...` kthen "Set JWT_SECRET" | Mungon `JWT_SECRET` (të paktën 32 karaktere) |
| "This request origin is not allowed." | Shto domenin tënd te `CORS_ORIGIN` |
| Ndryshimi i `VITE_*` nuk duket | Redeploy (`VITE_*` futen në kod gjatë build-it) |
| `/admin` del bosh | Kontrollo që build-i i admin u bë me `--base=/admin/` (shih `vercel.json`) |

## Shënime

- **Preview deployments** përdorin të njëjtat variabla, pra edhe të njëjtën databazë. Nëse do një databazë testimi, vendos `DATABASE_URL` tjetër për "Preview".
- **Vercel Hobby** është vetëm për përdorim jo-komercial. Për biznes kërkohet Pro.
- **Lokalisht** gjithçka punon si më parë: `npm run dev` ose `docker compose up --build` (shih `README.md`).
