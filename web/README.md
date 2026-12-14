# Hair Edit website

The salon website, booking and shop, with a staff admin area. It is built with Next.js and a Postgres database.

## What lives where

| Area | Path |
|---|---|
| Public pages | `app/(site)/` |
| Admin (staff sign-in) | `app/admin/` |
| Booking rules: no overlaps, deposits, 24-hour window, strand test | `lib/booking.ts`, `lib/rules.ts` |
| Shop: server-side prices, member discounts, stock | `lib/shop.ts` |
| Payments (Razorpay, plus a test provider) | `lib/payments.ts`, `app/api/razorpay/webhook/` |
| WhatsApp click-to-chat; a Business Platform sender can be added later | `lib/whatsapp.ts` |
| Database schema | `db/migrations/` |

Prices, offers, salons, hours, artists, products and gallery consent are all edited in **Admin**, so none of them need code changes.

## Secret settings (environment variables)

Set these in the hosting provider's secret settings. **Never put them in the code.**

| Name | What it is |
|---|---|
| `DATABASE_URL` | Postgres connection string (e.g. Supabase → Project settings → Database → connection pooling URI) |
| `APP_SECRET` | A long random string |
| `NEXT_PUBLIC_SITE_URL` | The live address, e.g. `https://hairedit.in` |
| `PAYMENTS_PROVIDER` | `razorpay` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | From Razorpay Dashboard → API Keys. Use **test mode** keys first. |
| `RAZORPAY_WEBHOOK_SECRET` | From Razorpay → Webhooks. Point the webhook at `https://<site>/api/razorpay/webhook` with the `payment.captured` event. |
| `STORAGE_DRIVER` | `supabase` in production (`local` for development) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET` | For uploaded photos. Make the bucket **private**: the site serves the files itself and checks gallery consent on every request. |
| `OTP_SMS_WEBHOOK`, `OTP_EMAIL_WEBHOOK`, `OTP_WEBHOOK_TOKEN` | Endpoints that deliver sign-in codes by SMS and by email (e.g. MSG91, or a Supabase/Resend function). The site POSTs `{ to, code }` to them. |

These are for development and testing only:

| Name | What it does |
|---|---|
| `DEV_SHOW_OTP=1` | Shows the sign-in code on screen |
| `PAYMENTS_PROVIDER=mock` + `ALLOW_TEST_PAYMENTS=1` | Enables the "Pay (test)" button. Both are refused in production unless set explicitly. |

## First run

```bash
npm install
npm run db:migrate
npm run create-owner -- owner@example.com 'a-long-password' 'Owner name'
npm run dev
```

Then sign in at `/admin/login` and fill in Settings, Salons, Services, Artists and Products.

To try the site with clearly labelled DEMO data (refused in production):

```bash
npm run seed:demo
```

To remove the demo data:

```bash
npm run seed:demo -- --remove
```

## Tests

`npm test` checks the "done means" rules against a real Postgres database, `hairedit_test` by default (set `TEST_DATABASE_URL` to use another).

`npm run test:e2e` drives a running site on a 360px phone screen. It needs demo data, `DEV_SHOW_OTP=1` and test payments, and you pass it `BASE_URL`, `OWNER_EMAIL` and `OWNER_PASSWORD`.
