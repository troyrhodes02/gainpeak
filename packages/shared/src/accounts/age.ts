/**
 * Age eligibility rules (Launch readiness GAIN-376; owner decisions D-3, R-1).
 * Pure functions only: no clock, no I/O, never logs. The server decides with
 * them; a client uses them only for quick feedback (showing the guardian line).
 *
 * A date of birth is a transient input. Nothing here stores, formats for a
 * log, or echoes one, and callers must not either.
 */

export const MINIMUM_AGE = 13;
export const ADULT_AGE = 18;
export const EARLIEST_BIRTH_YEAR = 1900;
export const MAXIMUM_AGE = 120;

export type AgeClass = "adult" | "minor" | "under_13";
export type BirthDate = { year: number; month: number; day: number };

export const BIRTH_DATE_MISSING = "Enter your date of birth.";
export const BIRTH_DATE_INVALID = "Enter a real date.";
export const GUARDIAN_REQUIRED =
  "Confirm that your parent or guardian has given permission.";
export const TERMS_REQUIRED = "Agree to the Terms of Service to continue.";
export const PRIVACY_REQUIRED =
  "Confirm you've read the Privacy Policy to continue.";
export const AGE_INELIGIBLE = "GainPeak is for people 13 and older.";
export const BIRTH_DATE_HELP =
  "Used once to check you're 13 or older. GainPeak doesn't keep it.";
export const GUARDIAN_LABEL =
  "My parent or guardian has given me permission to use GainPeak.";

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  return [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][month - 1];
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseIso(value: string): BirthDate | null {
  const m = ISO.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

/**
 * Completed years between `birth` and `today` ("YYYY-MM-DD", the account's
 * own calendar day). The birthday counts on its date; a 29 February birthday
 * counts on 1 March in a non-leap year (R-1: the later, cautious date).
 */
export function ageOn(birth: BirthDate, today: string): number {
  const t = parseIso(today);
  if (!t) throw new Error("ageOn: today must be YYYY-MM-DD");
  let { month, day } = birth;
  if (month === 2 && day === 29 && !isLeapYear(t.year)) {
    month = 3;
    day = 1;
  }
  const hadBirthday = t.month > month || (t.month === month && t.day >= day);
  return t.year - birth.year - (hadBirthday ? 0 : 1);
}

export function classifyAge(age: number): AgeClass {
  if (age < MINIMUM_AGE) return "under_13";
  if (age < ADULT_AGE) return "minor";
  return "adult";
}

export type BirthDateResult =
  | { ok: true; birth: BirthDate; ageClass: AgeClass }
  | { ok: false; message: string };

/**
 * A submitted date of birth ("YYYY-MM-DD") checked against `today`: a real
 * calendar date, year 1900 or later, not after today, and at most 120 years
 * ago. The message never contains the value.
 */
export function checkBirthDate(raw: unknown, today: string): BirthDateResult {
  if (raw === undefined || raw === null || raw === "") {
    return { ok: false, message: BIRTH_DATE_MISSING };
  }
  if (typeof raw !== "string")
    return { ok: false, message: BIRTH_DATE_INVALID };
  const birth = parseIso(raw.trim());
  const t = parseIso(today);
  if (!birth || !t || birth.year < EARLIEST_BIRTH_YEAR) {
    return { ok: false, message: BIRTH_DATE_INVALID };
  }
  const after =
    birth.year > t.year ||
    (birth.year === t.year &&
      (birth.month > t.month ||
        (birth.month === t.month && birth.day > t.day)));
  if (after) return { ok: false, message: BIRTH_DATE_INVALID };
  const age = ageOn(birth, today);
  if (age > MAXIMUM_AGE) return { ok: false, message: BIRTH_DATE_INVALID };
  return { ok: true, birth, ageClass: classifyAge(age) };
}

/**
 * The three form fields (month, day, year, as typed) as "YYYY-MM-DD", or null
 * while any is empty or not a number. Range checks are checkBirthDate's.
 */
export function composeBirthDate(
  month: string,
  day: string,
  year: string,
): string | null {
  const m = month.trim();
  const d = day.trim();
  const y = year.trim();
  if (!/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(d) || !/^\d{4}$/.test(y)) {
    return null;
  }
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}
