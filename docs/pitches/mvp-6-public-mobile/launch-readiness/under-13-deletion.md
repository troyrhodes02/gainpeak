# Named under-13 account deletion (GAIN-383)

> An owner guide, written 2026-12-31. **This is not legal advice, and it doesn't establish compliance with COPPA or any other law.** How fast an under-13 account must be deleted, what must be kept, and whether a parent must be contacted are GAIN-383 questions for counsel (runbook §9). This tool only gives you a safe way to carry out a deletion once you've decided to.

## 1. What it is

An account whose age check recorded **under 13** is restricted everywhere. It is never deleted automatically.

**What the person can still do:** sign out, read the Terms and Privacy Policy, contact support, export their data, and delete the account themselves. This comes from the "isn't available" screen on the web (`/eligibility/unavailable`) and the iPhone's age-ineligible gate.

**What the tool adds:** a way for you to delete **one** such account after a dry run, when the person hasn't deleted it themselves.

|          |                                                                                                                                                                                                                                                                                   |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tool     | `apps/web/scripts/operator/under13-deletion/cli.ts`                                                                                                                                                                                                                               |
| Logic    | `apps/web/src/lib/data/admin/under13-deletion.ts` (the admin data layer; its pure rules are in `src/lib/accounts/under13-rules.ts`)                                                                                                                                               |
| Deletion | `deleteAccount()` in `src/lib/accounts/deletion.ts`, the same module self-deletion uses. It cancels any Stripe subscription first, runs one transaction over every owned model through the account-scoped client, removes the Storage objects, then removes the sign-in identity. |
| Audit    | One `admin_audit_entries` row: your id, `account_deleted_under_13`, the deleted account's former id, the time. No name or email. Needs migration **a2** (`a2_under13_deletion_audit`, one enum value).                                                                            |
| Tests    | `tests/unit/under13-deletion.test.ts` and `tests/integration/under13-deletion.int.test.ts`. The operator guard suite also lists the tool.                                                                                                                                         |

**It refuses, with nothing deleted:**

- an account whose stored outcome isn't exactly `under_13`: an adult, a 13 to 17 year-old, or not yet answered;
- an account on the admin allowlist;
- an email and id that don't match each other;
- an `--actor` not on `OVERLOAD_ADMIN_USER_IDS`;
- `--execute` without the dry run's age-check time, or with a different one. A cleared and redone check gets a new time;
- a target project that doesn't match `--confirm-ref`, the database marker or both URLs;
- Production without `--production`;
- a subscription Stripe can't cancel.

**What doesn't exist:** a bulk form, a list form, an automatic trigger, or any admin-screen or app path. A guard test pins the operator tool as the only caller.

## 2. Procedure

**Validated on gainpeak-dev (2027-01-01)** with two disposable `example.com` accounts recorded under 13 through the web age check. Results:
- the dry run printed the account id, masked email, age-check time and counts;
- a wrong `--confirm-determined-at` was refused;
- an adult account was refused;
- `--confirm-user` not matching the email was refused;
- execute removed 428 rows and the sign-in identity, and left other accounts' rows unchanged;
- the audit entry held only the actor id, the kind and the target id.

1. **Identify the account.** Admin → Reports → **Accounts under 13** lists them. Note the account id. If the person says the outcome is a mistake, use **Clear age check** instead, and stop here.
2. **Decide.** The timing, any retention and any parental contact are your decision, or counsel's (GAIN-383).
3. **Use an up-to-date checkout of `main`,** then run `npm install` at the repository root (it runs `prisma generate`).
   - A Prisma client generated on an older branch doesn't know the `account_deleted_under_13` audit kind.
   - The deletion still runs, but the audit entry fails. This happened in the 2027-01-01 dev validation, and the tool reported it and exited non-zero.
4. **In your own shell**, from `apps/web`, export the target project's variables. Never put them in a file in the repository:
   - `DATABASE_URL`;
   - `NEXT_PUBLIC_SUPABASE_URL`;
   - the service-role key;
   - `STRIPE_SECRET_KEY` if the account has ever had a subscription;
   - `OVERLOAD_ADMIN_USER_IDS`, your own id.
5. **Dry run:**

   ```bash
   npx tsx --require ./scripts/demo/server-only-shim.cjs scripts/operator/under13-deletion/cli.ts \
     --email <account email> --confirm-user <account uuid> --actor <your admin uuid> \
     --confirm-ref ycxvdiklpefyhdclxyau --production
   ```

   Check the printed account id, the masked email, "under 13, recorded <time>" and the counts.

