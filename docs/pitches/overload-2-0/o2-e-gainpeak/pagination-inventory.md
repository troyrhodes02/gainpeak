# Pagination inventory (GainPeak 2.0, PAG-01)

Every collection a lifter (or the owner) can scroll through, on both clients, with the decision RD-E-70 to RD-E-76 apply to it. Audited on `staging` at `94030d35` (2026-12-16). "Bounded" means the server never reads more than a fixed number of rows for one request.

Page sizes: **10** for workouts, sessions, rep records and blocks; **20** for friends, requests and shared items; never more than **50** (`MAX_PAGE_SIZE`). The pager model is `packages/shared/src/pagination/pager.ts`; the controls are `apps/web/src/components/layered/pagination.tsx` and `apps/mobile/src/ui/Pager.tsx`.

## Paginated in E5a

| Collection | Web | iPhone | Before | Decision | Size | Backend |
|---|---|---|---|---|---|---|
| History → Workouts, week view | `/history` | History → Workouts | One week per read, but "Show the week before" grew the page one week at a time without end | One week at a time: Earlier week / Later week / Back to this week replace it (RD-E-73). Not a numbered pager: a week is a calendar unit | 1 week | `getHistoryWeek` (unchanged): one week per read |
| History → Workouts, All workouts (new) | `/history#all-workouts` | History → Workouts | None (the infinite week scroll was the only way back) | Numbered pages with Year and Month filters (RD-E-73) | 10 | `listWorkoutArchive`: COUNT + `skip`/`take`, ordered `performedOn` desc, `id` desc; `GET /history/workouts` |
| Exercise History → Sessions | `/history/exercises/[id]` | Exercise page | Recent 10, then "View all N sessions" read and rendered every session | Numbered pages (RD-E-75) | 10 | Every session is still read to compute records, calls and the trend (they must cover all history); only the rows sent are the page. `sessionsPage` on `GET /exercises/{id}/history` |
| Exercise History → Rep records | Exercise page | Exercise page | "All rep records" toggle, list capped at 6 (R10) | Numbered pages, display-only; never shows while the cap is 6 (RD-E-75, OQ-E-5) | 10 | Already bounded by the cap |

## Paginated in E5b (planned)

| Collection | Web | iPhone | Today | Decision | Size | Backend today |
|---|---|---|---|---|---|---|
| Plan library (blocks) | `/plan` | Plan → Library | Every block, unbounded (`listMesocyclesForHome`, `lib/plan/queries.ts`) | Numbered pages; You's Blocks shows 3 then View all blocks (RD-E-72) | 10 | Unbounded read: needs COUNT + `skip`/`take` |
| Archived blocks | `/plan` (archived group) | Plan → Library | Part of the same unbounded read | Paged with the library | 10 | As above |
| Clone sources (Start from a block) | `/plan/new`, `/plan/clone/[sourceId]` | Web only | Every block, unbounded (`lib/plan/queries.ts`) | Numbered pages | 10 | Unbounded read |
| Goal history | `/goals/history` | Goals → History | Every past goal, unbounded (`listGoalHistory`, `lib/goals/queries.ts`) | Numbered pages | 10 | Unbounded read |
| Shared items: invitations | `/shared` | Invitations | `LIMIT 50` each direction, the rest silently cut (`listInvitations` → `social-access.ts`) | Numbered pages; nothing silently dropped | 20 | Capped, not paged |
| Shared items: sent share links | `/shared` | Invitations (sent links) | Live links, unbounded (`listShares`, `lib/sharing/shares.ts`) | Numbered pages | 20 | Unbounded read |
| Friends | `/people` | Friends | Every friend, unbounded (`listRelationships`, `social-access.ts`) | Numbered pages | 20 | Unbounded read |
| Friend requests | `/people` (requests group) | Friends (requests group) | Outgoing capped at 50 (`FRIEND_REQUESTS_PENDING_MAX`), incoming uncapped | Numbered pages, each direction | 20 | Same read as friends |
| Blocked accounts | `/people/blocked` | Blocked accounts | Every block, unbounded | Numbered pages | 20 | Unbounded read |
| You: Blocks section | `/you` | You | Not yet compact | 3 most recent, then View all blocks → Plan library (RD-E-72) | 3 | Bounded preview |
| You: Workouts section | `/you` | You | Not yet compact | 4 most recent finished, then View workout history → History (RD-E-72) | 4 | Bounded preview |

## Not paginated (decided)

| Collection | Where | Why it stays as it is |
|---|---|---|
| History calendar | Both | One month per read by design (RD-E-71 keeps the accepted layout); months are navigated, not paged |
| History → Exercises | Both | One row per lift ever logged (dozens, not thousands); the client searches the full list. `listLoggedExercises` reads every logged exercise with sets to build it; revisit if it grows (a later slice, not PAG-01) |
| Earlier blocks (History) | Both | Part of the week read; one row per past block. Grows with blocks, which E5b pages in the Plan library |
| Today: recent workouts | Both | `take 4` preview |
| Today: goals | Both | `take 3` preview |
| Unfinished workouts prompt | Both | At most a handful (one open per occurrence, one open Wing-It) |
| Active goals | Both | One per exercise; small by construction |
| Gyms | Both | Active gyms only; small (no archived-gym list exists) |
| Exercise library | Both | Already bounded: "Show more" grows a `limit` (50 a step, max 1,000) with search and muscle filters; a numbered pager would fight search. Not a PAG-01 collection |
| People search | Both | `LIMIT 10`, three characters minimum |
| Social badge counts | Both | `LIMIT 500` count for a badge |
| Profile highlights / achievements | Both | Highlights max 4; achievements max 50, 5 shown then "Show all (N)" in place |
| Profile workout grid | Both | One month per read, up to 12 months via "Show <Month>" |
| Friend showcase | Both | A bounded window by design (Overload 2.0 C) |
| Help catalogue and search | Both | Static (~64 articles); search shows at most 8 |
| What's New | Both | Static (~31 entries) |
| Charts and trends | Both | Previews of all history; never paged (RD-E-70) |
| Plan import history | — | Doesn't exist |
| Billing history | — | Doesn't exist (Stripe's portal owns it) |
| Notifications | — | Don't exist |
| Admin: feedback, audit log | Web admin | Already paged (`take 50 + 1`, `skip`) |
| Admin: accounts | Web admin | Paged in memory (50) after reading every account; acceptable for the owner's scale, outside PAG-01 (lifter-facing) |
| Admin: metrics overview | Web admin | Aggregates; not a list |
