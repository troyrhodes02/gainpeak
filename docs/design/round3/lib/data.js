/* Overload 2.0 · Phase 2 Round 1 — the ONE sample data set every concept renders.
   Built from the 21i-combined story (overload-dev) and the Phase 2 brief.
   Sample data only. Note: in the 21i-combined fixture Barbell Bench Press is
   planned in Upper A; the Phase 2 brief places it in Upper B, so these mocks
   add it to Upper B for illustration. All copy strings follow the shipped
   recommendation wording in packages/shared/src/progression/recommendation.ts. */
window.OV = window.OV || {};
OV.data = {
  user: { first: "Sam", initials: "SR", username: "sam.lifts" }, // sample person, not a real account
  now: { weekday: "Monday", date: "December 7", short: "Mon, Dec 7", time: "6:12 PM", greeting: "Good evening, Sam. Upper B is up." },

  plan: {
    name: "Strength Block 2",
    week: 4, weeks: 6, deloadWeek: 6,
    weekLine: "Week 4 of 6",
    deloadLine: "Deload week 6 · starts Mon, Dec 21",
    // one entry per block week; state: done | current | upcoming | deload
    weeksState: [
      { n: 1, state: "done" }, { n: 2, state: "done" }, { n: 3, state: "done" },
      { n: 4, state: "current" }, { n: 5, state: "upcoming" }, { n: 6, state: "deload" },
    ],
  },

  gyms: [
    { name: "Northside Strength", today: true },
    { name: "Harbor Barbell" },
    { name: "Riverside Fitness" },
  ],

  week: [
    { d: "Mon", n: 7, label: "Upper B", state: "today" },
    { d: "Tue", n: 8, label: "Lower B", state: "planned" },
    { d: "Wed", n: 9, label: "Rest", state: "rest" },
    { d: "Thu", n: 10, label: "Upper A", state: "planned" },
    { d: "Fri", n: 11, label: "Lower A", state: "planned" },
    { d: "Sat", n: 12, label: "Rest", state: "rest" },
    { d: "Sun", n: 13, label: "Rest", state: "rest" },
  ],

  today: {
    session: "Upper B",
    gym: "Northside Strength",
    exerciseCount: 4,
    setCount: 12,
    exercises: [
      {
        name: "Barbell Bench Press", short: "Bench Press", muscle: "Chest",
        sets: 3, reps: "6–8", weight: 185,
        call: { kind: "progress", tag: "Progress",
          action: "Try 185 lb today (+5 lb)",
          short: "Try 185 lb (+5)",
          evidence: "8 reps on every set, 2 sessions running at Northside Strength" },
        last: "180 × 8, 8, 8", best: "180 × 8", e1rm: 228,
      },
      {
        name: "Leverage Chest Press", short: "Chest Press", muscle: "Chest",
        sets: 3, reps: "10–12", weight: 130, gymVariable: true,
        call: { kind: "gym", tag: null,
          action: "130 lb at Northside Strength",
          short: "130 lb here",
          evidence: "Machine weight is kept per gym" },
        last: "130 × 12, 11, 11",
      },
      {
        name: "Seated Cable Rows", short: "Cable Row", muscle: "Back",
        sets: 3, reps: "10–12", weight: 120, gymVariable: true,
        call: { kind: "gym", tag: null,
          action: "120 lb at Northside Strength",
          short: "120 lb here",
          evidence: "Cable weight is kept per gym" },
        last: "120 × 12, 12, 11",
      },
      {
        name: "Side Lateral Raise", short: "Lateral Raise", muscle: "Shoulders",
        sets: 3, reps: "12–15", weight: 25,
        call: { kind: "hold", tag: null, // a hold has NO tag and NO colour
          action: "Stay at 25 lb today",
          short: "Stay at 25 lb",
          evidence: "Last time: 15, 14, 13 of 12–15" },
        last: "25 × 15, 14, 13",
      },
    ],
  },

  // Active workout state: Bench Press, set 1 saved, set 2 is the current set.
  workout: {
    session: "Upper B", gym: "Northside Strength", started: "6:04 PM",
    exerciseIndex: 1, exerciseTotal: 4, setsDone: 1, setsTotal: 12,
    exercise: "Barbell Bench Press",
    target: "3 × 6–8",
    sets: [
      { n: 1, weight: 185, reps: 8, state: "saved" },
      { n: 2, weight: 185, reps: 8, state: "current" }, // pre-filled from set 1
      { n: 3, weight: 185, reps: null, state: "upcoming" },
    ],
    previous: "Last time 180 × 8, 8, 8 · Dec 3",
    next: { name: "Leverage Chest Press", detail: "3 × 10–12 · 130 lb here" },
  },

  goals: [
    { lift: "Barbell Bench Press", target: "225 lb × 5", pct: 86, current: "e1RM 228 of 263 lb" },
    { lift: "Leverage Chest Press", target: "180 lb × 10", pct: 75, gym: "Northside Strength", current: "e1RM 182 of 240 lb" },
  ],

  // Bench Press estimated 1RM by session (sample series ending at 180 × 8 = 228).
  e1rm: {
    lift: "Barbell Bench Press",
    points: [
      { d: "Oct 19", v: 210 }, { d: "Oct 26", v: 213 }, { d: "Nov 2", v: 213 }, { d: "Nov 9", v: 217 },
      { d: "Nov 16", v: 220 }, { d: "Nov 23", v: 222 }, { d: "Nov 30", v: 225 }, { d: "Dec 3", v: 228 },
    ],
    best: "180 × 8", e1rm: 228, change: "+18 lb since Oct 19",
  },

  recent: [
    { day: "Fri, Dec 4", session: "Lower A", gym: "Northside Strength", sets: 9 },
    { day: "Thu, Dec 3", session: "Upper A", gym: "Northside Strength", sets: 12 },
    { day: "Tue, Dec 1", session: "Lower B", gym: "Riverside Fitness", sets: 9 },
    { day: "Mon, Nov 30", session: "Upper B", gym: "Northside Strength", sets: 12 },
  ],

  // Round 2: this week's schedule actions on Today (OVE-240), shipped meaning and wording.
  // Nothing changes until the lifter confirms in a dialog; the plan and next week never change.
  schedule: {
    today: { actions: ["Swap day", "Skip workout"] }, // offered for today's own workout
    // Train today is offered on ANOTHER day's preview only when today has no workout.
    // Today has Upper B, so for Thu's Upper A the app shows this note instead:
    trainTodayBlockedNote: "Today already has Upper B. To train Upper A today, swap the two days.",
    dialogs: {
      skip: { title: "Skip Upper B this week?", body: "Upper B on today is marked skipped. It won't come back as a missed workout, and next week is unchanged. A skip can't be undone.", confirm: "Skip workout" },
      swap: { title: "Swap Upper B with…", body: "Pick a day this week. The two days trade places for this week only; your plan and next week are unchanged.", confirm: "Swap days" },
      trainToday: { title: "Train Upper A today?", body: "Upper A moves from Thu, Dec 10 to today, for this week only. Thursday becomes a rest day. Next week is unchanged. Then choose your gym to start.", confirm: "Move to today",
        state: "ALTERNATE STATE, same week: Wednesday, Dec 9 (a rest day), previewing Thursday. Train today is only offered when today has no workout; on Monday the app shows trainTodayBlockedNote instead." },
    },
  },

  // Round 2: the workout's four exercises with their state (exercise 1 is current).
  workoutExercises: [
    { name: "Barbell Bench Press", short: "Bench Press", target: "3 × 6–8", done: 1, total: 3, state: "current", equipment: "barbell" },
    { name: "Leverage Chest Press", short: "Chest Press", target: "3 × 10–12", done: 0, total: 3, state: "upcoming", equipment: "machine", here: "130 lb here" },
    { name: "Seated Cable Rows", short: "Cable Row", target: "3 × 10–12", done: 0, total: 3, state: "upcoming", equipment: "cable", here: "120 lb here" },
    { name: "Side Lateral Raise", short: "Lateral Raise", target: "3 × 12–15", done: 0, total: 3, state: "upcoming", equipment: "dumbbell" },
  ],

  // Round 2 UX PROPOSAL ONLY (not shipped, no engine change): the step the −/+ weight
  // controls use, suggested by equipment and always editable. Direct typing stays.
  // The engine's +5 lb call (PROGRESS_INCREMENT_LBS) and LOAD_STEP_LBS are unchanged.
  increments: {
    proposal: true,
    options: [2.5, 5, 10],
    byEquipment: [
      { equipment: "Barbell", step: 5, why: "2.5 lb plate per side" , alt: "2.5 with fractional plates" },
      { equipment: "Dumbbell", step: 5, why: "Most racks go in 5 lb pairs", alt: "2.5 where the gym has them" },
      { equipment: "Machine / cable", step: 10, why: "Typical stack plate; varies by gym", alt: "5 or 2.5 with an add-on weight" },
      { equipment: "Bodyweight", step: null, why: "Reps only; added load is typed" },
    ],
    current: { exercise: "Barbell Bench Press", step: 5 },
  },

  // Vocabulary the concepts must keep (Phase 1: "should stay familiar").
  nav: {
    iphone: ["Today", "History", "Plan", "Goals", "You"],
    web: ["Today", "History", "Plan", "Goals", "Exercises", "Gyms"],
    icons: { Today: "sun", History: "rotate-ccw-clock", Plan: "calendar-range", Goals: "target", You: "user-round", Exercises: "dumbbell", Gyms: "map-pin" },
  },
};