6. **Execute:** the same command plus `--execute --confirm-determined-at <the time printed>`.
   - Expect "sign-in identity: removed", "audit entry: written" and "other accounts' rows: unchanged".
   - Any other line makes the command exit non-zero and says what to do.
   - If the identity wasn't removed, remove that auth user in the dashboard: its data is already gone.
   - If the audit entry wasn't written, regenerate the client (step 3) and record it, as the dev validation did.
7. **Afterwards:** the account no longer appears under Accounts under 13. Reports made by or about it stay under the normal 12-month retention (runbook §3.2).

**Don't** delete the auth user in the Supabase dashboard first. That leaves the account's rows with no owner who can remove them.

### Known gap: a deletion can complete without its audit entry (found 2027-01-01, not yet fixed)

**Finding:** the 2027-01-01 dev failure was triggered by a stale generated client, but it isn't only a stale-client problem. `deleteUnder13Account` (`src/lib/data/admin/under13-deletion.ts`) works in this order:
1. `deleteAccount`, whose transaction commits;
2. the Storage objects and the sign-in identity are removed;
3. only then the audit entry, in a **separate** admin transaction.

This is the only admin action that writes its audit entry outside the transaction of the change itself. Every other one (suspend, comp, moderation, age-check clear) writes both in the same transaction. The scoped client refuses the un-owned audit table, so the entry can't simply join `deleteAccount`'s transaction.

**So any failure between the two steps leaves a completed deletion with no durable audit record:**
- a stale client, or migration a2 missing;
- a dropped connection or pooler error;
- the process being stopped.

The failure is **not silent**. The tool prints "the account was deleted but the audit entry failed", reports `audited: false`, and exits non-zero. But the record is then only the operator's terminal output.

**Recommended remediation** (a small follow-up ticket through staging; no Production change until approved):
1. **Preflight.** Before deleting, check that the generated client's `AdminAuditAction` enum and the database enum both include `account_deleted_under_13`. If not, refuse before anything is deleted. This closes the class that actually happened.
2. **Write the entry first.** Record the audit entry before `deleteAccount`, so it always exists. If the deletion then fails, the still-existing account and the tool's non-zero exit show it. Re-running finds the entry and doesn't write a second one.
3. **Recovery.** If an entry is still missing, back it up with a one-off `recordAudit` call for that actor and target id, as the dev validation did. Record the time of the real deletion in the GAIN-383 ticket, since the entry's own time will be the backfill time.

Until this is fixed, run step 3 (an up-to-date `main`, then `npm install`) before every use, and keep the terminal output of any execute.

## 3. CLAUDE.md amendment (approved by the owner 2027-01-01, applied)

CLAUDE.md currently makes account deletion user-initiated only, and operator tasks create-only. This tool is a narrow owner-initiated exception, so it needed these two edits. **You approved them on 2027-01-01, and they are applied in CLAUDE.md** (the first invariant's "Deleting an account" bullet, and the Operator tasks "Create only" rule).

**1. First invariant, "Deleting an account" bullet.**

Replace:

> It is user-initiated, confirmed with the current password, handled by one module (`src/lib/accounts/deletion.ts`), and removes only that account's rows.

with:

> It is user-initiated and confirmed with the current password, with one owner-initiated exception below, and it is handled by one module (`src/lib/accounts/deletion.ts`) and removes only that account's rows. The exception is the named under-13 deletion (GAIN-383, `src/lib/data/admin/under13-deletion.ts`, run only from `scripts/operator/under13-deletion`):
>
> - it deletes one explicitly named account whose stored age-check outcome is `under_13`;
> - it runs after a dry run whose age-check time must be repeated to execute;
> - it calls `deleteAccount` itself, never its removal steps;
> - it refuses admin accounts;
> - it writes one `account_deleted_under_13` audit entry holding ids only.
>
> A guard test pins its only caller. It has no bulk, automatic, admin-screen or app form.

**2. Operator tasks, the "Create only" rule.**

Replace:

> - Create only. Never delete, overwrite, or merge into existing data in the account.

with:

> - Create only. Never delete, overwrite, or merge into existing data in the account. The one exception is the named under-13 deletion (first invariant), which deletes one whole confirmed under-13 account through the deletion module after a dry run.

With these edits, the first invariant's guarantees still hold:

- every delete runs through the account-scoped client;
- other accounts' rows are unreachable;
- `LoggedSet`, `Exercise` and `Gym` are deleted only by the deletion module.
