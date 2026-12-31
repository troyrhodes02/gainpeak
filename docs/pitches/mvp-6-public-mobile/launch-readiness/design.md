# Launch readiness: design (GAIN-104, 376, 377, 378, 379)

**Client scope:** web and iOS for everything a lifter sees. Admin is web-only.
**Gating capability:** Free. Safety and legal features are never Pro.
**Owner approvals:** 2026-12-30 (R-1 to R-11, migrations `a0` and `a1` on `gainpeak-dev`). The binding behavior is in `migration-proposal.md`; this document covers screens and words.
**Visual system:** Balanced (`gainpeak-design-system`). Every screen here reuses existing primitives:
- AuthCard for the gate screens;
- the sign-up form fields;
- Dialog/Sheet;
- the grouped Settings list;
- the admin table and detail pattern of the feedback queue;
- the privacy page frame for `/terms`.

No new component kind, icon outside the map, or color.

## 1. Date of birth (sign-up and the gate)

- **Fields:** three empty numeric fields in a row: Month (`MM`), Day (`DD`), Year (`YYYY`).
  - Web: `inputMode="numeric"`, `autoComplete="bday-month|bday-day|bday-year"`.
  - iOS: number pad.
  - No default, no picker that starts at an eligible year, no preselected value. This is the neutral age screen.
- **Label:** "Date of birth".
- **Help:** "Used once to check you're 13 or older. GainPeak doesn't keep it."
- **Client checks**, for quick feedback only; the server decides:
  - "Enter your date of birth." when the date is incomplete;
  - "Enter a real date." when it is impossible, in the future, or before 1900.
- **When the date is a minor's (13 to 17 on today's date)**, one checkbox appears below: **"My parent or guardian has given me permission to use GainPeak."** It is required to continue. The server re-checks it.

## 2. Terms and Privacy acknowledgements

These are two separate checkboxes, never ticked in advance:

- "I agree to the **Terms of Service**."
- "I've read the **Privacy Policy**."

The links open the page in a new tab on the web and in the in-app browser on iOS (the same `openBrowserAsync` path the Privacy link uses).

If either is missing, the server answers with a field error: "Agree to the Terms of Service to continue." or "Confirm you've read the Privacy Policy to continue."

## 3. Sign-up (web `/signup`, iOS Create account)

