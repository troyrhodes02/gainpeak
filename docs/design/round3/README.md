# Overload 2.0 · Round 3 · Signature Night Refined · A Balanced

DESIGN PREVIEW ONLY. Not an approved design system and not the shipped app.
Map it onto the app's real tokens and components. Do not copy the preview HTML/CSS.

Direction: Round 2 E1 "Signature Night Refined", variation A Balanced (the reference variation).
B Airy and C Layered differ only in spacing, surfaces and type, so they are not included.

## Required changes in this round
1. Strength Block + week card (from Round 1 Soft Glass) sits directly under the greeting on Today.
2. The current set expands into an inline editor inside the exercise card. No bottom dock.
3. "Correct" uses a pencil icon.
4. Round 1 Glass Performance's mark + date row stays at the top of Today.
5. Today order: brand/date row, greeting, Strength Block, workout card, goals and progress, recent.

## Files
- concepts/r3.js : source of truth for A Balanced (look for the `r3a` entry): layout, spacing, surfaces, type
- lib/data.js    : sample data used in the mock-ups
- lib/icons.js   : icon set (pencil, swap, didn't-do, add, etc.)
- lib/harness.js, lib/base.css : preview scaffolding only, for context
- shots/         : rendered A Balanced boards, light and dark
    r3a-today-*       Today screen
    r3a-workout-*     Active workout, inline set editor
    r3a-workoutKb-*   Same with the number pad open (field selected, "Type a weight")
