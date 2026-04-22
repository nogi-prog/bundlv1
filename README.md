# Bundl — Group Buying MVP

Hebrew-first group-buying platform. A live Next.js + Postgres MVP built from the
`Bundl PRD v1.1`. Buyers join time-limited, target-gated groups and are charged
only when the target fills; sellers handle the partial-payment edge case.

## What's in the box

- **Next.js 14 (App Router)** with React Server Components and Server Actions
- **PostgreSQL** via Prisma, ready with `docker compose up -d`
- **Full state machine** for group lifecycle, enforced inside transactions with
  `SELECT ... FOR UPDATE` row locks (see `src/services/groups.ts`)
- **Deterministic mock payments** — each user has a `paymentBehavior` of `ok`,
  `fail`, or `flaky`, so you can demo every branch without luck
- **Hebrew + RTL** UI with the Heebo font and a soft, bordered Tailwind theme
- **Passwordless dev auth** — pick a user from `/login`; cookie-based session
- **Cron sweeper** at `/api/cron/tick` + a dev-only fast-forward simulator

## Quick start

```bash
npm install
npm run db:up           # start Postgres in Docker (port 5433)
npm run db:migrate:dev  # apply migrations & generate client
npm run db:seed         # populate demo data (users / groups / payments)
npm run dev             # http://localhost:3000
```

The dev server picks up `.env` automatically. A starter `.env` with
`DATABASE_URL=postgresql://bundl:bundl@localhost:5433/bundl` is checked in.

## Demo accounts (pick one at `/login`)

| Email | Role | Payment behavior |
|---|---|---|
| `noam@bundl.dev` | Buyer (default) | OK |
| `rotem@bundl.dev` | Buyer | OK |
| `yael@bundl.dev` | Buyer | Flaky (50/50) |
| `david@bundl.dev` | Buyer | Always fails |
| `alex@electro.dev` | Seller — אלקטרו בית | — |
| `shira@techdeal.dev` | Seller — טק דיל | — |
| `admin@bundl.dev` | Admin | — |

## Screens

- `/` — Homepage with Last Chance / Ending Today / Recommended sections
- `/groups/[id]` — Group detail with quantity selector and join flow
- `/my-groups` — Buyer's dashboard: pickup codes (with QR), active groups, history
- `/seller` — Seller dashboard with the "accept partial" / "reopen" decision panel
- `/login` — Passwordless user picker

## How the state machine works

Group status flows through:

```
ACTIVE → PROCESSING_PAYMENT → SUCCESS
                           ↘  PENDING_SELLER_DECISION → SUCCESS (accept partial)
                                                      → ACTIVE  (reopen)
                                                      → FAILED  (deadline)
ACTIVE                                                → FAILED  (expired)
```

All transitions happen inside a `prisma.$transaction` that takes a row lock on
the Group via raw `SELECT ... FOR UPDATE`. Key guarantees:

- **No overfilling** — `targetUnits − currentUnits` is checked inside the lock
- **Atomic target-hit** — the final join that fills the group also flips status
  to `PROCESSING_PAYMENT` inside the same transaction
- **Idempotent payments** — `Payment.userId_groupId` is unique, plus an explicit
  `idempotencyKey` column (format: `userId:groupId`) to survive retries
- **Per-user atomicity** — if a user joined multiple times, all their units
  either capture or fail together (PRD §2.4 clarification)

Payment outcomes are applied in a **second** transaction after the external call
returns, so DB locks are never held across the network boundary.

## Testing the edge cases

Use the dev simulator to fast-forward deadlines without waiting:

```bash
# Expire an ACTIVE group immediately:
curl -X POST http://localhost:3000/api/dev/simulate \
  -H 'content-type: application/json' \
  -d '{"action":"expire","groupId":"<id>"}'

# Force the seller decision deadline to elapse:
curl -X POST http://localhost:3000/api/dev/simulate \
  -H 'content-type: application/json' \
  -d '{"action":"deadline","groupId":"<id>"}'

# Run the sweeper explicitly:
curl http://localhost:3000/api/cron/tick
# or:
npm run tick
```

### Scripted demos

- **Happy path:** log in as `noam`, join group `g1` (מכונת קפה), keep joining
  as other `ok` buyers until the target hits — the final join triggers payment
  capture and generates a pickup code for each buyer.
- **Partial-failure:** log in as `alex@electro.dev`, go to `/seller` — the
  seeded `g9` (טאבלט Samsung) is already in `PENDING_SELLER_DECISION` with 8
  captured / 2 failed. Click **קבל חלקי** or **פתח מחדש** to see the branches.
- **Expiration:** `g3` (Dyson) is last-chance by spots; pick any ACTIVE group
  and call the `expire` simulator to see it go to `FAILED`.
- **Flaky charge:** log in as `yael`, join a group. When it hits target the
  mock adapter flips a coin based on a deterministic hash of the idempotency
  key, so repeat runs reproduce the same outcome.

## Project layout

```
src/
  app/
    actions/          — server actions (auth, groups)
    api/
      cron/tick/      — GET|POST expiration sweeper
      dev/simulate/   — dev-only deadline fast-forward
      pickup/redeem/  — seller redeems a pickup code
    groups/[id]/      — group detail (+ JoinForm, LeaveButton)
    login/            — passwordless user picker
    my-groups/        — buyer "my groups" (+ PickupCodeCard)
    seller/           — seller dashboard (+ DecisionCard, DecisionButtons)
    page.tsx          — homepage
  components/         — UI primitives (Icons, Button, Countdown, …)
  lib/
    auth.ts           — cookie session, requireUser/requireSeller
    db.ts             — Prisma singleton
    formatters.ts     — ILS + countdown + urgency rule
    snapshot.ts       — ProductSnapshot type guard
  services/
    groups.ts         — the heart of the state machine
    payments.ts       — PaymentAdapter + MockPaymentAdapter
    expiration.ts     — tick() sweeper
    pickup.ts         — seller redemption
    pickupCode.ts     — BNDL-XXXX-XXXX generator
prisma/
  schema.prisma       — full data model
  seed.ts             — demo data covering every state
docker-compose.yml    — local Postgres
```

## Swapping to a real payment provider

`src/services/payments.ts` exports a `PaymentAdapter` interface with
`authorize / charge / void`. Swap `MockPaymentAdapter` for a Tranzila (or any
other) implementation and no other code has to change. In `processPayments()`
the charge loop already runs **outside** the DB transaction so you can call a
slow external API safely.

## What's out of scope for V1

- Seller onboarding, product approval, admin console — per product decision
- Real SMS/email — notifications live in-app only
- Creating groups from the UI — groups are created via seed / API for MVP
- Search / filtering on the homepage — search bar is a placeholder

## Useful scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run db:up` / `db:down` | Start / stop Postgres in Docker |
| `npm run db:reset` | Wipe volumes, re-migrate, re-seed |
| `npm run db:migrate:dev` | Apply pending migrations in dev |
| `npm run db:studio` | Prisma Studio GUI |
| `npm run db:seed` | Re-run seed (clears & reinserts) |
| `npm run tick` | Call the cron sweeper locally |

## License

Internal PoC, not for distribution.
