# Pagination inventory (GainPeak 2.0, PAG-01)

Every collection a lifter (or the owner) can scroll through, on both clients, with the decision RD-E-70 to RD-E-79, RD-E-81 and RD-E-82 apply to it. Audited on `staging` at `94030d35` (2026-12-16); E5b status added on `0d0f3500`. **Final: this is the shipped state on `staging` at `18aa74b5` (2026-12-17, E9b).** Every row marked Done is on staging on both clients; nothing in the tables below is still planned. "Bounded" means the server never reads more than a fixed number of rows for one request.

Page sizes: **10** for workouts, sessions, rep records, blocks and goal history (`DEFAULT_PAGE_SIZE`); **20** for friends, requests, sent, blocked and shared items (`SOCIAL_PAGE_SIZE`); never more than **50** (`MAX_PAGE_SIZE`); the mobile API answers 400 for a page size above 50 or a malformed page, and clamps a page past the end to the last page. The compact You sections are fixed previews: **3** blocks (`RECENT_BLOCKS_MAX`) and **4** workouts (`RECENT_WORKOUTS_MAX`). The pager model is `packages/shared/src/pagination/pager.ts`; the controls are `apps/web/src/components/layered/pagination.tsx` (plain links, so a page is in the URL and survives Back and reload) and `apps/mobile/src/ui/Pager.tsx` (the page is a route param, so it survives a push and pop). Every paged read is ordered by a unique key last (`id`), so a page boundary never repeats or drops a row.

## Paginated in E5a

