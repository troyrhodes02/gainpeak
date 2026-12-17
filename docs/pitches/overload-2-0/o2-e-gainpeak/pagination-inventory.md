# Pagination inventory (GainPeak 2.0, PAG-01)

Every collection a lifter (or the owner) can scroll through, on both clients, with the decision RD-E-70 to RD-E-79, RD-E-81 and RD-E-82 apply to it. Audited on `staging` at `94030d35` (2026-12-16); E5b status added on `0d0f3500`. "Bounded" means the server never reads more than a fixed number of rows for one request.

Page sizes: **10** for workouts, sessions, rep records and blocks; **20** for friends, requests and shared items; never more than **50** (`MAX_PAGE_SIZE`). The pager model is `packages/shared/src/pagination/pager.ts`; the controls are `apps/web/src/components/layered/pagination.tsx` and `apps/mobile/src/ui/Pager.tsx`.

## Paginated in E5a

| Collection | Web | iPhone | Before | Decision | Size | Backend |
|---|---|---|---|---|---|---|
| History → Workouts, week view | `/history` | History → Workouts | One week per read, but "Show the week before" grew the page one week at a time without end | One week at a time: Earlier week / Later week / Back to this week replace it (RD-E-73). Not a numbered pager: a week is a calendar unit | 1 week | `getHistoryWeek` (unchanged): one week per read |
| History → Workouts, All workouts (new) | `/history#all-workouts` | History → Workouts | None (the infinite week scroll was the only way back) | Numbered pages with Year and Month filters (RD-E-73) | 10 | `listWorkoutArchive`: COUNT + `skip`/`take`, ordered `performedOn` desc, `id` desc; `GET /history/workouts` |
| Exercise History → Sessions | `/history/exercises/[id]` | Exercise page | Recent 10, then "View all N sessions" read and rendered every session | Numbered pages (RD-E-75) | 10 | Every session is still read to compute records, calls and the trend (they must cover all history); only the rows sent are the page. `sessionsPage` on `GET /exercises/{id}/history` |
| Exercise History → Rep records | Exercise page | Exercise page | "All rep records" toggle, list capped at 6 (R10) | Numbered pages, display-only; never shows while the cap is 6 (RD-E-75, OQ-E-5) | 10 | Already bounded by the cap |

## Paginated in E5b

| Collection | Web | iPhone | Before | Decision | Size | Backend now | Status |
|---|---|---|---|---|---|---|---|
| Plan library: drafts and archived blocks | `/plan?page=` (`#plan-library`) | Plan → Library (route param `page`) | Every block, unbounded (`listMesocyclesForHome`) | Drafts then archived as ONE numbered list; the active block above, never paged (RD-E-77) | 10 | `listPlanLibraryPage`: two COUNTs, at most one `skip`/`take` per group; `GET /mesocycles?page=` adds `libraryPage`, `draftCount`, `archivedCount` | Done (E5b) |
| Clone sources (Clone a mesocycle) | `/plan/clone?page=` | Web only | Every active and archived block, unbounded | Numbered pages, the active block first (RD-E-77) | 10 | `listCloneSourcesPage`: COUNT + `skip`/`take` per group | Done (E5b) |
| Goal history | `/goals/history?page=` | Goals → History (route param `page`) | Every past goal, unbounded | Numbered pages, `archivedAt` desc then id (RD-E-77) | 10 | `listGoalHistoryPage`: COUNT + `skip`/`take`; `GET /goals/history?page=` | Done (E5b) |
| Shared with me / Shared by me (invitations) | `/shared?withPage=&byPage=` | Shared with me / by me (route params `withPage`, `byPage`) | `LIMIT 50` each direction, the rest silently cut | Numbered pages each direction; the pending-hiding rule in SQL so pages are full; the badge counts every pending invitation (RD-E-81) | 20 | `listInvitationPages`: one COUNT, one `LIMIT`/`OFFSET` per direction; `GET /invitations?incomingPage=&outgoingPage=` | Done (E5b) |
| Shared links | `/shared?tab=by&linksPage=` | Shared links (route param `page`) | Live links, unbounded | Numbered pages (RD-E-77) | 20 | `listSharesPage`: COUNT + `skip`/`take`; `GET /shares?page=` | Done (E5b) |
| Friends, Requests, Sent | `/people?friendsPage=&requestsPage=&sentPage=&q=` (the `@list` slot, beside every `/people` page) | Friends (route params of the same names) | Every relationship, unbounded; search on the device | Three numbered lists, each with its pager; search on the server over every friend, 300 ms after typing rests (RD-E-79) | 20 | `listRelationshipPages`: one COUNT for all three (and the blocked count), one `LIMIT`/`OFFSET` per list; `GET /friends?friendsPage=&requestsPage=&sentPage=&q=` | Done (E5b) |
| Blocked accounts | `/people/blocked?page=` | Blocked accounts (route param `page`) | Every block, unbounded | Numbered pages, newest first (RD-E-79) | 20 | `listBlockedPage`: COUNT + `LIMIT`/`OFFSET`; new `GET /blocks?page=` | Done (E5b) |
| You: Blocks section | `/you` (Blocks tab; desktop Highlights column) | You → Blocks | Every block (read the whole library) | The active block, then the most recently changed, 3 in all, then View all blocks → Plan Library (RD-E-78) | 3 | `listRecentBlocks`; iPhone `GET /me/profile-recent` | Done (E5b) |
| You: Workouts section | `/you` (Workouts tab) | You → Workouts | One month per read, up to 12 months via "Show {month}" | The 4 most recent finished workouts as History rows, then View workout history → History All workouts (RD-E-78) | 4 | `listRecentFinishedWorkouts` (`take 4`); iPhone `GET /me/profile-recent` | Done (E5b) |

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
| Friend picker (Send a workout) | Both | A searchable picker, not a list screen; still the shipped friends read (OQ-E-7) |
| Between you (a person's profile) | Both | The shipped invitations read (50 each way), filtered to that one person (OQ-E-7) |
| Send picker: your own blocks and recent workouts | Both | A picker over your own blocks and this and last month's workouts (OQ-E-7) |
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
