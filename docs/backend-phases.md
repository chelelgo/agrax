# Backend Build Phases Tracker

## Phase 1: Foundation (Week 1-2) ✅ COMPLETED
**Goal**: Set up backend infrastructure with TypeORM + Neon PostgreSQL

### Completed Tasks
- [x] Create server/ folder structure
- [x] Configure TypeScript (strict mode, decorators)
- [x] Set up TypeORM with Neon PostgreSQL
- [x] Create database entities (Organization, Profile, OrganizationMember, UserRole)
- [x] Create enums (AppRole, OrgRole)
- [x] Create initial migration matching Supabase schema
- [x] Set up Express server with security middleware
- [x] Implement JWT authentication
- [x] Create RBAC middleware (platform + org roles)
- [x] Implement core API routes (auth, organizations, profiles, members)
- [x] Add error handling and validation
- [x] Write architecture documentation

### Key Decisions
- Using Express.js over TanStack Start for backend separation
- TypeORM for type-safe database access
- Neon PostgreSQL for serverless Postgres
- JWT for stateless auth (compatible with frontend)
- Role-based access control at platform and org level

---

## Phase 2: Data Migration (Week 2-3) ⛔ BLOCKED / OBSOLETE
**Original goal**: Migrate existing data from Supabase to Neon

### Why this cannot be completed as written
- `scripts/migrate-from-supabase.ts` imports `@supabase/supabase-js` and
  `@neondatabase/serverless`. **Both were removed from the project in Phase 3**,
  so the script cannot run without reinstalling them.
- It needs `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` for the source project.
  Nobody has supplied those, and there is no way to verify a Supabase project
  still exists.
- The premise changed: the target is no longer Neon. The stack now runs on a
  self-hosted PostgreSQL instance (`agrax-postgres`, port 5433 in development),
  configured via `DATABASE_URL`.

### What replaced it
Schema is now created and versioned by TypeORM migrations rather than copied
from Supabase — see the migration list under Phase 5. A clean database is
brought up with `npm run migration:run`.

