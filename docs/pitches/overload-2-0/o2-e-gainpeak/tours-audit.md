# Guided tours audit (HELP-01, slice E6)

The brief (§15) asks for an audit of all five guided tours on both clients, a fix for each problem found, and one mandatory change: a tour launched from Help goes back to Help. This records what was checked, what changed, and what was kept on purpose. The decisions are RD-E-80 (the brief's requirement) and RD-E-83 to RD-E-85 in [spec.md](spec.md).

The five tours (shared registry `packages/shared/src/tour/tours.ts`) are unchanged in id, steps and order, so `TourProgress` keeps its meaning and a finished tour stays finished:

| Tour | Steps | Routes visited (web) | Tabs visited (iPhone) | Listed in Help |
|---|---|---|---|---|
| `first-workout` Your first workout | today, today-block, logging, today-call, today-schedule, in-workout | `/` | Today | Yes |
| `fix-logged-workout` Fix a logged workout | history, history-open, edit-workout, correct | `/history` | History | Yes |
| `plan-week` Plan your week | plan, plan-block, change-week, plan-resources, plan-import (web only) | `/plan` | Plan | Yes |
| `share-friend` Share with a friend | you-profile, friends, shared, share-structure, privacy | `/you` | You | Yes |
| `whats-moved` What moved in GainPeak 2.0 | today, navigation (phone), history, plan-resources, settings, help | `/`, `/history`, `/plan`, `/you` | Today, History, Plan, You | No (invitation and its article) |

Launch points: Help home's Guided tours (web at every width, both copies; iPhone), Settings → Take a tour (opens Help at Guided tours, `?section=tours`), an article's Take the tour (reached from Help home, search or a topic), the GainPeak 2.0 invitation on Today, and the automatic first-login run (web when due; iPhone behind `MOBILE_TOUR_AUTO_START`).

## Findings

"Fix" means changed in E6; "Keep" means checked and left as it is, with the reason.

### Return and exits (all five tours)

| # | Client | Finding | Decision |
|---|---|---|---|
| R1 | iPhone | A tour started from Help ended on You's root, whatever Help screen it came from (Help home, a topic's article, Settings → Help). This is the defect the brief names. | **Fix** (RD-E-80, RD-E-83): the run records the Help screens above You when it starts and reopens them, bottom first, on Done, Skip tour and the VoiceOver escape. Tested for Help home, an article over Help home, and Help over Settings. |
| R2 | Web | Done returned to the start URL, but Skip tour and Escape stayed on whatever screen the last step was on (for example `/plan` after Plan your week), so the lifter had to find Help again. | **Fix** (RD-E-83): Skip tour and Escape go back to the start URL too, query kept, with focus on the card or button that started the tour. |
| R3 | iPhone | The automatic first-login run starts on Today but ended on You's root. | **Fix** (RD-E-83): it returns to Today, where it started. |
| R4 | Both | A navigation the lifter made (browser Back, a tab tap) ends the run as skipped and leaves them where they went. | **Keep** (Onboarding Tour R17): the lifter chose to go there. |
| R5 | Both | Backgrounding the app (iPhone) or reloading (web) ends the run with nothing recorded. | **Keep** (21k RD-10). |
| R6 | Both | Replay: no tour is ever marked done, and a tour runs again from the screen it returned to. | **Keep** (RD-A5-32); tested on both clients. |
| R7 | Both | Deep links into Help (`/you/help/<article>`, `/more/help/<article>`, `?section=tours`) | **Keep**: no Help route, article or search changed; the return uses the same URLs. |

### Route changes and mount delays

| # | Client | Tour | Finding | Decision |
|---|---|---|---|---|
| M1 | iPhone | Your first workout, Fix a logged workout, Plan your week | Starting from Help popped Help back to You's root before the first step, then the tour switched tab: one route change (and a screen unmount) the steps never needed, and the reason the run could not come back to Help. | **Fix** (RD-E-84): only a tour with highlighted steps on You itself leaves Help. These three switch tab from Help and come back by switching tab, pushing nothing. |
| M2 | iPhone | Share with a friend, What moved | Their steps point at You's own controls, which are under Help: Help has to be left for You's root. | **Keep** (RD-A5-16), and Help is reopened at the end (R1). |
| M3 | iPhone | All, from Help or the invitation | Each manual start showed an intro ("Take a quick tour", Start tour / Not now) after the lifter had already chosen the tour by name. It also said "one-minute" for the 40- and 45-second tours. | **Fix** (RD-E-84): a tour chosen by name starts at once. The intro stays for the automatic first-login run only, which the lifter didn't ask for. |
| M4 | Web | All | Steps on the same route never navigated (good), but each one still drew a loading frame (full scrim and a skeleton card) for one render before the target was found again. | **Fix** (RD-E-85): a target already on screen is shown at once. |
| M5 | Web | All crossing routes | Each new route was fetched only when its first step came up. | **Fix** (RD-E-85): the tour's routes are prefetched when it starts. |
| M6 | Web | All | A step's route change is the app's own router (`router.push`), never a full page load; the page under the tour is the real page. | **Keep**. |
| M7 | Both | All | No step mounts a screen the lifter didn't already have: the tour only ever visits the tab roots (iPhone) or the five top-level pages (web). | **Keep**. |

