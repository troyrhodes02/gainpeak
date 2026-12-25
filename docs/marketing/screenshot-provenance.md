# Landing-page screenshots — provenance and privacy check

**Pitch:** Overload 2.0 · D — Landing & Integration, PR 3 (spec §9; `docs/pitches/overload-2-0/o2-d-landing-integration/`), re-captured by GainPeak 2.0 · E9 (`docs/pitches/overload-2-0/o2-e-gainpeak/`, RD-E-126).
**Status:** captured **2026-12-17** in the finished GainPeak 2.0 app (GainPeak brand, Round 3 Balanced in the GainPeak palette, pounds). These are **real captures of the staging app**, never mock-ups or generated images. They replace the 2026-12-15 Overload 2.0 D set (Overload brand, Layered), which replaced the 2026-11-04 set (Pitch 20).

## Where they came from

| | |
| --- | --- |
| Environment | The Vercel **preview** deployment `dpl_h8wqxhUn6zbynfhZGtttJrA6i2sP` of the E9 branch `o2-e9-captures` (commit `30edb35f`: staging `90567357`, E0–E8 merged, plus E9's week-strip ring), reached through its branch alias `overload-training-git-o2-e-0f2193-…vercel.app`. Like staging, it runs against the `overload-dev` Supabase project. **Never Production.** The capture script accepts only the staging alias or a non-`main` branch alias, and confirms with `vercel inspect` that the deployment is READY and not Production (RD-D-56). |
| Accounts | Two `overload-dev` demo accounts made by `npm run dev:test-account -- --profile standard --username <handle>` (comp Pro) on the capture day: **Sam Rivera** (`gainpeak_demo_sam`, `o2-e-demo@example.com`), whose screens are captured, and **Jordan Lee** (`gainpeak_demo_jordan`, `o2-e-demo-friend@example.com`), Sam's one friend. Both handles start with `gainpeak`, which signup, a username change and a display name refuse (RD-E-52), so no real account can hold them; the tool writes them through the provisioning module, never through signup. Their names, display names, bio, friendship and Sam's one goal were entered through the app's own screens as each account (`--setup`), never by SQL. The Overload 2.0 D pair (`overload_demo_*`, `o2-d-demo…`) is retired from captures, and the script now refuses a page that shows an `overload_demo_` handle or the old product name (RD-E-123). |
| Capture | `apps/web/scripts/marketing-shots/cli.ts` (Playwright, Chrome, device scale 2, reduced motion, light and dark). Phone 390 × 844 and desktop 1440 × 900, viewport captures. Order on 2026-12-17: `--setup` and the first views, then `history`, then `exercise`, `profile`, `help` and the `workout` (last among those, because starting it changes Today), then `today` and `spotlight`, so they show Upper A in progress as in D (RD-D-114). All from the one deployment, the same afternoon. |
| Files | `apps/web/public/marketing/screens/o2/*.webp` (18 files, WebP quality 90 through `sharp`, no metadata), listed with this provenance in `apps/web/src/lib/marketing/screenshots.ts`. Unit tests check each file's format, size, budget and chunks. |
| Social image | `apps/web/src/app/opengraph-image.png` (1200 × 630), composed by `apps/web/scripts/marketing-shots/og.ts` from the dark tokens, an element capture of the shipped `GainPeakLockup` (the Twin Peak mark derived from `docs/rebrand/gainpeak/source/gainpeak-symbol-master.svg` beside the word in the deployment's own Geist) from the same deployment's `/welcome`, and the 2026-12-17 dark desktop Today capture. The mark is 48 px tall so the wider GainPeak lockup keeps 40 px clear of the screenshot frame (RD-E-125). Alt text: "GainPeak's Today screen from a demo account, beside the GainPeak logo." |

**Not captures:** the landing's three photo bands (GainPeak 2.0 E7, `apps/web/public/landing/band-*.webp`) are AI-generated photographs, decorative and labelled nowhere as the product. Their provenance, derivation and placements are recorded in `docs/rebrand/gainpeak/source/photo-licences.md`.

## The shots

| Shot | Forms | Route and state |
| --- | --- | --- |
| `today` | phone, desktop | `/`: Upper A in progress (Resume workout), week 4 of 6 of Strength Block 2, Thursday 17 the solid today cell. The phone is scrolled so the button sits above the tab bar (RD-D-114) |
| `spotlight` | phone | `/`, scrolled to the Progress Spotlight (Upper A in progress) |
| `exercise` | phone, desktop | `/history/exercises/<Barbell Bench Press - Medium Grip id>` |
| `history` | desktop | `/history/<most recent finished workout id>?from=list`: All workouts (page 1 of 4) beside Lower B, Mon Dec 14 (E5a's archive rows link with `?from=list`) |
| `profile` | phone | `/you` |
| `help` | phone | `/you/help` (signed in) |
| `workout` | phone | `/log/<today's workout id>`: set 1 of Barbell Bench Press - Medium Grip logged at 185 × 8, set 2 open |

Every phone frame is a **web** phone capture; no caption or alt text calls it the iPhone app (RD-D-24, RD-D-59). **No iPhone (native) screenshot is used anywhere** in the landing, the help content or the web app, so none is stale; App Store Connect screenshots are external branding (OQ-E-4) and were not touched (RD-E-127).

## Privacy and quality checklist (done for this capture)

- [x] Only the two demo accounts appear: fictional names, reserved `gainpeak_demo_*` handles, fictional gyms (Northside Strength, Riverside Fitness), and library exercise names and images (free-exercise-db, public domain).
- [x] No email address, user id, Settings screen, URL bar or Vercel toolbar is visible. The script refuses any capture whose text, `alt`, `aria-label`, `title` or document title shows "Staging", "Tester", an email (other than the product's own support address), the password folder, an `overload_demo_` handle or the old product name.
- [x] Every capture shows the GainPeak brand and the Balanced design in the GainPeak palette, with weights in pounds (the default unit).
- [x] Today's greeting names Sam ("Good afternoon, Sam.") before any capture.
- [x] No image carries EXIF, XMP, text or C2PA metadata (`tests/unit/image-metadata.test.ts`).
- [x] Each image was opened and checked by eye in light and dark.
- [ ] **Owner:** check each image (runbook §2 item 4).

## Re-capturing

Run on the day of capture, because the demo story is anchored to the account's own today. Create fresh demo accounts with the next free handles (`gainpeak_demo_sam2` and so on, with fresh `o2-e-demo…@example.com` emails) if the old ones hold a started workout, then run the script with `--setup --execute`, and `og.ts` after it. Each run happens inside `vercel env run -e preview` from a directory linked to the project, with `--linked-dir` naming it. Committed Playwright baselines that show these files (the landing and the design-system gallery) are regenerated by the owner afterwards.