### To actually run it (if a Supabase project still holds data)
1. `npm i @supabase/supabase-js @neondatabase/serverless`
2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` and a target `DATABASE_URL`
3. `npm run migrate:supabase`
4. Verify row counts against the source before pointing the app at it

**Decision needed from the project owner**: confirm whether any Supabase data
still needs importing. If not, this phase and the script should be deleted.

---

## Phase 3: Frontend Integration (Week 3-4) ✅ COMPLETED
**Goal**: Connect frontend to new backend API

### Completed Tasks
- [x] Create API client (`client/src/lib/api.ts`)
- [x] Replace Supabase client calls with backend API
- [x] Update authentication flow (JWT-based)
- [x] Update organization switching
- [x] Update profile management
- [x] Update member management
- [x] Test all authenticated routes
- [x] Handle error responses
- [x] Add loading states

### Frontend Changes Done
- Removed `@supabase/supabase-js` dependency
- Created `client/src/lib/api.ts` for API calls
- Updated auth context/hooks (`client/src/lib/auth-hooks.ts`)
- Updated all components using Supabase client
- Environment variables for API URL (`VITE_API_URL`)

### Core Features Connected
- Auth: register, login, logout, refresh, me, profile, password reset, email verification
- Organizations: list, get, create, update, delete, switch
- Profiles: me, update, list in organization
- Members: list, invite, update role, remove, leave

---

## Phase 4: Advanced Features (Week 4-6) ✅ COMPLETED
**Goal**: Add production-ready features

### Completed Tasks
- [x] Password hashing with bcrypt
- [x] Email verification flow
- [x] Password reset flow
- [x] Refresh token rotation
- [x] File upload (cloudinary)
- [x] Real-time updates (WebSocket/SSE)
- [x] Background job processing (BullMQ)
- [x] API rate limiting per user
- [x] Request logging/monitoring
- [x] CI/CD pipeline
- [x] OpenAPI/Swagger documentation
- [x] Automated tests (unit + integration) — *see correction below*

### Corrections found in Phase 5
Several items ticked here were not actually working:

- **"Automated tests"** were two assertions against a throwaway Express app, not
  the real routes; coverage of `src/routes` was 0%. Real integration tests were
  added in Phase 5 (57 across 5 suites).
- **Background job processing** scheduled `cleanup-expired-tokens` and
  `cleanup-unverified-users` but never wired them into the worker's `switch`,
  so both logged `Unknown job type` on every boot. They also ran once at
  startup rather than on a schedule — BullMQ 6 ignores the `repeat` option on
  `add()`, so they now use `upsertJobScheduler` (03:00 and 03:30 daily).
- `cleanupExpiredTokensJob` cleared `refreshToken` — the user's session —
  based on a *password-reset* expiry. It now clears only the reset fields.
- The BullMQ Redis connection used `maxRetriesPerRequest: 3`, which BullMQ
  rejects for blocking consumers; **the server could not start at all**.

---

## Phase 5: Domain Features (Week 6+) ✅ COMPLETE
**Goal**: Implement agricultural domain features, end to end

### Entities — 44 classes across 11 modules
| Module | Classes |
|--------|---------|
| Farms | `Farm`, `Field` |
| Crops | `CropVariety`, `CropCycle`, `CropActivity` |
| Livestock | `LivestockBreed`, `LivestockGroup`, `Animal`, `AnimalHealthLog`, `AnimalProduction` |
| Harvests | `Harvest`, `HarvestSale` |
| Inventory | `InventoryItem`, `InventoryStock`, `InventoryTransaction`, `Supplier`, `PurchaseOrder`, `PurchaseOrderItem` |
| Finance | `FinancialTransaction`, `Account`, `Budget`, `BudgetLine`, `Asset`, `Loan` |
| Tasks & labour | `Task`, `TaskTimeLog`, `Worker`, `Attendance`, `Payroll` |
| Apiary | `Apiary`, `Hive`, `HiveInspection`, `ForageLog`, `HoneyExtraction` |
| Orchards | `OrchardBlock`, `NurseryStock`, `FruitHarvest` |
| Poultry | `Flock`, `EggCollection` |
| Marketplace | `MarketplaceListing` |

Apiary, orchards, poultry and marketplace listings were added beyond the
original plan: the frontend had pages for them with no backing tables, so they
could not be moved off mock data without the schema.

### API — 207 endpoints
| Mount | Endpoints |
|-------|-----------|
| `/api/farms` | 10 |
| `/api/crops` | 14 |
| `/api/livestock` | 21 |
| `/api/harvests` | 10 |
| `/api/inventory` | 22 |
| `/api/finances` | 28 |
| `/api/tasks` | 23 |
| `/api/reports` | 6 |
| `/api/apiary` | 15 |
| `/api/orchards` | 11 |
| `/api/poultry` | 9 |
| `/api/marketplace` | 5 |
| `/api/exports` | 2 |
| `/api/bulk` | 4 |
| auth / orgs / profiles / members / upload | 27 |

Every domain route runs `authMiddleware` + `userRateLimit()` +
`requireOrgRoleFromParam`, validates with zod, and is scoped to the caller's
organization.

### Reports
`financial-summary`, `crop-yield`, `livestock-summary`, `inventory-valuation`,
`labor-summary`, `dashboard` — all computed by SQL aggregation.

### Export & bulk import
- `GET /api/exports` lists exportable resources and their columns
- `GET /api/exports/<resource>` returns JSON rows;
  `GET /api/exports/<resource>.csv` downloads CSV (UTF-8 BOM for Excel)
- 14 exportable resources; finance/payroll exports are restricted to
  owner/manager/accountant/viewer
- `POST /api/bulk/<resource>` imports a JSON array, `{rows:[…]}`, `{csv:"…"}`,
  or a raw `text/csv` body — for inventory items, animals, financial
  transactions and egg collections
- Imports are all-or-nothing in a transaction and report the failing row number
- CSV handling is RFC 4180 (`src/utils/csv.ts`), covered by 13 unit tests
  including a round-trip

### Schema — 6 migrations, all verified up and down
```
1724800000000-InitialSchema
1724900000000-AddPasswordHashToProfiles
1725000000000-DomainFeatures                    29 tables
1725100000000-AddEmailToProfiles
1725200000000-ApiaryOrchardPoultryMarketplace   11 tables
1725300000000-ScopeUniqueKeysToOrganization
```
`migration:generate` reports no drift against the entities.

### Frontend — mock data fully removed
`client/src/lib/mock-data.ts` is **deleted**. All 12 components that read from
it now use the live API:

- `client/src/lib/api-types.ts` — types matching the entities; `decimal`
  columns arrive as strings, so `toNumber()` guards all arithmetic
- `client/src/lib/api.ts` — all 14 endpoint groups plus `downloadCsv()`
- `client/src/lib/domain-hooks.ts` — organization-scoped TanStack Query hooks
- `client/src/components/async-state.tsx` — shared loading / error / empty states
- `client/src/lib/roles.ts` — org roles mirroring the backend `OrgRole` enum

Two figures that were previously invented are now derived from recorded data
and shown with their inputs: the **agri-credit score**
(`client/src/lib/credit-score.ts`, five weighted factors) and the poultry
**silent production drop** warning (lay rate against feed intake).

### Email delivery ✅
Previously `sendEmailJob` only logged, and — more importantly — **nothing ever
called it**: `addEmailJob` had no callers, so registration and password reset
generated tokens that were never mailed.

- `src/services/email/` — `config.ts` (env-driven), `templates.ts`,
  `index.ts` (transport + queue helpers)
- **Nodemailer over SMTP**, so any provider works by configuration alone:
  Mailgun, SendGrid, Resend, SES, Postmark, or a local catcher such as Mailpit
- With `SMTP_HOST` unset the **console driver** renders and logs the message, so
  development and tests need no mail server and a missing production config
  cannot silently drop mail
- Sending goes through the BullMQ `emails` queue, so an unreachable mail server
  cannot slow or fail an API response; BullMQ applies the retry/backoff policy
- Templates ship HTML **and** a plain-text alternative (deliverability), use
  table layout for Outlook, and escape every interpolated value

Wired into: registration (verify), `forgot-password` (reset),
`resend-verification`, and organization invites.

### Organization invitations ✅
`members.ts` invite previously wrote the email string into the `uuid` `userId`
column, and after that was fixed it 404'd unless the person had already
registered — so you could not invite anyone new.

New `Invitation` entity (`1725400000000-OrganizationInvitations`) keyed by
email, with a 7-day expiry:

| Endpoint | Purpose |
|----------|---------|
| `POST /api/members/:orgId/invite` | Invite by email, existing account or not |
| `GET /api/members/:orgId/invitations` | List, with expiry surfaced |
| `DELETE /api/members/:orgId/invitations/:id` | Revoke |
| `GET /api/invitations/:token` | **Unauthenticated** preview for the recipient |
| `POST /api/invitations/:token/accept` | Redeem as the signed-in user |

Security properties, each covered by a test: the token is never returned by any
API (only emailed); a link redeemed by a different account is refused;
re-inviting supersedes the previous token so only one is live per seat; expiry
is enforced on read.

### Tests — 93 across 8 suites
Real integration tests against a test database (`agrax_test`), driving the
actual Express app through `createApp()`:

| Suite | Covers |
|-------|--------|
| `routes/auth.test.ts` | register, login, `/me`, refresh, password reset, secret leakage |
| `routes/domain.test.ts` | org scoping, crops, harvests, inventory arithmetic, livestock, reports, apiary, orchards, poultry, marketplace |
| `routes/exports.test.ts` | CSV export, bulk import, validation, round-trip |
| `routes/invitations.test.ts` | invite, preview, accept, revoke, expiry, wrong-recipient |
| `services/email/email.test.ts` | driver selection, template rendering, HTML escaping |
| `services/email/smtp.test.ts` | real delivery to a throwaway SMTP server |
| `utils/csv.test.ts` | RFC 4180 quoting and parsing |
| `health.test.ts` | health endpoint |

The SMTP test stands up a socket-level SMTP server and asserts the message is
actually transmitted with both MIME alternatives — the transport is verified,
not just the configuration.

Tests run against **Redis database 1** (`.env.test`), separate from
development's database 0. The suite enqueues real email jobs; on a shared
database a worker would pick them up and send them.

`src/app.ts` was split out of `index.ts` so tests mount the real routes without
an HTTP listener, Socket.IO or BullMQ workers.

---

## Tracking

| Phase | Status | Start Date | End Date | Notes |
|-------|--------|------------|----------|-------|
| 1: Foundation | ✅ Done | 2026-08-24 | 2026-08-24 | Completed in single session |
| 2: Data Migration | ⛔ Blocked | 2026-08-24 | | Script deps removed in Phase 3; needs Supabase credentials; Neon no longer the target |
| 3: Frontend Integration | ✅ Done | 2026-08-25 | 2026-08-25 | Core auth/orgs/profiles/members |
| 4: Advanced Features | ✅ Done | 2026-08-25 | 2026-08-25 | All advanced features implemented |
| 5: Domain Features | ✅ Done | 2026-09-07 | 2026-09-08 | 44 entities, 207 endpoints, 6 migrations, 57 tests; mock data deleted |

## Bugs found and fixed while building Phase 5

Verifying against a running server surfaced defects that typechecking could not.
Listed because several predate Phase 5 and each has a regression test.

**Blocking — nothing worked before these**
1. `middleware/queue.ts` — BullMQ rejected `maxRetriesPerRequest: 3`; the server
   would not boot.
2. `routes/auth.ts` — `Profile` had no `email` column, so registration wrote the
   email string into `id`, `createdBy` and `userId`, all `uuid`. Nobody could
   register or log in. Fixed with a real `email` column
   (`1725100000000-AddEmailToProfiles`) and uuid generation.
3. `middleware/errorHandler.ts` — `console.error("Error:", err)` let Node's
   inspector walk a `ZodError` and throw inside `util.inspect`, so **every
   validation failure returned a 500 HTML crash page** instead of a 400.

**Data correctness**
4. **All 29 domain tables had duplicate columns.** Entities declare camelCase
   properties against a snake_case schema, so TypeORM emitted both
   `organizationId` and `organization_id` per foreign key — writes went to one,
   the FK sat on the other, and **relations always resolved to null**. 78
   duplicate pairs. Fixed with `config/naming-strategy.ts`.
5. The same mismatch broke `Profile.fullName` against the `full_name` column.
   Note: the migration TypeORM first wanted to generate would have *dropped and
   recreated* those Phase 1 columns; the entities were corrected instead.
6. `routes/inventory.ts` — Postgres returns `decimal` as strings, so
   `"3000.00" + -600` produced `"3000.00-600"`. Stock updates corrupted after
   the first movement. Same bug in purchase-order totals.
7. `routes/harvests.ts` — set `cycle.stage = "HARVESTED"` against a lowercase
   enum, so **creating a harvest always failed**.
8. `entities/Inventory.ts`, `entities/Livestock.ts` — `sku` and `tagNumber` were
   **globally unique**, so two organizations could not both use SKU `FD-1` or
   tag `CW-104`. A multi-tenancy leak. Now unique per organization
   (`1725300000000-ScopeUniqueKeysToOrganization`).

**Security**
9. `/auth/me`, `login` and `register` returned `passwordHash`, `refreshToken`,
   `emailVerificationToken` and `passwordResetToken` to the client. Those
   columns are now `select: false`; `login` reads the hash separately and
   `register` scrubs its in-memory entity.
9b. `forgot-password` returned the reset token in its response — anyone who knew
    an address could take over that account. It is now returned only when
    `NODE_ENV !== "production"`, where no mail is sent anyway.
10. `routes/members.ts` — invite wrote the email into the `uuid` `userId`
    column. It now resolves the email to a profile, or 404s.

**Reachability**
11. `routes/harvests.ts` — `GET /sales` was registered after `GET /:harvestId`,
    so it was unreachable.
12. `entities/Harvest.ts`, `entities/Crop.ts` — `sales` and `activities` were
    queried as relations but never defined, so `GET /api/harvests` 500'd.
13. `routes/livestock.ts` — `/health-logs` and `/production` were POST-only;
    no org-wide listing existed for the dashboard to call.
14. `routes/livestock.ts` — `createAnimalSchema` silently dropped
    `currentWeightKg` and `status` (accepted on update, not on create).
15. `routes/auth.ts` — `refresh` minted tokens with
    `generateTokens(profile.id, profile.id)`, putting a uuid in the `email` claim.

## Next Actions
1. **Decision needed**: confirm whether any Supabase data still needs importing
   (Phase 2). If not, delete `scripts/migrate-from-supabase.ts` and that phase.
2. **Before production**: set the SMTP variables from `.env.example` and send a
   real test message. Until `SMTP_HOST` is set the console driver only logs, so
   no mail leaves the server. Also set up SPF/DKIM/DMARC for the sending domain.
3. **Nice to have**: mutation hooks on the frontend (pages read live data and the
   marketplace listing toggle writes, but most "New …" buttons are not wired to
   create forms yet).

## Risks & Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| SMTP not configured in production | High | With `SMTP_HOST` unset the console driver only logs. Set the SMTP variables (see `.env.example`) before launch, and verify with a real send |
| Sender domain not authenticated | Medium | Configure SPF, DKIM and DMARC for the `EMAIL_FROM` domain or mail will land in spam |
| Performance at scale | Medium | List endpoints are unpaginated; add pagination before large datasets |
| Frontend is read-mostly | Medium | Create/edit forms still to be wired for most resources |