### Target discovery

| # | Client | Finding | Decision |
|---|---|---|---|
| T1 | Web | Targets were found by polling the page every 50 ms. | **Fix** (RD-E-85): checked at once, then on the next frame after any DOM change or resize (a `MutationObserver`); a 250 ms check remains as a safety net. The safety net and the 5 s deadline are timers, not frames, and the deadline looks one last time before skipping, so a background tab (which pauses frames) never skips a target that is there (review). |
| T2 | iPhone | Anchors were looked for every 100 ms: a step on a new tab waited up to 100 ms after its anchor registered. | **Fix** (RD-E-85): the registry reports every registration, removal and layout, and the search looks again at once. The 100 ms poll stays only as a safety net. A test with a one-minute poll still finds the Plan heading at once. |
| T3 | Both | A target that never appears: web skips the step after 5 s; iPhone explains it in words after 3 s (or skips an optional step such as Calls). Neither hangs. | **Keep** (Onboarding Tour R12, 21k RD-12, RD-A5-124); tested (web `tour-dom` bound, iPhone fallback and late-anchor tests). |
| T4 | iPhone | A target is measured until two readings 16 ms apart agree, and is followed while shown (every 250 ms), giving way to words if it disappears. | **Keep**: it is what keeps the ring off a moving list. |
| T5 | Web | The spotlight follows the target every frame while a step is shown (scroll, resize, layout shift). | **Keep**. |
| T6 | iPhone | The tab bar is UIKit and can't be measured, so the Getting around step is a note. | **Keep** (21k RD-4). |

### Transition pacing and Reduce Motion

| # | Client | Finding | Decision |
|---|---|---|---|
| P1 | Web | The card fades in over 150 ms once, when the tour opens; later steps swap with no animation, and the spotlight moves without a transition. Reduce Motion removes the fade (`motion-reduce:animate-none!`) and the skeleton's pulse. | **Keep** (tested). |
| P2 | Web | Scrolling a target into view is instant (no smooth scrolling anywhere in the app). | **Keep**: nothing moves under Reduce Motion. |
| P3 | iPhone | The Modal fades in and out; with Reduce Motion it appears with no animation (`animationType="none"`), read before the first run. | **Keep** (21k RD-M). |
| P3b | iPhone | The Help screens a tour reopens on its way back (R1) are stack pushes, which slide. | **Fix** (RD-E-85, review): with Reduce Motion on, You's stack shows them with no animation (`animation: "none"` while the reopen is under way, bounded); without it they slide like any push. A tour that never left Help pushes nothing on the way back. |
| P4 | iPhone | While a step is being found, the spinner appears only after 400 ms, so a quick step never flashes one; Skip tour is always available. | **Keep**. |
| P5 | iPhone | VoiceOver focus moves to the card's title 150 ms after each step changes, so the Modal has presented first. | **Keep**: a fixed delay for VoiceOver only, not for finding targets. |

### Accessibility

| # | Client | Finding | Decision |
|---|---|---|---|
| A1 | Web | The tour is a modal dialog: focus trapped, Escape skips, a scrim click does nothing, and focus starts on Next. Focus stays on Next across steps so the keyboard can move fast, so later steps were not announced. | **Fix** (RD-E-85): each later step is announced in a polite live region ("Friends, step 2 of 5"); the first is the dialog's own title. |
| A2 | Web | After the tour, focus goes back to the control that started it, the visible copy only (Help renders Guided tours twice). | **Keep** (RD-A5-123), now also after Skip tour and Escape. |
| A3 | iPhone | The overlay is `accessibilityViewIsModal`; the title reads "Title, step n of N" with the hint "Highlighting …"; the VoiceOver escape (two-finger Z) skips. VoiceOver order is eyebrow, title, body, where, then the buttons (Skip tour, Back, Next in the row; Next, Back, Skip tour when stacked at large text). | **Keep**. |
| A4 | iPhone | After the return to Help, VoiceOver focus is not moved to the tour card that started the run; the Modal's dismissal hands focus back to the screen. | **Keep** (RD-E-83); not verified on a device. |
| A5 | Both | Buttons are 44 pt / 44 px on a phone; at accessibility text sizes the iPhone buttons stack. | **Keep**. |

