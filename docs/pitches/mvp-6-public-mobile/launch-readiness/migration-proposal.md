# Launch readiness — migrations, API, rollout and rollback

> **Approved by the owner on 2026-12-30** for `gainpeak-dev` (migrations `a0` and `a1`) together with R-1 to R-11. Production migrations, Production enforcement and publication remain separate approvals. Implementation detail and resolved decisions: `spec.md`.

> **Approval boundary.** Nothing here has been applied to `gainpeak-dev` or Production. Both migrations are additive: new nullable columns, new tables and new enum values. Nothing is dropped, renamed or backfilled. After your approval they are written by hand in the house style (ASCII only, RLS on every new table, the immutable-`user_id` trigger where it applies), rehearsed on the embedded Postgres, and then applied to `gainpeak-dev`. Production is a separate, later approval with a backup (runbook, as for 9x–9z).
>
> Tickets: GAIN-376 (eligibility and acceptance, migration `a0`), GAIN-377 (reports and moderation, migration `a1`). The names sort after `9z` (`'9' < 'a'`), so the existing order is kept.

## 1. Migration `a0_account_eligibility` (GAIN-376)

### Schema

```sql
-- Age eligibility outcome. No date of birth is stored anywhere.
CREATE TYPE "AgeEligibility" AS ENUM ('adult', 'minor', 'under_13');
CREATE TYPE "LegalDocument" AS ENUM ('terms', 'privacy');
CREATE TYPE "ClientKind" AS ENUM ('web', 'ios');

ALTER TABLE "profiles"
  ADD COLUMN "age_eligibility"        "AgeEligibility",   -- NULL = not yet determined
  ADD COLUMN "age_determined_at"      TIMESTAMPTZ,
  ADD COLUMN "guardian_permission_at" TIMESTAMPTZ;        -- minors only

ALTER TABLE "profiles" ADD CONSTRAINT "profiles_age_determined_pair"
  CHECK (("age_eligibility" IS NULL) = ("age_determined_at" IS NULL));
-- A minor must have acknowledged guardian permission; nobody else records one.
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_guardian_permission_minor"
  CHECK (("age_eligibility" = 'minor') = ("guardian_permission_at" IS NOT NULL));

-- Versioned, append-only acceptance records (owned by the account).
CREATE TABLE "legal_acceptances" (
  "id"          UUID        NOT NULL DEFAULT gen_random_uuid(),
  "user_id"     UUID        NOT NULL,
  "document"    "LegalDocument" NOT NULL,
  "version"     TEXT        NOT NULL,   -- the document's publication date, YYYY-MM-DD
  "accepted_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "client"      "ClientKind" NOT NULL,
  CONSTRAINT "legal_acceptances_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "legal_acceptances_version_format" CHECK ("version" ~ '^\d{4}-\d{2}-\d{2}$'),
  CONSTRAINT "legal_acceptances_once" UNIQUE ("user_id", "document", "version")
);
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "legal_acceptances" ENABLE ROW LEVEL SECURITY;            -- no policies: Data API sees nothing
CREATE TRIGGER "legal_acceptances_user_id_immutable" BEFORE UPDATE OF "user_id"
  ON "legal_acceptances" FOR EACH ROW EXECUTE FUNCTION "overload_user_id_immutable"();
-- Append-only: an acceptance is never edited (deletion with the account is allowed).
CREATE TRIGGER "legal_acceptances_no_update" BEFORE UPDATE ON "legal_acceptances"
  FOR EACH ROW EXECUTE FUNCTION "overload_reject_change"();

-- Throttle bucket for refused under-13 sign-up attempts (keyed by hashed request fingerprint).
ALTER TYPE "AuthThrottleAction" ADD VALUE 'age_check';
```

### Security and invariants

