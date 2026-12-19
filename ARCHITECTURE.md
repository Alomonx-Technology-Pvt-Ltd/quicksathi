# TiptoBook — Architecture

Internal reference for developers. For vocabulary see [CONTEXT.md](./CONTEXT.md); for *why* things are the way they are see [docs/adr/](./docs/adr/); for the history of the security/ops overhaul see [docs/developer-walkthrough.md](./docs/developer-walkthrough.md).

The product is a marketplace for local services in India (home repair, AC, salon, weddings, car rental, tuition, pandit…). Customers book a **service**, pay online or in cash, and a verified **provider** does the job. Admins run the catalog, approve providers and handle exceptions. (The repo and some identifiers still say "QuickSathi"; the brand is TiptoBook.)

## 1. System at a glance

```mermaid
flowchart LR
  subgraph Browser
    SPA["React 19 SPA (Vite)"]
  end
  subgraph "Static host (Cloudflare Workers today; Hostinger / Vercel / Pages also generated)"
    STATIC["tiptobook.com: static files + headers (generated from hosting/policy.json)"]
  end
  subgraph "Container / Node host (Railway; Render until retired)"
    API["api.tiptobook.com: Express 5 API (quicksathi_backend, Dockerfile)"]
  end
  DB[("MongoDB Atlas")]
  FB["Firebase Auth (Google, phone OTP)"]
  RZP["Razorpay (Checkout + webhook)"]
  CLD["Cloudinary (images, KYC)"]
  GROQ["Groq (chat LLM)"]
  MAIL["Brevo / SMTP"]
  OSM["Nominatim + Photon (geocoding)"]

  SPA -->|static files| STATIC
  SPA -->|"REST /api, Bearer JWT"| API
  SPA -->|sign-in popup / OTP| FB
  SPA -->|"checkout.js"| RZP
  API --> DB
  API -->|verifyIdToken| FB
  API -->|orders| RZP
  RZP -->|"webhook (HMAC)"| API
  API --> CLD
  API --> GROQ
  API --> MAIL
  API -->|"cached, throttled proxy"| OSM
```

- **Frontend** `quicksathi_frontend/` — React 19, React Router 7, Tailwind 4, Framer Motion, Leaflet. Client-rendered SPA (no SSR). Deployed on Vercel.
- **Backend** `quicksathi_backend/` — Node ≥ 20, Express 5, Mongoose 8, ES modules. Deployed on Render. No build step.
- **Database** MongoDB Atlas. One database per environment (see §9).

## 2. Repository map

```
quicksathi_backend/
  server.js            app wiring: env check → security middleware → body parsers → rate limits → routes → error handler
  config/              db.js (connect), firebase.js (Admin SDK), validateEnv.js (boot-time config check)
  middleware/          auth.js (protect, generateToken), admin.js (adminOnly, providerOnly), rateLimits.js
  models/              Mongoose schemas: User, Provider, Category, Service, Booking, Coupon, Banner, Notification, Contact
  routes/              one router per area (auth, bookings, payments, providers, admin, services, categories, coupons,
                       banners, contact, notifications, ai, geo)
  services/            business rules shared by routes: pricing.js, bookingStatus.js, emailService.js, kyc.js (private KYC files)
  seed/                dev-only data scripts (guarded) + additive migrations
  scripts/             grant-admin.mjs, generate_sitemap.js, migrations/, upload_to_cloudinary.js
  test/                node:test suites + helpers/stack.mjs (boots the real server on an in-memory MongoDB)
quicksathi_frontend/
  src/config/          api.js (axios instance, cache, 401 handling), firebase.js
  src/context/         AuthContext (session), LocationContext (visitor location)
  src/hooks/           useCatalog (shared categories/services loader), useFetch
  src/pages/           customer pages; src/admin/ admin panel; src/components/ shared UI
  src/utils/           razorpayCheckout.js
docs/                  review, fix plan, ADRs, walkthrough
```

## 3. Request lifecycle (backend)

`server.js`, in order:

