# Customer Pro payments

Open `/subscription`, or use **Choose Pro / Manage** on the shop dashboard,
**Choose Pro / Manage Subscription** in analytics, or **Subscription & Payments** in settings.
The landing page Pro button preserves the upgrade choice through login and shop onboarding.

Customers without active paid access first see Free and Pro benefit cards in
Menuzo's theme. The monthly/yearly toggle reads published billing prices and
calculates any annual savings from matching currencies and durations. Choosing
Pro carries the selected period and quoted price into bank payment instructions;
unavailable checkout cannot be started. Continuing with Free returns to the
dashboard. Active subscriptions keep the renewal screen, and pending requests
keep their verification status screen.

The customer flow supports monthly/yearly selection, bank instructions, transfer
details, a WhatsApp receipt draft, and a persisted verification request. Requests
remain pending until a trusted review process updates them. Customers can view
their history and rejection reasons and submit a corrected request after rejection.

## Database setup

The production-only bank details and regular LKR 3,500 monthly / LKR 33,600 yearly prices
provided by the owner are configured in production. The private deployment SQL is kept locally in `supabase/production/configure_billing.sql` and excluded from Git.
Run it only against the production project after the billing schema migration.
It is deliberately outside the automatic migrations so local databases keep
their placeholders. The landing page reads published prices from the same
`billing_periods` table as checkout.

For a fresh local Supabase project, run `supabase start` from the project root.
The migration sequence creates the base tables before the profile trigger and
other alterations; no separate manual table creation is needed. Use the local
project URL and publishable/anon key shown by `supabase status` in a local Vite
environment file if you want the frontend to use this local database.

Apply `supabase/migrations/20260929000001_customer_billing.sql` to the existing
Supabase project using its migration workflow or SQL editor before using payments.
The migration requires the existing `profiles`, `shops`, and Supabase auth tables.
The customer billing migration has been applied to production project `jzlfjrwhfcjcqeyculbd`. Older production payment requests and review functions remain intact; new customer requests use `billing_payment_requests`.

The seeded monthly/yearly prices are `NULL`; bank details and WhatsApp are empty,
and bank checkout is disabled. These are intentional placeholders. Customers may
preview payment instructions but cannot submit a payment against placeholder data.
Missing/unreachable tables show a retry message and cannot activate Pro.

Supply the following through a trusted database operator when ready:

| Table | Values to configure |
| --- | --- |
| `billing_periods` | Rows `monthly` and `yearly`: actual total `amount` and three-letter `currency` (e.g. LKR or USD). Amount is the full period total, not a monthly equivalent. |
| `bank_transfer_settings` | The singleton row (`id = true`): `bank_name`, `account_name`, `account_number`, `branch`, and `whatsapp_number`. |
| `bank_transfer_settings` | Set `enabled = true` only after the account details and both prices are confirmed. |

WhatsApp uses the international number with country code, 8–15 digits, without
`+`, spaces, or punctuation. The seeded USD currency is a placeholder and should
be set alongside the actual prices. No real account number or price is invented.

## Customer data and access

- `submit_payment_request` authenticates the caller, verifies shop ownership,
  validates the configured bank details, and obtains price/duration/currency
  from `billing_periods`. It rejects a changed checkout quote and future transfer
  dates in the app's Asia/Colombo timezone.
- Requests contain payer name, transfer reference/date, optional preferred URL,
  optional note, and a snapshot of the selected plan. The initial status is
  always `pending`. Only one pending request per shop is allowed.
- Customers can read their requests and assigned URL. They cannot directly
  insert, update, approve, or delete these records, or change their profile's
  role, plan, status, or subscription expiry.
- WhatsApp opens a draft in a new tab. Customers attach and send the receipt
  themselves, then confirm and submit in Menuzo. Opening WhatsApp alone does
  not submit a request or prove payment. Receipts are not uploaded publicly.
- Subscription eligibility comes from `profiles`. Paid access requires an
  active Pro/Enterprise plan and an expiry in the future. Login no longer
  grants a hardcoded Pro plan. Status refreshes on window focus and every
  30 seconds while visible.

## Company admin review

Sign in at `/admin-login`, then open **Billing → Payment Requests** in the
company portal. Email/password sign-in uses Supabase authentication; Google
sign-in remains available. Portal access and each billing RPC require an active
entry in the existing `admins` registry. A legacy registry entry with a different
ID can match the authenticated user's confirmed email. Unconfirmed email and
inactive registry entries cannot obtain billing access.

- **Payment Requests**: search by shop, owner, transfer reference, or request ID;
  filter pending, approved, or rejected requests; review payer, amount, date,
  purchased period, and customer note. Check the WhatsApp receipt against the
  actual bank credit and explicitly confirm verification before approving.
- **Payments**: opens approved payment history, with reviewer, review time, and
  the expiry granted at approval. The status filter also shows rejected requests.