- **RLS:** enabled on the new table with no policies, so the anon-key Data API returns nothing. This extends `tests/integration/rls.int.test.ts`.
- **Ownership:** `legal_acceptances` has a `userId`, so the scope layer treats it as owned automatically. It is added to `account-scope.test.ts` (OWNED), the isolation registry (`coverage.ts`), the export (`lib/accounts/export.ts`) and the deletion order, just before `Profile`.
- **One writer:** a single module, `src/lib/accounts/eligibility.ts`, writes the three profile columns and `legal_acceptances`. A guard test pins it, the same way `logged-sets.ts` is pinned. The admin "clear age determination" action goes through that module's exported reset, inside `inAdminTx` with an audit entry (new `AuditKind` value `age_determination_cleared`).
- **The date of birth is never persisted.** The server parses it, computes the result and drops it. It is never written to the DB, Supabase `user_metadata`, a log line, an error `details` field, feedback, the export or an idempotency record. The mobile `POST` that carries it is idempotent by its natural key, so no `Idempotency-Key` body is stored. Tests assert that no response, error or DB row contains the submitted date.

### Backfill

**None.** All existing accounts keep `age_eligibility IS NULL`, meaning "not yet determined". NULL is never read as under 13 and never as eligible. Each existing account completes the flow itself. No acceptance rows are invented.

### Rules the code enforces (shared, pure, in `packages/shared/src/accounts/age.ts`)

- **Valid date:** a real calendar date in `YYYY-MM-DD`, year 1900 or later, not after today, and at most 120 years ago. Anything else is a validation error that never echoes the value.
- **"Today"** comes from the account's time zone (sign-up uses the submitted zone, already validated by `isValidTimeZone`, else UTC). It's a date-only comparison with no clock-time arithmetic.
- **Age 13 starts on the 13th birthday.** Someone who turns 13 today is eligible today. Under 18 is `minor`; 18 and over is `adult`.
- **29 February birthdays:** the birthday counts as **1 March** in non-leap years (the later date, the cautious choice). Decision R-1; please confirm.
- **The result is fixed once recorded.** A later submission can't change `under_13`, `minor` or `adult`, so retrying with a different date does nothing. Mistakes go to support, and only the audited admin reset can clear it.
- **Refused new sign-ups** (under 13) create no account and no auth user. They count against the `age_check` throttle (hashed request fingerprint), so repeated tries are slowed, and get a neutral message. On the web the form also keeps the refusal for the rest of the browser session so the back button doesn't invite a retry. That client part is only a nudge; the server rule is the real control.
- **Required acknowledgements:** Terms accepted at the current required version, Privacy Policy acknowledged at its current required version, and guardian permission when the result is `minor`.

### Versions and future changes (`packages/shared/src/legal/versions.ts`)

```ts
export const TERMS_VERSION = "YYYY-MM-DD";            // the page's "Last updated"
export const TERMS_REQUIRED_VERSION = "YYYY-MM-DD";   // oldest version still accepted
export const PRIVACY_VERSION = PRIVACY_POLICY_UPDATED_ON;
export const PRIVACY_REQUIRED_VERSION = "YYYY-MM-DD";
```

- **Non-material update:** move `TERMS_VERSION` and the page date. Nobody is asked to accept again, and a What's New note announces it.
- **Material update (D-6):** publish the new text with a date 30 days ahead and a What's New notice. On that date, a release moves `TERMS_REQUIRED_VERSION`. Every account whose latest accepted version is older then sees a short "updated Terms" acceptance screen (no date of birth) before normal use. The Privacy Policy works the same way.

## 2. Migration `a1_content_reports` (GAIN-377)