- **Order:** names, username, email, password, confirm, then **Date of birth**, then the guardian line when it applies, then the two acknowledgements, then the bot challenge, then **Create account**.
- **Under 13** (the server's answer `age_ineligible`): the form is replaced by one plain card.
  - Title: **"You can't create an account"**.
  - Body: "GainPeak is for people 13 and older."
  - One action: **Back to sign in**. No retry link.
  - On the web the refusal is remembered for the browser session (`sessionStorage`), so reloading or going back shows the same card. On iOS it is held for the life of the screen.
  - This is a nudge, not the control. The server refuses every under-13 date, counts it against the `age_check` throttle, and creates nothing.
- **An old iPhone build** that can't send a date of birth gets 426 while enforcement is on. Every existing build already shows its **Update required** screen for that (no new UI).

## 4. The gate for existing accounts

**Web `/eligibility`, and an iOS full-screen gate in the root gate machine.**

- **Title:**
  - **"Before you continue"** when a date of birth is needed;
  - **"We've updated our Terms"** when only a newer Terms or Privacy version needs accepting (a future material change; no date of birth).
- **Body:** "GainPeak asks everyone to confirm their age and agree to its Terms of Service." Then the fields from §1 and §2 that this account still needs.
- **Primary button:** **Continue**.
- **Below it, quiet links:** Help · Download your data · Delete account · Sign out.

  There's no close or back control, and the web gate isn't inside the app navigation. On iOS it replaces the tabs, like the suspended gate.
- **Errors:** inline, with the same words as sign-up.
- Finishing on either client finishes on both: the state is the account's, read from `/me` and from `requireAccount()`.

## 5. Account unavailable (an account recorded as under 13)

**Web `/eligibility/unavailable`; an iOS gate.** AuthCard:

- Title: **"This account isn't available"**.
- Body: "GainPeak is for people 13 and older, so this account can't be used. Nothing has been deleted. If this is a mistake, email support@gainpeak.app."
- Actions: **Delete your account** (the existing password-confirmed flow), **Contact support** (`mailto:`), and **Sign out**.
- There is no export button: support handles a request from a parent or guardian.

## 6. Report (web and iOS)

**Entry points**, each a plain "Report" item using the `flag` icon from the icon map:

- the "…" menu on a person's profile (web dropdown, iOS action sheet), placed after Block and before Cancel;
- a received invitation (the invitation page's "…" or footer link);
- an opened share link (`/share/[code]` footer link "Report this", and the iOS shared-workout screen's "…").

**Report dialog.** Web: a Dialog, which becomes a bottom sheet under 640 px. iOS: a form sheet.

- **Title:**
  - "Report @username" (profile, invitation);
  - "Report this shared workout" (share link).
- **Reasons** (a single-choice list; one is required):
  - Harassment or bullying
  - Hate or discrimination
  - Sexual content
  - Pretending to be someone else
  - Spam or scams
  - Something else
- **Optional field:** "Anything else we should know?", up to 500 characters, with a counter after 400.
- **Footnote:** "They won't be told who reported them. We aim to review reports within 24 hours."
- **Buttons:** Cancel and **Send report**. The primary is disabled until a reason is chosen.
- **After sending:**
  - "Thanks. We'll review it."
  - The person still isn't blocked: **Block @username** is offered as a secondary action, reusing the existing block confirmation.
  - Done.
- **Errors:**
  - rate limited: "You've sent a lot of reports. Try again later.";
  - target gone: "This isn't available anymore." The report isn't saved.
- **A repeated report** of the same thing while the first is open shows the same success answer.

## 7. Admin: Reports (web-only, `/admin/reports`)

- **Placement:** beside Feedback in the admin navigation, with the open count.
- **List:** tabs Open / Actioned / Dismissed. Each row shows when, what (Profile / Invitation / Share link), the reported @username, the reason, and the reporter's @username, oldest open first.
- **Detail page:**
  - **What was reported.** The snapshot copied at report time: the display name and bio, or the shared title and item names. These are words the reported person published, never training numbers.
  - The reporter's note.
  - The current state of the target.
  - The resolution history.
- **Actions.** Each confirms by naming the account and is audited.
  - **Clear display name** and **Clear bio** (profile reports);
  - **Revoke share link** (share-link reports);
  - **Withdraw invitation** (invitation reports);
  - **Suspend account**, which links to the existing account action;
  - **Resolve**, with a required one-line note: **Actioned** or **Dismissed**.

## 8. Training-safety line (GAIN-379)

- **Wording:** one muted line: "Calls and suggested weights are estimates from your log, not medical advice. Lift only what you can do safely today." It is followed by a "Learn more" link to the help article `how-calls-work`.
- **Where it appears:**
  - the web "why" popover of a call (workout and exercise history "Next time");
  - the iOS call-reason sheet;
  - once on the workout summary's next-time list.
- **Where it never appears:** on set rows, during set entry, or as a banner. It can't be dismissed, and it is quiet enough not to need to be.

## 9. `/terms` (GAIN-104)

- **Frame:** the privacy page frame: title, "Last updated", contents list, numbered sections, and a contact line at the end.
- **Text:** `terms-of-service.md`, with the † markers resolved, because the features exist.
- **Links:**
  - the marketing footer, beside Privacy;
  - sign-up and the gate (§2);
  - web Settings, as a "Terms of Service" row beside Privacy Policy;
  - iOS Settings, as a row beside Privacy Policy;
  - the Help center's legal destination;
  - the Privacy Policy's own text (D-13).
- **Indexing:** in the sitemap and the public paths.

## Accessibility

- **Labels:**
  - the three date fields are one `fieldset` with the legend "Date of birth";
  - every field has its own label: visually "MM / DD / YYYY", with accessible names "Month", "Day", "Year";
  - each checkbox's label is clickable and includes the link text.
- **Feedback:**
  - errors use `role="alert"`, and focus moves to the first problem, as sign-up does today;
  - on iOS, the guardian line announces itself when it appears.
- **Dialog:** the report dialog traps focus and returns it to the "…" button.