- **Subscriptions**: view current paid access and expiry. Suspend or restore
  access with a recorded reason. Restoration never adds time and is blocked
  after expiry; renewal requires another approved payment.
  Use **View shop** on any row, including Free shops, to view the shop's current
  subscription, menu link, and payment history. Filter by payment status and
  expand a payment for transfer details, review time, rejection reason, and the
  expiry granted by approval. History is scoped to that exact shop, even when
  its owner has other shops, and is paginated in groups of 50.
- **Shop URLs**: assign/change/remove a custom URL. Assignment requires active
  paid access. Existing permanent menu links remain available.

Approval locks the request and owner profile, uses the request's stored months,
and activates/extends the paid subscription atomically with optional URL
assignment and an audit event. Active renewals extend from the existing expiry;
otherwise they start at approval. An existing Enterprise plan is preserved.
Repeat reviews are rejected. A transfer reference can appear on more than one
approved payment for the same owner, because customers often type the same text
every month. When it does, the list tags the request "Used before" and the review
form lists the earlier approved payments with that reference; check the bank shows
a separate credit before approving. The approval's audit event records
`reused_transfer_reference`. A URL collision rolls back the entire approval;
choose another URL or leave it blank to retain the current URL and assign later.
Rejection requires a customer-visible reason and does not alter paid access.

Entitlements currently live on `profiles`, so subscription changes affect all
shops belonging to that owner. Custom URLs are assigned separately to each shop.
Customer status refreshes on focus and while visible. All successful admin
mutations write to `billing_admin_events`, which customers cannot read or modify.
The legacy `payment_requests` table and its review functions remain separate.

The migration `20260930000001_company_billing.sql` has been applied and verified
in production project `jzlfjrwhfcjcqeyculbd`. Existing production
installations must apply only this migration, not replay the base migrations.
`scripts/production_company_billing.py check` validates it with a rolled-back
transaction; `apply` publishes it and records migration history; `verify` checks
installed APIs and grants. These commands require the production owner's CLI
login and the existing linked production project. Frontend changes are kept in
the workspace until published separately; no Git push is part of this update.

Shop history uses the additional migration
`20260930000002_shop_billing_history.sql`. Use
`python -B scripts/production_company_billing.py check --migration shop-history`
to validate it, then `apply --migration shop-history` to publish only this
migration. The history API is read-only and requires active company admin access.

## Referral source

Customers do not choose a referral. When a company admin approves a payment
request, they must pick a **Referral** from a dropdown: Menuzo (came to us
directly), HBS (partner referral) or Demo / Test. The choice is saved on the
request as `referral_source`; rejected requests have none. Admins see it in a
Referral column, in the payment details and in each shop's payment history, and
can filter Payment Requests and Payments by referral, including "Not set" for
requests reviewed before this feature.

The choices live in the `referral_sources` table (migration
`20261215000001_payment_referral_sources.sql`), readable only by company admins.
Add a dealer or partner by inserting a row (`id`, `label`, `sort_order`); set
`is_active = false` to hide one from approval while keeping it in the filter.
Run the migration before deploying the frontend: until the list loads, the
review form hides the dropdown and approves without a referral.

## Custom URLs

Permanent `shops.username` menu links and existing QR codes stay valid. Paid
aliases live separately in `shop_custom_urls`; customers can request one during
checkout and see/copy it once assigned and their subscription is active.

`resolve_menu_shop` resolves permanent links and paid aliases for menu visits and
social link previews. It checks active, unexpired entitlement on the server for
aliases. Expired aliases cannot fall back to a similarly named shop. Reserved
application paths and collisions with permanent usernames are rejected. An
expired subscription leaves the standard menu URL available.

## Validation

- `npm run test:billing`: subscription eligibility, checkout validation,
  WhatsApp encoding, service request integrity, stale-session handling, and
  customer page smoke tests.
- `npm run test:company-billing`: guarded admin RPC calls, receipt confirmation,
  review history, and failure states in the admin screen.
- `python scripts/test_company_billing.py`: creates an isolated database in the
  local Supabase Docker container, runs customer and admin security/approval/
  renewal/URL/audit checks, and removes only the database it created. It refuses
  to overwrite an existing test database and never uses production credentials.
- `npm run build`: TypeScript and Vite production compilation.
- `tests/customer-billing-db.sql`: isolated PostgreSQL/Supabase-role fixture
  exercises the migration and database permissions. Use an empty disposable
  local test database, never a production project.
- `tests/local-schema-smoke.sql`: run against the local Supabase database after
  `supabase start` to check the complete migrated schema, signup trigger, shop
  creation, opening hours, visit counters, and billing placeholders. Fixtures
  are inside a transaction and are rolled back.

No test sends WhatsApp messages, uses real customer transfers, or connects to
the configured remote Supabase project.