```sql
CREATE TYPE "ReportTargetKind" AS ENUM ('profile', 'invitation', 'share_link');
CREATE TYPE "ReportReason" AS ENUM ('harassment', 'hate', 'sexual', 'impersonation', 'spam', 'other');
CREATE TYPE "ReportStatus" AS ENUM ('open', 'actioned', 'dismissed');

CREATE TABLE "content_reports" (
  "id"               UUID NOT NULL DEFAULT gen_random_uuid(),
  "reporter_user_id" UUID,                 -- no FK: reports outlive either account (like admin audit)
  "reported_user_id" UUID NOT NULL,        -- resolved on the server, never taken from the client
  "target_kind"      "ReportTargetKind" NOT NULL,
  "target_ref"       TEXT NOT NULL,        -- username at the time / invitation id / share code
  "snapshot"         JSONB NOT NULL,       -- what the reporter saw, copied at report time
  "reason"           "ReportReason" NOT NULL,
  "note"             TEXT,                 -- optional, up to 500 characters
  "status"           "ReportStatus" NOT NULL DEFAULT 'open',
  "resolution"       TEXT,                 -- admin note, up to 500 characters
  "created_at"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "resolved_at"      TIMESTAMPTZ,
  CONSTRAINT "content_reports_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "content_reports_note_len" CHECK ("note" IS NULL OR char_length("note") BETWEEN 1 AND 500),
  CONSTRAINT "content_reports_resolution_len" CHECK ("resolution" IS NULL OR char_length("resolution") BETWEEN 1 AND 500),
  CONSTRAINT "content_reports_resolved_pair" CHECK (("status" = 'open') = ("resolved_at" IS NULL)),
  CONSTRAINT "content_reports_snapshot_size" CHECK (pg_column_size("snapshot") <= 8192)
);
-- One open report per reporter per target (dedupe).
CREATE UNIQUE INDEX "content_reports_open_once" ON "content_reports"
  ("reporter_user_id", "target_kind", "target_ref") WHERE "status" = 'open';
CREATE INDEX "content_reports_queue" ON "content_reports" ("status", "created_at");
ALTER TABLE "content_reports" ENABLE ROW LEVEL SECURITY;

ALTER TYPE "AuthThrottleAction" ADD VALUE 'content_report';   -- per account, e.g. 10 a day
ALTER TYPE "AdminAuditAction" ADD VALUE 'report_resolved';
ALTER TYPE "AdminAuditAction" ADD VALUE 'profile_fields_cleared';
ALTER TYPE "AdminAuditAction" ADD VALUE 'share_revoked_by_admin';
```

- **Classification:** `content_reports` has no `userId` column, so it isn't account-owned. It goes in `ADMIN_ONLY_MODELS`. Lifters write it only through one module, `src/lib/social/reports.ts`, which takes the acting `Account` and resolves the target. Admins read and resolve it only through `src/lib/data/admin/reports.ts`, behind `requireAdmin`.
- **Resolving the target, never from client ids:**
  - profile: `resolvePerson` (null exactly when the viewer may not see the person, so reporting reveals nothing);
  - invitation: `invitationForRecipient`, extended inside `social-access.ts` to return the sender id to the report module only;
  - share link: a new `shareOwnerForReport(code)` in `workout-share-access.ts`, server-only, with its guard test updated so no client DTO ever carries the owner.
- **Reporter privacy:** the reported account never learns who reported it. Admin views show the reporter by username.
- **Admin gate amendment:**
  - read-only: `displayName` and `bio` added to the admin profile view (reports need them);
  - new admin writes: clear `displayName`/`bio`, revoke a `WorkoutShare`, withdraw a `ShareInvitation`;
  - all audited; the privacy-sentinel test is extended. Admins still never see training content.
- **Retention (decision R-5):** reports are kept as moderation records. They don't cascade when either account is deleted, which mirrors `admin_audit_entries`. Proposal:
  - the owner deletes a report's `snapshot` and `note` 12 months after it is resolved, by a documented manual step;
  - the Privacy Policy states this.

### Blocking fixes found in the audit (no migration needed)

- `readShareByCode` now returns not-found when the code's owner and the viewer have blocked each other in either direction, or when the owner is suspended. This is the same answer as a missing code.
- Inbox history rows from a blocked or suspended sender no longer show the sender's username or the title. They read "Unavailable", consistent with the preview.

## 3. API changes (all additive and backward-compatible)

| Endpoint | Change |
|---|---|
| `GET /api/mobile/v1/me` | Adds `eligibility: { state: "complete" \| "required" \| "under_13", needs: ("age" \| "terms" \| "privacy" \| "guardian")[], termsVersion, privacyVersion }`. Old builds ignore unknown fields. |
| `POST /api/mobile/v1/me/eligibility` (new) | Body `{ birthDate?, guardianPermission?, acceptTermsVersion, acknowledgePrivacyVersion }`. Idempotent by natural key. Returns the new `eligibility` and never echoes `birthDate`. Exempt from the gate. |
| `POST /api/mobile/v1/accounts` (sign-up) | Accepts the same four fields. They are required when the client declares the capability header (below), or when enforcement is `all`. |
| `GET /api/mobile/v1/app-config` | Adds `legal: { termsVersion, privacyVersion, termsUrl, privacyUrl }`. |
| `POST /api/mobile/v1/reports` (new) | Body `{ target: { kind, ref }, reason, note? }`. Throttled; an open duplicate returns the existing report. |
| Error codes (new) | `eligibility_required` (403) and `age_ineligible` (403), for clients that declare the capability. |