1. `config/validateEnv.js` — in production the process **exits** if required configuration is missing or unsafe. `config/firebase.js` likewise exits in production if Firebase Admin can't initialise.
2. `helmet`, `trust proxy` (`TRUST_PROXY` hops, default 1), `compression`, CORS (`config/hosting.js`: `CLIENT_URL`, `CORS_ORIGINS`, preview suffixes in `CORS_ORIGIN_PATTERNS`, any localhost port).
3. Rate limits (`middleware/rateLimits.js`), before any body is read: global 600/min/IP; failed credential logins 10/15 min; auth 30/min; contact 5/h; AI chat 20/h; coupon validation 10/min; geocoding 60/min (Nominatim 20/min, at most 3 queued per client); doorstep start code 10/min per provider.
4. Body parsing: `express.raw` for `/api/payments/webhook` (signature needs the exact bytes); `express.json` 10 MB only for `/api/admin/upload` (after `protect` + `adminOnly`) and `/api/providers/register` (after `protect`), so anonymous requests never get a large body parsed; **100 KB** everywhere else.
5. Routers under `/api/*`. Authenticated routes use `protect` (verifies the JWT **and reloads the user from the DB on every request**, so deactivation and role changes take effect immediately), then `adminOnly` / `providerOnly` where needed.
6. 404, then the error handler: middleware 4xx errors keep their status; unexpected errors are a generic 500 in production.

Routes catch their own errors and still return `error.message` on 500s in places; moving to one central handler is open work.

## 4. Authentication and roles

```mermaid
sequenceDiagram
  participant B as Browser
  participant F as Firebase
  participant A as API
  B->>F: Google popup / phone OTP
  F-->>B: Firebase ID token
  B->>A: POST /api/auth/google {idToken}
  A->>F: verifyIdToken (email must be verified)
  A-->>B: backend JWT + user
  B->>A: later calls: Authorization: Bearer <JWT>
```

- Identity comes **only** from a verified Firebase token (`routes/auth.js → verifyFirebaseIdentity`). Request-body email/uid/phone are never trusted. New accounts are created only through Google or phone sign-in; existing email+password accounts can still sign in (`/login`). `User.tokensValidAfter` ends earlier logins when an unverified sign-up is taken back by its Google owner or an admin password is reset.
- The backend issues its own JWT (`JWT_EXPIRES_IN`, default 7d) stored in `localStorage` (`qs_token`) by the SPA.
- Roles: `user` (customer), `provider`, `admin`. Stored on `User.role`.
  - **Admin is never derived from an email address.** Grant it with `node scripts/grant-admin.mjs <email> --yes` or from the admin Users page (target must have a verified email).
  - **Provider** is granted only when an admin approves a provider application (`/api/admin/providers/:id/approve`). Rejecting revokes it.
  - Email and phone can't be edited through the profile endpoint; they are set by sign-in flows.

### Permission matrix (summary)

| Area | Anonymous | Customer | Provider (approved) | Admin |
|---|---|---|---|---|
| Browse catalog, banners, active coupons | ✅ | ✅ | ✅ | ✅ |
| Create booking, pay, cancel own (pending/confirmed) | | ✅ | ✅ | ✅ |
| Change status of **assigned** bookings (legal transitions only) | | | ✅ | |
| Change status of **any** booking | | | | ✅ |
| Mark COD cash collected | | | own jobs | any |
| Edit own provider profile (allow-listed fields) | | | ✅ | |
| Approve/reject providers, manage users, catalog, coupons, banners, broadcasts | | | | ✅ |
| See provider KYC documents | | | | ✅ |

## 5. Booking, pricing and payment

```mermaid
sequenceDiagram
  participant C as Customer (browser)
  participant A as API
  participant R as Razorpay
  C->>A: POST /bookings/quote {serviceId, packageTitle|Index, distanceKm?, couponCode?}
  A-->>C: {originalAmount, discountAmount, amount}   (price comes from the catalog)
  C->>A: POST /bookings {…same, scheduledDate/Time, location, paymentMethod}
  A->>A: assertFutureSlot (IST), quote(), atomic coupon redeem
  A-->>C: booking {status: pending, paymentStatus: pending}
  alt paymentMethod = razorpay
    C->>A: POST /payments/create-order {bookingId}
    A->>R: orders.create(amount = booking.amount × 100)
    A-->>C: {orderId, keyId}
    C->>R: Checkout (checkout.js)
    R-->>C: payment_id + signature
    C->>A: POST /payments/verify
    A->>A: owner? order bound to booking? timing-safe HMAC?
    A-->>C: paid + confirmed
    R->>A: webhook payment.captured (source of truth, idempotent)
  else cash on delivery
    Note over C,A: stays pending/pending until a provider accepts and later records cash collected
  end
```

