# Overload 2.0 · C — Granular Social Privacy (pitch)

The owner's brief ([../program-brief.md](../program-brief.md) §7, "Additional social privacy features", and §11 Phase C: "Separately specified, reviewed, and staging-tested privacy controls and authorized training highlights") is the pitch. This page expands it from the brief, the binding decisions in [../README.md](../README.md) (OD-8, OD-9, OD-11, OD-15, RD-9) and the approved [phase-3-architecture.md](../phase-3-architecture.md) (§7.1 to §7.4, §9, §12 question 8, §13 Phase C). Nothing else.

**Folder:** `docs/pitches/overload-2-0/o2-c-granular-privacy/`. **Linear:** milestone "Overload 2.0 — C Granular Social Privacy" (the workspace is at its free-plan issue limit, so there is no issue; commits cite "(O2-C)"). **Client scope:** both (web phone, tablet and desktop; iPhone), plus the mobile API and one migration. **Capability:** Free, every part (§5). **Migration:** `9z_profile_visibility`, applied to `overload-dev` only (spec RD-C-14). **Production:** not authorized. **Billing:** no change.

## 1. Problem

Phase B made You a training profile and gave every friend a profile page. Both are deliberately one-sided:

- **Your profile is yours alone.** The counts, Highlights, Blocks and Workouts are owner-only reads (B RD-B-2).
- **A friend's profile is a name, a bio and what you exchanged.** A friend never learns that you have been training, what you are running or that you just set a new best, even when you would like them to.

The owner approved the direction of granular visibility (OD-9): Only me / Friends / Public, default Only me, built in its own phase with a privacy spec, API design, migration plan and independent security review. The brief lists six areas: workout statistics, personal bests, completed workouts, training blocks and archives, progress highlights, and friends-related information. The approved privacy rules (architecture §7.4) are stricter than that list:

- anything new shown to friends is opt-in per item and off by default;
- it is never shown to non-friends;
- it never includes per-set weights, gyms, goals or plans;
- not-found stays identical for missing, hidden, suspended and blocking accounts;
- first and last names never appear.

A second, shipped problem belongs here too. **The 27B mutual-block and suspension gap** (B RD-B-95): when you blocked someone who later blocks you back or is suspended, they stay in your Blocked accounts while their profile reads "We couldn't find that person." Comparing the two tells you they blocked you or were suspended. Phase B recorded it and deferred the fix to this phase's privacy review.

## 2. Appetite

**Gate 0 first:** no implementation starts until the owner answers OD-C-1, OD-C-2 and OD-C-3 (spec §16, RD-C-46). Then one slice in four reviewable pull requests:

1. the mechanism and only the approved categories: shared contracts, the migration, the server, the mobile API, the block fix and the adversarial tests, **gated by an independent security review**; then the `CLAUDE.md` amendment (RD-9) and the skill amendment as its last commit; then `9z` is applied to `overload-dev` and the PR merges;
2. web: Profile & privacy, a friend's profile, the You preview and the copy that is now wrong;
3. iPhone: the same, by staging OTA (JavaScript only);
4. guidance and the privacy-policy wording, after a **second, whole-phase security review** that re-confirms the amendments.

If it grows, cut first:

- the You preview card on desktop's side column (phone and desktop main column keep it);
- the "See what friends see" link in Profile & privacy's footer.

Cut none of these:

- Only me as the default for every category, with no backfill;
- the per-category server check in `social-access.ts` on every read, before and after the facts are read, through a read-only owner scope;
- not-found sameness, and the block and suspension fix;
- the adversarial matrix (every category × every relationship) and the canary sweep in its third mode (everything shown);
- an owner-visible, exact preview of what friends see.

## 3. In scope

1. **Categories, each its own choice, Only me by default** (spec RD-C-1, RD-C-46):
   - **New best sets (baseline):** the names of up to four library lifts on which you set a new best set in the 30 days before today. Names only: never a weight, reps, a date or a gym. Architecture §7.4 does not forbid these.
   - **Workout count (owner gate OD-C-2):** how many workouts you finished before today. A number only. Conflicts with §7.4's "Counts on your own profile are yours alone"; built only if the owner approves.
   - **Current block (owner gate OD-C-3):** your active block's week ("Week 3 of 6"), without its name by default. Conflicts with §7.4's "never … plans"; built only if the owner approves, and the name only under option (c). Never its sessions, exercises, split, schedule or deloads.