| Collection | Web | iPhone | Before | Decision | Size | Backend | Status |
|---|---|---|---|---|---|---|---|
| History → Workouts, week view | `/history` | History → Workouts | One week per read, but "Show the week before" grew the page one week at a time without end | One week at a time: Earlier week / Later week / Back to this week replace it (RD-E-73). Not a numbered pager: a week is a calendar unit | 1 week | `getHistoryWeek` (unchanged): one week per read | Done (E5a) |
| History → Workouts, All workouts (new) | `/history?year=&month=&page=#all-workouts` (`month=YYYY-MM` also read); a row's link carries `from=list` and the page and filters, so Back returns to them | History → Workouts (native Year and Month menus; route params `year`, `month`, `page`) | None (the infinite week scroll was the only way back) | Numbered pages with Year and Month filters, in the account's day; a filter change returns to page 1 (RD-E-73) | 10 | `listWorkoutArchive`: COUNT + `skip`/`take`, ordered `performedOn` desc, `id` desc; `GET /history/workouts?page=&year=&month=` | Done (E5a) |
| Exercise History → Sessions | `/history/exercises/[id]?sessionsPage=` (another gym's scope opens on page 1) | Exercise page (screen state while the page is in the stack) | Recent 10, then "View all N sessions" read and rendered every session | Numbered pages (RD-E-75) | 10 | Every session is still read to compute records, calls and the trend (they must cover all history); only the rows sent are the page. `sessionsPage` on `GET /exercises/{id}/history`; without it, the legacy shape | Done (E5a) |
| Exercise History → Rep records | Exercise page | Exercise page | "All rep records" toggle, list capped at 6 (R10) | Numbered pages, display-only; never shows while the cap is 6 (RD-E-75, OQ-E-5) | 10 | Already bounded by the cap | Done (E5a); pager dormant (OQ-E-5) |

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

## Intentionally unpaged pickers (OQ-E-7)

Three pickers keep their shipped, unpaged reads. They choose one item for one action; they are not list screens, and none is reachable as a scrolling collection on its own. They stay open as OQ-E-7 for the owner: page or search-bound them only if accounts grow large.

| Picker | Where | Read it uses | Bound today |
|---|---|---|---|
| Friend picker (Send a workout to a friend) | Both | The shipped friends read, every accepted friend, searched on the device | None beyond the number of friends |
| Between you (a person's profile) | Both | The shipped invitations read, filtered to that one person | 50 each way (the shipped `LIMIT`) |
| Send picker: your own blocks and recent workouts | Both | Your own blocks, and this and last month's finished workouts | Your own block count; two months of workouts |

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

## The §20 pagination gates and the tests that prove them

Each gate in the brief §20 "Pagination", with the automated tests that prove it. All of them pass on `staging` at `18aa74b5` (root `npm test` and the full `npm run test:integration`, E9b). Paths are under `apps/web/tests/` (web, API, server) and `apps/mobile/tests/` (iPhone).

| Gate | Proved by |
|---|---|
| Empty | `unit/pagination-pager.test.ts` "pageMeta › empty: one empty page", "slicePage › empty"; `integration/history-workout-archive.int.test.ts` "an account with no workouts reads one empty page"; `integration/pagination-collections.int.test.ts` "an account with nothing: one empty page, no active block"; `unit/pagination-pager.test.ts` "names the filter in the empty state" |
| Single page | `unit/pagination-pager.test.ts` "a single page", "the pager shows only with more than one page"; `unit/history-archive-ui.test.tsx` "is hidden with one page"; `mobile/pager.test.tsx` "is hidden with one page"; `integration/history-workout-archive.int.test.ts` "a single page: newest first, …" |
| Multi-page | `unit/pagination-pager.test.ts` "many pages", `pageSlots` (never more than five numbers and two gaps); `unit/history-archive-ui.test.tsx` "page 4 of 7: links, aria-current, ellipses, both ends enabled"; `mobile/pager.test.tsx` "numbers first, current ± 1 and last …", "disables Previous on the first page and Next on the last", "collapses the numbers to '2 of 7' at the accessibility text sizes"; `unit/exercise-history-ui.test.tsx` "E5a: pages the sessions with the numbered pager, never View all"; `mobile/plan-library.test.tsx` "drafts then archived page 10 at a time …"; `mobile/goals.test.tsx` "pages of 10 …"; `mobile/social.test.tsx` "a long inbox pages …" |
| Large training histories | `integration/history-workout-archive.int.test.ts` "three years at four a week: bounded queries, none per row, the same count on any page" (624 workouts); "Exercise History sessions, paged (RD-E-74)" (records, calls and trend still cover every session) |
| Month/year filtering | `integration/history-workout-archive.int.test.ts` "filters by year, by month and year, and by month across years", "dates a workout by the account's day: 23:30 on Mar 31 in Los Angeles stays in March"; `unit/pagination-pager.test.ts` "History → Workouts filters (RD-E-71)"; `unit/history-archive-ui.test.tsx` "reads year, month and page; junk is ignored", "also understands month=YYYY-MM"; `mobile/history.test.tsx` "filters by year and month from the native menus, back to page 1" |
| Stable sort | `integration/history-workout-archive.int.test.ts` "… equal dates in a stable order"; `integration/pagination-collections.int.test.ts` "in the legacy order" for the Plan library, clone sources, goal history ("most recently archived first then id"), shared links, friends, requests, sent and invitations; "You's recent finished workouts … newest day first then id" |
| No missing or duplicate records | `unit/pagination-pager.test.ts` "slicePage: every item exactly once across the pages", "an out-of-range page returns the last page's items, not nothing"; `integration/history-workout-archive.int.test.ts` "pages ten at a time with no duplicate or missing row"; `integration/pagination-collections.int.test.ts` "each list pages 20 at a time in the legacy order, nothing missing or twice", "the SQL filter equals the legacy eligibility rule, pages 20 at a time, pending first" |
| State restoration | Web: `unit/history-archive-ui.test.tsx` "a workout opened from the list goes back to the same page and filters", "rows open the workout with the way back …"; `unit/people-web.test.tsx` "a search keeps the page's own params and drops only the lists' pages". iPhone: `mobile/history.test.tsx` "restores the page and filters the route keeps"; `mobile/goals.test.tsx` "… keeps it in the route"; `mobile/social.test.tsx` "… with the other list's page kept" |
| Backend query bounds | `integration/history-workout-archive.int.test.ts` "three years at four a week: bounded queries, none per row …", "the mobile API's paging parameters › names a malformed parameter in a 400; a page past the end is clamped"; `unit/pagination-pager.test.ts` "page sizes (RD-E-70)", "clamps the size it is given", "clamps out-of-range pages"; `integration/pagination-collections.int.test.ts` "a page past the end is the last page; junk is page 1" |
| Web/native behaviour, old clients and isolation | Web pager: `unit/history-archive-ui.test.tsx`; iPhone pager: `mobile/pager.test.tsx` (selection haptic, spoken page); legacy shape for older builds: `integration/history-workout-archive.int.test.ts` "an old client's read is the legacy shape; a paged read adds the page and keeps every record"; isolation: `integration/pagination-collections.int.test.ts` ("isolated", "the stranger sees nothing of A's") and `integration/isolation/mobile-api.int.test.ts`; Free gating on a paged read: "a Free account's paged read still withholds every Pro value" |

What the tests cannot show is a real device: the iPhone pager's haptic, VoiceOver reading of the page and the large-text collapse are covered by component tests only, and are in the owner acceptance pass (runbook §3).