Rules that must stay true (each has tests):

- **The client never sends an amount.** `services/pricing.js` computes the price from `Service.packages[]` / `startingPrice`. The same `quote()` backs `/bookings/quote`, `/coupons/validate` and `POST /bookings`. **Rentals** are an estimate (`fareConfirmed: false`), cash only, no coupons: a package covers `includedKm` and adds `extraKmRate` per km beyond it (browser-reported distance, capped; stored on the booking as `rentalFare`); a rental without packages is `perKmRate` × distance. The provider/admin confirms the final fare before *cash collected*.
- **Coming Soon / inactive categories are not bookable.** `quote()` refuses (409) any service whose category is `comingSoon` or inactive, so direct links and API calls follow the same rule as the hidden Book buttons.
- **Online prepayment is off unless `ONLINE_PAYMENTS=on`.** `POST /bookings` with `razorpay` and `/payments/create-order` answer 400 while it is off; `GET /payments/options` tells the frontend. Verify and webhook stay live.
- **Coupons** are validated by one function (`couponProblem`) and redeemed atomically (`findOneAndUpdate` guarded on per-user use and `usageLimit`); a failed booking releases the redemption, and so does cancelling a booking before any money was collected. An invalid coupon fails the booking rather than being silently ignored.
- **A booking is never created `paid`.** Online bookings become paid only through `/payments/verify` or the webhook (`recordPayment`: one atomic, idempotent update; the webhook amount must equal `booking.amount × 100`; the webhook can also find a booking through the Razorpay order notes). Payment confirms a pending online booking; providers/admins can't confirm it before. A payment that arrives after cancellation becomes `refund_pending`.
- **Status changes go through `services/bookingStatus.js`** (one transition map + `statusHistory` audit). Customers may only cancel while `pending`/`confirmed`; providers accept/cancel with `PATCH /providers/bookings/:id/status`, **start** with the customer's doorstep code (`POST …/start`) and **finish** with `POST …/complete`; admins can also cancel in-progress jobs. `completed` does **not** imply `paid`; cash is recorded by an explicit *cash collected* action. Cancelling a paid booking sets `paymentStatus = refund_pending` (refunds are manual today; admin Bookings has a *refund pending* queue).
- **Doorstep start code**: 4 random digits (`crypto.randomInt`), `select: false`, returned only to the booking's customer while it is `confirmed`; 5 wrong tries replace it, at most 3 times per booking (then an admin starts the job); per-provider rate limit. `changeStatus` sets the job timer and clears the code whichever route starts the job.
- **Time** is Asia/Kolkata: past-slot validation, coupon "valid until" dates (a date-only value means end of that day IST) and dashboard buckets all use IST.

## 6. Data model

| Model | Purpose / notable fields |
|---|---|
| `User` | `role`, `authProvider`, `emailVerified`, `firebaseUid`, `phone` (E.164), `isActive`, `deletedAt` (soft delete → anonymised). Unique partial indexes on `phone` and `firebaseUid`. |
| `Provider` | One per provider user. `approvalStatus` (`pending/approved/rejected`), `isActive`, `rating`, `documents.*` (**`select: false`**, private Cloudinary references; admins open them through 5-minute signed links from `GET /api/admin/providers/:id/documents`). Rejecting, demoting or deleting a provider turns its services off. |
| `Category` | `vertical`, `subCategories[]`, `active`, `comingSoon`. |
| `Service` | `slug` (unique), `category`, `packages[]`, `startingPrice`, `serviceMode` (`RENTAL` uses `perKmRate`), `cities[]` (empty = everywhere), `available`, `approvalStatus`. Only `approved && available` services are public. |
| `Booking` | `bookingId` (`QS-…`), `user`, `service`, `provider`, amounts (`originalAmount`, `discountAmount`, `amount`, in rupees), `paymentMethod/Status`, `razorpayOrderId/PaymentId` (unique sparse), `status`, `statusHistory[]`. |
| `Coupon` | `discountType`, `discountValue`, limits, `validFrom/Until`, `usedBy[]`. Validators cap percentage ≤ 100 etc. |
| `Banner` | Homepage/category banners; `link`/`image` must be a site path or `https://`. |
| `Notification`, `Contact` | In-app notifications; contact-form messages. |

