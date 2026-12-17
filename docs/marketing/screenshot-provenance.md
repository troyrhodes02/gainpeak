# Landing-page screenshots — provenance and privacy check

**Pitch:** Overload 2.0 · D — Landing & Integration, PR 3 (spec §9; `docs/pitches/overload-2-0/o2-d-landing-integration/`).
**Status:** captured 2026-12-15. These are **real captures of the staging app**, never mock-ups or generated images. They replace the 2026-11-04 set (Pitch 20), whose PNGs were deleted in PR 3 because they showed the retired UI.

## Where they came from

| | |
| --- | --- |
| Environment | The **staging** Vercel deployment `dpl_GryEFogh23kNngKwiC8PeXC1XpNa` (staging commit `6e8492d0`), reached through the staging branch alias. It runs against the `overload-dev` Supabase project. **Never Production.** The capture script accepts only the staging alias or a non-`main` branch alias, and confirms with `vercel inspect` that the deployment is READY and not Production (RD-D-56). |
| Accounts | Two `overload-dev` demo accounts made by `npm run dev:test-account` (profile `standard`, comp Pro) on the capture day: **Sam Rivera** (`overload_demo_sam`), whose screens are captured, and **Jordan Lee** (`overload_demo_jordan`), Sam's one friend. Both handles start with `overload`, which signup and a username change refuse, so no real account can hold them (RD-D-52). Their names, display names, bio, friendship and Sam's one goal were entered through the app's own screens as each account (`--setup`), never by SQL. |
| Capture | `apps/web/scripts/marketing-shots/cli.ts` (Playwright, Chrome, device scale 2, reduced motion, light and dark). Phone 390 × 844 and desktop 1440 × 900, viewport captures. The workout is captured last, because starting it changes Today. After review, `today` and `spotlight` were retaken the same day from the same deployment, so they show Upper A in progress (RD-D-114). |
| Files | `apps/web/public/marketing/screens/o2/*.webp` (18 files, WebP quality 90 through `sharp`, no metadata), listed with this provenance in `apps/web/src/lib/marketing/screenshots.ts`. Unit tests check each file's format, size, budget and chunks. |
| Social image | `apps/web/src/app/opengraph-image.png`, composed by `apps/web/scripts/marketing-shots/og.ts` from the dark tokens, an element capture of the shipped `OverloadLockup` and the dark desktop Today capture. |

**Not captures:** the landing's three photo bands (GainPeak 2.0 E7, `apps/web/public/landing/band-*.webp`) are AI-generated photographs, decorative and labelled nowhere as the product. Their provenance, derivation and placements are recorded in `docs/rebrand/gainpeak/source/photo-licences.md`.

## The shots

| Shot | Forms | Route and state |
| --- | --- | --- |
| `today` | phone, desktop | `/`: Upper A in progress (Resume workout), week 4 of 6 of Strength Block 2. The phone is scrolled so the button sits above the tab bar (RD-D-114) |
| `spotlight` | phone | `/`, scrolled to the Progress Spotlight (Upper A in progress) |
| `exercise` | phone, desktop | `/history/exercises/<Barbell Bench Press id>` |
| `history` | desktop | `/history/<most recent finished workout id>` |
| `profile` | phone | `/you` |
| `help` | phone | `/you/help` (signed in) |
| `workout` | phone | `/log/<today's workout id>`: set 1 of Barbell Bench Press logged at 185 × 8, set 2 open |

Every phone frame is a **web** phone capture; no caption or alt text calls it the iPhone app (RD-D-24, RD-D-59).

## Privacy and quality checklist (done for this capture)

- [x] Only the two demo accounts appear: fictional names, reserved handles, fictional gyms (Northside Strength, Riverside Fitness), and library exercise names and images (free-exercise-db, public domain).
- [x] No email address, user id, Settings screen, URL bar or Vercel toolbar is visible. The script refuses any capture whose text, `alt`, `aria-label`, `title` or document title shows "Staging", "Tester", an email (other than Overload's own support address) or the password folder.
- [x] Today's greeting reads "Good morning, Sam." before any capture.
- [x] No image carries EXIF, XMP, text or C2PA metadata (`tests/unit/image-metadata.test.ts`).
- [x] Each image was opened and checked by eye in light and dark.
- [ ] **Owner:** check each image (runbook §2 item 4).

## Re-capturing

Run on the day of capture, because the demo story is anchored to the account's own today. Create fresh demo accounts with the next free handles (`overload_demo_sam2` and so on) if the old ones hold a started workout, then run the script with `--setup --execute`, and `og.ts` after it.