**The capability header (decision R-2).** Builds 1.1.0 (6) and (7) both send `X-Overload-App-Version: 1.1.0`, and the version gate compares `MAJOR.MINOR.PATCH` only, so the server can't tell them apart. Build 7 will also send `X-Overload-Client-Capabilities: eligibility-v1`. Without it, a client is "legacy". The alternative is to ship build 7 as marketing version 1.1.1 and gate on version. The header is recommended because it keeps the 1.1.0 (7) plan and doesn't tie the gate to version numbering.

**Endpoints exempt from the gate:**
- `me` (GET)
- `me/eligibility`
- `me/export`
- `me/delete`
- `me/deletion-inventory`
- `feedback`
- `app-config` and `password-reset` (both public)

On the web, the equivalents are:
- the `/eligibility` pages;
- export and delete account, through `requireAccountForDataRights`;
- sign-out;
- the public `/terms`, `/privacy` and `/help`.

## 4. Enforcement switch and staged rollout

One server-only variable, `OVERLOAD_ELIGIBILITY_ENFORCEMENT`:

| Value | Web | iPhone with `eligibility-v1` (build 7+) | Legacy iPhone (1.0.0 (3–5), 1.1.0 (6)) |
|---|---|---|---|
| `off` (default when unset or invalid) | New sign-ups still require date of birth and acceptance; existing accounts are not gated | Same: sign-up requires it; no gate | Sign-up without date of birth still creates an undetermined account; no gate |
| `current` | Existing incomplete accounts see `/eligibility` before anything else | Gated: 403 `eligibility_required` → native eligibility screen | **Not gated yet** (temporary, dated; see P2) |
| `all` | Same as `current` | Same as `current` | Incomplete accounts get 426 `upgrade_required` (the existing update screen). Accounts that already completed on the web keep working. A sign-up without date of birth gets 426. |

`under_13` accounts are restricted in `current` and `all`: web shows `/eligibility/unavailable`; capability clients get 403 `age_ineligible`; legacy clients get 426.

Unset means off. That is deliberate and differs from the signup gate's fail-closed rule: a mistyped value must never lock every Production user out of their training history. A Production readiness check (runbook) confirms the value after every change.

**Phases:**
- **P0, staging (after approval of this document):** apply `a0` and `a1` to `gainpeak-dev`. Staging runs with `current` (then `all`) for testing. The OTA to the `staging` channel carries the native flow to the dev build.
- **P1, Production release (needs approval):** back up, then migrate `a0` and `a1`, then merge the release PR with enforcement `off`. Then switch to `current` after a web smoke test (an env change plus redeploy, owner step). From this point, every new sign-up and every web user is covered. Legacy iPhone builds keep working.
- **P2, build 1.1.0 (7) available** (TestFlight group and App Store approval): the owner checks the flow on a device. Then `all`, at the latest 7 days after build 7 is live on the App Store. That ends the legacy exemption. Legacy users with incomplete accounts see "update required", and can also finish on the web and keep using the old build.
- **Rollback:**
  - Set `off`: everything returns to the no-gate behavior immediately, and no record is lost.
  - The migrations never need reversing: every column is nullable and no existing query reads them.
  - Web rollback is Vercel Instant Rollback. The columns stay, harmless, under the old code.

**Why nobody gets trapped:**
- The gate never runs without a working path to complete it on the same client: the web always has the flow, and capability clients have it natively.
- Legacy clients get the gate only in `all`, which is turned on only after build 7 exists. Even then, the web finishes it for them.
- 426 shows the existing update screen, never an error loop.
- Export, delete account and support stay reachable in every state.

## 5. Approval checklist

- [ ] `a0` schema as above (R-1: leap-day rule; R-3: acceptance records are deleted with the account, which the plan recommends, rather than kept).
- [ ] `a1` schema as above (R-5: report retention).
- [ ] Capability header for build 7 (R-2).
- [ ] Enforcement variable and phases P0–P2, including "unset = off".
- [ ] Apply to `gainpeak-dev` now (P0). Production stays a separate approval.