Money is stored as rupee numbers (not integer paise) — see "Known limitations".

## 7. Frontend

- `useCatalog({ city })` is the single loader for categories + services: de-duplicated in-flight requests, 5-minute response cache (`config/api.js`), explicit `error` + `retry`. **There is no mock/offline catalog**; pages show loading, empty and error states.
- Prices shown at checkout come from `POST /bookings/quote`, not from the URL (the `?price=` parameter is a display fallback only).
- Checkout defaults to **pay after service**. Razorpay Checkout (`utils/razorpayCheckout.js`) appears only when `GET /payments/options` says `online: true`; a booking created for online payment can be paid later from **My Bookings → Pay now** (or moved to pay after service while online is off). The payment page remembers the booking it created (per tab), so a refresh never creates a second one.
- "Book" buttons on listing pages use `utils/booking.js#bookingPathFor`: a service with several packages opens its detail page to choose one.
- Location: GPS permission is requested only when the visitor asks ("Use my location") or has already granted it. Typed/picked locations persist; GPS-derived ones for 24 h. Address search/reverse geocoding goes through `/api/geo/*`.
- `ErrorBoundary` wraps the app (and reloads once on a stale-chunk error after a deploy). A 401 on an authenticated call clears the session; login-call 401s are shown as normal errors.

## 8. Cross-cutting concerns

- **Security headers**: helmet on the API. For the static frontend, one policy (`quicksathi_frontend/hosting/policy.json`: HSTS, Referrer-Policy, Permissions-Policy, X-Frame-Options and a minimal CSP with `frame-ancestors`, `base-uri`, `object-src`, `form-action`) is generated into `wrangler.json` (Cloudflare Workers SPA fallback; one in `quicksathi_frontend/`, one at the repo root), `public/_headers` (Cloudflare Workers/Pages, Netlify), `public/.htaccess` (Apache/Hostinger) and `vercel.json` by `npm run host-config`; CI fails if they drift. A full script-src CSP is not enabled yet.
- **Email** (`services/emailService.js`): Brevo API, else SMTP. Every user-supplied value is HTML-escaped (`escapeHtml`). In production a missing provider is an error, not a silent mock.
- **Uploads**: admin images and provider KYC arrive as base64 data URIs and are pushed to Cloudinary. KYC accepts PNG/JPG/WebP only, ≤ ~5 MB.
- **AI chat** (`routes/ai.js`): the system prompt is fixed on the server; the client sends only the conversation (user/assistant roles, ≤ 10 messages, ≤ 1000 chars each); falls back to a rule-based answer engine.
- **Geocoding proxy** (`routes/geo.js`): cached 10 min, Nominatim serialised at ≥ 1.1 s spacing, coordinates rounded to ~11 m, proper User-Agent (`GEO_USER_AGENT`).

## 9. Environments and configuration

| Env | Database | Notes |
|---|---|---|
| Local dev | **A separate dev database** (`quicksathi_dev`) | `npm run seed:dev` builds the catalog. Never point a local `.env` at production. |
| Tests | In-memory MongoDB | `test/helpers/stack.mjs` ignores `.env` entirely (`DOTENV_CONFIG_PATH=/dev/null`). |
| Production | Atlas production database | Config lives only in the host's environment settings; the server refuses to start if it's incomplete. |

Backend variables (`quicksathi_backend/.env.example` is the template):

