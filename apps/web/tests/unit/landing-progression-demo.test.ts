/**
 * GainPeak 2.0 phase F, F3: LANDING-02, the landing's progression demo
 * (design.md §5; spec RD-F-36 to RD-F-38). Its verdicts are the real
 * engine's, worded by the one recommendation builder, on labelled sample
 * data; and the design-system gallery's gate, which the F2 previews shared.
 */
import { STALL_WINDOW_SESSIONS } from "@overload/shared/progression/config";
import { evaluateReactiveDecision } from "@overload/shared/progression/engine";
import { previewRoutesAllowed } from "@/lib/env/preview-routes";
import {
  DEMO_LABEL,
  DEMO_SAMPLES,
  buildProgressionDemo,
  evaluateSample,
  samplePerformances,
} from "@/lib/marketing/progression-demo";

describe("LANDING-02: the demo's verdicts are the real engine's (brief §5; F3 RD-F-36)", () => {
  const demo = buildProgressionDemo();
  const byId = Object.fromEntries(demo.scenarios.map((s) => [s.id, s]));

  it("is labelled as sample data, with the landing's Free/Pro words", () => {
    expect(demo.label).toBe(DEMO_LABEL);
    expect(DEMO_LABEL).toBe("Example — sample numbers, not your data");
    expect(demo.planNote).toBe("Logging is free. The call is Pro.");
    expect(demo.exercise).toBe("Barbell Bench Press");
    expect(demo.prescription).toBe("3 sets · 6–8 reps");
  });

  it("Progress: two sessions at the top, e1RM rising → try 5 lb more", () => {
    const p = byId.progress;
    expect(p.state).toBe("progress");
    expect(p.tag).toBe("progress");
    expect(p.recommendation.action).toBe("Try 190 lb next time (+5 lb)");
    expect(p.recommendation.evidence).toBe(
      "8 reps on every set, 2 sessions running",
    );
  });

  it("Hold: at the top only last time → stay, with no tag", () => {
    const h = byId.hold;
    expect(h.state).toBe("hold");
    expect(h.tag).toBeNull();
    expect(h.recommendation.action).toBe("Stay at 185 lb next time");
    expect(h.recommendation.evidence).toBe(
      "8 on every set last time; progress needs 2 sessions running",
    );
  });

  it("Deload: a set below the minimum twice running → lower, no amount", () => {
    const d = byId.deload;
    expect(d.state).toBe("deload");
    expect(d.tag).toBe("deload");
    expect(d.recommendation.action).toBe("Lower the weight next time");
    expect(d.recommendation.evidence).toBe(
      "A set below 6 reps, 2 sessions running",
    );
  });

  it("the picker's hints say what the sample shows, in the engine's terms", () => {
    expect(demo.scenarios.map((s) => [s.label, s.hint])).toEqual([
      ["Progress", "All sets at the top, twice"],
      ["Hold", "At the top last time only"],
      ["Deload", "A set below the range, twice"],
    ]);
    // Hold: the engine read the top once (last time), not twice.
    expect(
      evaluateSample(DEMO_SAMPLES.hold.sessions).decision.evidence.kind,
    ).toBe("hold_top_once");
  });

  it("every state equals the engine's own call on the same sample", () => {
    for (const s of demo.scenarios) {
      const perfs = samplePerformances(DEMO_SAMPLES[s.id].sessions);
      expect(evaluateReactiveDecision(perfs).state).toBe(s.state);
    }
  });

  it("the verdict follows the data: one 7 in the last Progress session holds instead", () => {
    const changed = DEMO_SAMPLES.progress.sessions.map((x, i, all) =>
      i === all.length - 1 ? { ...x, reps: [8, 8, 7] } : x,
    );
    const { decision, recommendation } = evaluateSample(changed);
    expect(decision.state).toBe("hold");
    expect(recommendation?.action).toBe("Stay at 185 lb next time");
  });

  it("marks the two sessions the rule reads, and each rep against 6–8", () => {
    for (const s of demo.scenarios) {
      expect(s.sessions.slice(1).map((x) => x.readBy)).toEqual([
        "call",
        "call",
      ]);
      expect(s.sessions.at(-1)?.label).toBe("Last time");
    }
    expect(byId.deload.sessions[2].reps.map((r) => r.mark)).toEqual([
      null,
      "below",
      "below",
    ]);
    expect(byId.progress.sessions[2].reps.every((r) => r.mark === "top")).toBe(
      true,
    );
  });

  it("shows every session the verdict read: Progress also depends on the e1RM trend check over Week 1", () => {
    // The Progress call stands only because the e1RM rose across the last
    // STALL_WINDOW_SESSIONS (Week 1 at 180 lb), so Week 1 is marked as read
    // by the trend check and a visible sentence says so.
    expect(STALL_WINDOW_SESSIONS).toBe(3);
    expect(byId.progress.sessions[0].readBy).toBe("trend");
    expect(byId.progress.trendNote).toBe(
      "The trend check also reads Week 1: the estimated one-rep max rose across the last 3 sessions, so this is not a stall.",
    );
    // A hold or a deload never reaches the stall gate: Week 1 is unread.
    for (const id of ["hold", "deload"] as const) {
      expect(byId[id].sessions[0].readBy).toBeNull();
      expect(byId[id].trendNote).toBeNull();
    }
    // Proof the trend matters: with Week 1 at 185 lb the e1RM is flat across
    // the window, and the same two top sessions are flagged as a stall.
    const flat = evaluateSample([
      { weightLbs: 185, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 8, 8] },
      { weightLbs: 185, reps: [8, 8, 8] },
    ]);
    expect(flat.decision.state).toBe("stalled");
  });

  it("announces the scenario, its action, its reason and the trend check", () => {
    expect(byId.progress.announcement).toBe(
      "Example: Progress. Try 190 lb next time (+5 lb). Why: 8 reps on every set, 2 sessions running. The trend check also reads Week 1: the estimated one-rep max rose across the last 3 sessions, so this is not a stall.",
    );
    expect(byId.hold.announcement).toBe(
      `Example: Hold. Stay at 185 lb next time. Why: ${byId.hold.recommendation.evidence}.`,
    );
  });
});

describe("the design-system gallery's gate: never on Production", () => {
  it.each([
    [{ VERCEL: "1", VERCEL_ENV: "production" }, false],
    [{ VERCEL: "1" }, false],
    [{ VERCEL: "1", VERCEL_ENV: "preview" }, true],
    [{}, true],
  ])("%j → %s", (vars, allowed) => {
    expect(previewRoutesAllowed(vars)).toBe(allowed);
  });
});
