/**
 * The curated disallowed-terms list (Launch readiness GAIN-377; spec §6).
 * Slurs and explicit sexual terms only, lowercase, unaccented. Deliberately
 * short: it catches the obvious cases in published profile and share text,
 * and the report queue catches the rest. Words that are ordinary in some
 * contexts are left out on purpose (false positives would block real names,
 * places and gym slang). Reviewed by the owner; change with care and keep the
 * tests in tests/unit/moderation-filter.test.ts green.
 *
 * `TOKEN_TERMS` match a whole word (a trailing "s" or "es" allowed).
 * `EMBEDDED_TERMS` are long and distinctive enough to match inside a run of
 * letters too (usernames have no spaces: "x_slur_x", "slurlover").
 */
export const TOKEN_TERMS: readonly string[] = [
  // racial and ethnic slurs
  "nigger",
  "nigga",
  "chink",
  "gook",
  "spic",
  "wetback",
  "kike",
  "raghead",
  "towelhead",
  "beaner",
  "coon",
  "darkie",
  "jigaboo",
  "porchmonkey",
  "sandnigger",
  // homophobic and transphobic slurs
  "faggot",
  "fag",
  "dyke",
  "tranny",
  "shemale",
  // disability slurs
  "retard",
  "retarded",
  // explicit sexual terms
  "cunt",
  "pussy",
  "cock",
  "dick",
  "blowjob",
  "handjob",
  "cumshot",
  "deepthroat",
  "porn",
  "porno",
  "pornhub",
  "xvideos",
  "onlyfans",
  "hentai",
  "milf",
  "dildo",
  "jizz",
  "rape",
  "rapist",
  "pedo",
  "pedophile",
  "paedophile",
  "childporn",
  "whore",
  "slut",
  // hate symbols and slogans
  "nazi",
  "heilhitler",
  "siegheil",
  "kkk",
  "whitepower",
  "1488",
];

export const EMBEDDED_TERMS: readonly string[] = [
  "nigger",
  "nigga",
  "faggot",
  "wetback",
  "sandnigger",
  "porchmonkey",
  "jigaboo",
  "towelhead",
  "raghead",
  "blowjob",
  "handjob",
  "cumshot",
  "deepthroat",
  "pornhub",
  "xvideos",
  "onlyfans",
  "childporn",
  "pedophile",
  "paedophile",
  "heilhitler",
  "siegheil",
  "whitepower",
];