| Variable | Required in prod | Purpose |
|---|---|---|
| `MONGODB_URI`, `JWT_SECRET` (≥ 32 random chars), `CLIENT_URL` | ✅ | core |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | ✅ (exit otherwise) | verify Firebase ID tokens |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | ✅ | payments |
| `ONLINE_PAYMENTS` | no (default off) | `on` offers online prepayment; otherwise pay after service only |
| `BREVO_API_KEY` or `SMTP_USER`+`SMTP_PASS` (+ `BREVO_SENDER_*`/`SMTP_SENDER`) | warns | email |
| `CLOUDINARY_*` | warns | uploads |
| `GROQ_API_KEY` (+ optional `GROQ_API_URL` proxy) | optional | AI chat (else rule-based fallback) |
| `ADMIN_EMAILS` | optional | only used as *recipients* of contact-form emails; **grants no privileges** |
| `GEO_USER_AGENT`, `GEO_NOMINATIM_URL`, `GEO_PHOTON_URL` | optional | geocoding proxy |
| `CORS_ORIGINS`, `CORS_ORIGIN_PATTERNS` | optional | extra allowed origins (e.g. staging) and preview-host suffixes under hosts nobody else can claim (`.tiptobook.pages.dev`, `.<account>.workers.dev`); see `config/hosting.js` |
| `TRUST_PROXY` | optional | reverse proxies in front of the app (default 1; `true`/`false`, a number, or Express names/IPs); check the `trust-proxy check` log line after deploying to a new host |
| `SELF_PING_URL` | optional | this API's public URL, pinged every 14 min on hosts whose free tier sleeps (Render) |
| `SEED_DB_ALLOWLIST`, `SITE_URL`, `ADMIN_NEW_PASSWORD` | scripts only | dev seed's extra allowed databases; sitemap base URL; `admin-account.mjs` password |
| `PORT` | set by the host | defaults to 5050 locally (5000 clashes with macOS AirPlay) |

**Hosting is vendor-independent** (decision f in `docs/fix-plan-mvp.md`): the frontend is static files for any host (Cloudflare Workers today, set up with `wrangler.json`; Hostinger, Vercel and Cloudflare Pages also covered; all generated from `hosting/policy.json`), and the API is a Docker image (`quicksathi_backend/Dockerfile`, built by Railway automatically; CI builds and boots it) or plain `npm ci && npm start` (`render.yaml`). Target domains: `tiptobook.com` + `api.tiptobook.com`, with a staging pair.

Frontend (`quicksathi_frontend/.env.example`): `VITE_API_URL` (defaults to `http://localhost:5050/api`) and the public `VITE_FIREBASE_*` web config. The app runs without a `.env`; Google/phone login are disabled until Firebase is configured.

## 10. Local development, testing and release

```bash
# Backend (uses a dev database in .env)
cd quicksathi_backend && npm ci && npm run seed:dev && npm run dev      # http://localhost:5050
# Frontend
cd quicksathi_frontend && npm ci && npm run dev                          # http://localhost:5173
# Tests (hermetic; first run downloads a mongod binary)
cd quicksathi_backend && npm test
```

CI (`.github/workflows/ci.yml`): backend `npm test` (includes the route access matrix, `test/p3-access-matrix.test.mjs`) + `npm audit --omit=dev --audit-level=high`; the backend Docker image is built and must answer `/api/health`; frontend `npm run build` + `npm run host-config:check` (lint is reported, not yet blocking).

**Release checklist for changes that touch money, auth or data shape**: add/adjust a test through the HTTP API; run `npm test`; for schema/index changes write a migration under `scripts/migrations/` with a dry-run mode (see `001-user-unique-indexes.mjs`); never edit production data by hand without a backup.

## 11. Known limitations (honest list)

- Razorpay was verified by unit tests only; run a real test-mode payment and webhook before launch.
- Refunds are manual (`refund_pending` flag + admin queue).
- KYC files uploaded before 2026-10-11 stay on public URLs until `scripts/migrations/003-private-kyc.mjs --apply` runs.
- JWT is kept in `localStorage` (XSS-exposed); a stricter CSP and/or httpOnly cookies would reduce this.
- Money is stored as rupee decimals, not integer paise.
- Rental distance is reported by the browser, so rental prices are estimates until the provider confirms the fare.
- Client-rendered SPA: link previews and non-JS crawlers see the homepage head for every URL. Prerendering is future work.
- Several very large components (`Services.jsx`, `Hero.jsx`, `Layout.jsx`, `ProviderOnboarding.jsx`) and eight near-identical category modals need refactoring; ~120 pre-existing lint errors remain.
- Error handling is per-route; a central error handler is open work.