### Active workout

| # | Client | Finding | Decision |
|---|---|---|---|
| W1 | iPhone | A tour refuses to start while anything is over the tabs, a workout included, and says why. | **Keep** (21k RD-6). |
| W2 | Both | On Today with a workout in progress, the logging step highlights Resume, but the overlay swallows every touch: nothing can be pressed through it. | **Keep**; tested: a run on Today with a workout in progress sends nothing but the tour's own outcome and never opens the workout. |
| W3 | Both | The tour's code calls only its two writes (`/me/tour/outcome`, `/me/tour/offered`, or the two web server actions) and no step lives under a workout route. | **Keep**; pinned by the guard tests on both clients. |

### Consolidation

| # | Finding | Decision |
|---|---|---|
| C1 | What moved shares two steps with other tours (Today, Training resources). Its purpose is different (where things went in 2.0) and it is not listed in Help. | **Keep** all five tours; ids unchanged. |
| C2 | The iPhone intro duplicated the tour card (M3). | **Removed** for manual starts (RD-E-84). |

## Timings (web)

Measured 2026-12-16 with Playwright (Chrome) against staging at `fb907df3` (before) and the E6 PR preview (after), one disposable overload-dev account (`standard` profile, Pro), warm routes, desktop 1280 × 800 and phone 390 × 844. Each tour was started from Help home (What moved from its article) and walked with Next pressed as soon as each card was ready; the median of two runs is shown. "Start" is the tour card's click to the first card being shown with its target; "later steps" is Next to the next card; "Done → Help" is Done to the Help screen being back with its tour card visible. Timestamps are taken in the page (`performance.now()`, checked every frame).

| Tour | Viewport | Start | Later steps, each | Whole tour | Done → Help |
|---|---|---|---|---|---|
| Your first workout | desktop | 1082 → 1108 ms | 1–5 → 1–4 ms | 1093 → 1119 ms | 754 → 501 ms |
| Fix a logged workout | desktop | 58 → 43 ms | 1–784 → 1–681 ms | 743 → 719 ms | 314 → 400 ms |
| Plan your week | desktop | 59 → 53 ms | 1–632 → 2–681 ms | 690 → 665 ms | 392 → 346 ms |
| Share with a friend | desktop | 524 → 468 ms | 2–4 → 1–4 ms | 535 → 478 ms | 307 → 372 ms |
| What moved | desktop | 963 → 930 ms | 2–635 → 1–635 ms | 1724 → 1624 ms | 877 → 720 ms |
| Your first workout | phone | 955 → 921 ms | 1–4 → 1–3 ms | 965 → 930 ms | 338 → 476 ms |
| Fix a logged workout | phone | 703 → 1329 ms | 1–3 → 1–3 ms | 708 → 1334 ms | 390 → 420 ms |
| Plan your week | phone | 705 → 673 ms | 2–3 → 1–3 ms | 714 → 681 ms | 358 → 399 ms |
| Share with a friend | phone | 425 → 472 ms | 1–3 → 1–2 ms | 433 → 478 ms | 399 → 808 ms |
| What moved | phone | 908 → 968 ms | 3–726 → 1–664 ms | 2608 → 2708 ms | 559 → 647 ms |

Skip tour at step 2 of Plan your week ended on `/plan` on staging and on `/you/help` on the preview, at both widths.

What the numbers say: a step on the same page is shown in 1–5 ms on both builds, so the web tours were not slow between cards. The time that remains is the server rendering the next page (Today, History, Plan, You: about 0.4–1.1 s on overload-dev from this Mac), which is the same before and after; the differences in the table are within run-to-run noise (one phone run of Fix a logged workout took 1.9 s to start). On the desktop, a step that points at the sidebar is shown while its page loads (about 50 ms), and the next step waits for the page. Fetching each page's data ahead of time (a full prefetch) was considered and not adopted: every listed tour stays on one page after its first step, so it would help only What moved, and it would keep pages' data cached up to five minutes after the tour. The web's speed work in E6 is therefore the removed loading frame, target lookup on page change and the prefetch of each page's shell; the change a lifter will notice is the return to Help.

## Not verified here

- The iPhone tours on a simulator or a device (the native behaviour is covered by the Jest flow tests on Expo Router's real stack and tab routers, RD-E-85). The owner should replay one tour of each kind on the phone: Plan your week from Help home (stays on Help's stack), Share with a friend from an article (Help is left and reopened), and Settings → Take a tour → any tour (Settings is under Help again afterwards).