2. **Visibility is Only me or Friends.** There is no Public in this phase (RD-C-11).
3. **Settings on both clients:** a "Shown to friends" section in Settings → Profile & privacy, one row per category with an Only me | Friends control that saves at once.
4. **A friend's profile** shows a "Shown by {name}" section with exactly what that friend chose, above Between you. Nobody else (requesters, strangers, blocked or blocking accounts) ever receives it.
5. **The You preview:** "What friends see" on your own profile, rendered by the same component and the same server projection a friend receives.
6. **The block and suspension fix:** your own block is answered first, so an account you blocked always opens as blocked, whatever it did since (RD-C-22).
7. **API:** four additive endpoints (`GET /me/visibility`, `PUT /me/visibility/{category}`, `GET /me/showcase`, `GET /people/{username}/showcase`). No shipped response changes shape. Builds 1.0.0 (2) to (5) and dev build 0.1.0 (4) are unaffected.
8. **Copy that becomes wrong** is rewritten on both clients (spec §7.1, RD-C-30): the friend profile's privacy line, the incoming-request note, the no-friends line, the Profile & privacy intro, the tour's Friends step, Help, the B release note and the privacy policy's sharing sentence.
9. **Tests:** the visibility matrix, the canary sweep with everything shown, per-field DTO pins, Free/Pro sameness, the block-fix cases, guards, export and deletion.
10. **User guidance:** a new Help article, updated articles, one tour sentence and a release note.

## 4. Out of scope, and who owns it

| Not here | Why, and who owns it |
|---|---|
| Personal bests with weight × reps ("315 × 5") | Architecture §7.4 forbids per-set weights. **Owner decision OD-C-1**: amend §7.4 first, then a later spec amendment |
| Any category the owner declines at Gate 0 | Not built: no column, key, copy or code |
| A list of completed workouts (session names, dates) | Session names are plan content and dates reveal a schedule (§7.4). The count covers "workout statistics" |
| Block archives, past blocks | A list of past plans (§7.4 "plans") |
| Goals reached, goals, achievements | §7.4 "goals"; achievements include goal and block names |
| Friend count, friend lists, mutual friends | Lists expose third parties who chose nothing; a count invites comparison. Later pitch if wanted |
| Public visibility, public profiles | §7.4 "never to non-friends"; architecture §7.3 "not recommended"; CLAUDE.md product boundaries |
| Per-friend audiences ("show to Jordan only") | One audience, Friends; a later pitch if wanted |
| Profile photos | Not approved (OD-9). Placeholder avatars only |
| Feeds, following, likes, comments, messaging, leaderboards, notifications of a friend's activity | Never (CLAUDE.md product boundaries) |
| Stored highlights, counts or snapshots | Never (second invariant: derived values are computed on read) |
| Production migration, Production OTA, TestFlight | Not authorized; the runbook holds the owner's later steps |

## 5. Capability gating

| Feature | Gate |
|---|---|
| Every built category, the settings, the friend section, the You preview | Free. Each value is Free on the owner's own profile (architecture §9: best set and new best set are Free; counts and blocks are Free) |
| Best e1RM, rep records, calls, trends | Never shown to anyone else, on any plan. They stay Pro on the owner's own exercise pages |

No plan is resolved for either account. A Free viewer and a Pro viewer receive identical answers, and so do a Free owner and a Pro owner (RD-C-18).

## 6. No-gos

- No category is shown to anyone but an accepted friend, and none is on until its owner turns it on.
- No weight, reps, e1RM, date, gym, goal, session, exercise list, split, schedule, custom exercise name or Pro value reaches another account.
- No change to `ProfileDto`, `PersonDto` or `InvitationSummaryDto`.
- No new table; one column on `profiles` per built category, which already has deny-all RLS.
- No read of another account outside `social-access.ts`'s one authorized path (`friendShowcase` → `showcaseFacts`, through a read-only owner scope), and no write through it.
- No Production release until the old-build words, the privacy policy and the App Store privacy answers are settled (spec RD-C-57).
- No glow (OD-15), no literal colours, no unmapped icon, no photo.
- No Production, no `main`, no Production OTA, no TestFlight.
