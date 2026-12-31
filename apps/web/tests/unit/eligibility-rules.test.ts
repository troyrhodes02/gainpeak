import {
  ageOn,
  checkBirthDate,
  classifyAge,
  composeBirthDate,
} from "@overload/shared/accounts/age";
import {
  enforcementMode,
  gateDecision,
  signupEligibility,
} from "@/lib/accounts/eligibility-gate";
import { hasCapability } from "@overload/shared/contracts/eligibility";

/** Launch readiness (GAIN-376): the pure age rules and the gate table. */
describe("age arithmetic (D-3, R-1)", () => {
  it("counts the birthday on its date", () => {
    const b = { year: 2013, month: 6, day: 15 };
    expect(ageOn(b, "2026-06-14")).toBe(12);
    expect(ageOn(b, "2026-06-15")).toBe(13);
  });
  it("29 February counts on 1 March in a non-leap year", () => {
    const b = { year: 2012, month: 2, day: 29 };
    expect(ageOn(b, "2025-02-28")).toBe(12);
    expect(ageOn(b, "2025-03-01")).toBe(13);
    // In a leap year it is the real date.
    expect(
      ageOn({ year: 2011, month: 2, day: 29 } as never, "2024-02-29"),
    ).toBe(13);
  });
  it("classifies the boundaries", () => {
    expect(classifyAge(12)).toBe("under_13");
    expect(classifyAge(13)).toBe("minor");
    expect(classifyAge(17)).toBe("minor");
    expect(classifyAge(18)).toBe("adult");
  });
  it("refuses impossible, future, too-old and malformed dates without echoing them", () => {
    for (const bad of [
      "2026-02-29",
      "2026-13-01",
      "2027-01-01",
      "1899-12-31",
      "1900-01-01x",
      "1/2/2000",
      19900101,
    ]) {
      const r = checkBirthDate(bad, "2026-12-30");
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).not.toContain(String(bad));
    }
    expect(checkBirthDate("1900-01-01", "2026-12-30").ok).toBe(false); // over 120
    expect(checkBirthDate("", "2026-12-30")).toEqual({
      ok: false,
      message: "Enter your date of birth.",
    });
    expect(checkBirthDate("2013-12-30", "2026-12-30")).toMatchObject({
      ok: true,
      ageClass: "minor",
    });
    expect(checkBirthDate("2013-12-31", "2026-12-30")).toMatchObject({
      ok: true,
      ageClass: "under_13",
    });
  });
  it("composes the three typed fields", () => {
    expect(composeBirthDate("5", "7", "1990")).toBe("1990-05-07");
    expect(composeBirthDate("", "7", "1990")).toBeNull();
    expect(composeBirthDate("5", "7", "90")).toBeNull();
  });
});

describe("enforcement switch and gate table (spec §4)", () => {
  it("only exact values enforce; anything else is off", () => {
    expect(enforcementMode({})).toBe("off");
    expect(
      enforcementMode({ OVERLOAD_ELIGIBILITY_ENFORCEMENT: "current" }),
    ).toBe("current");
    expect(enforcementMode({ OVERLOAD_ELIGIBILITY_ENFORCEMENT: "all" })).toBe(
      "all",
    );
    expect(enforcementMode({ OVERLOAD_ELIGIBILITY_ENFORCEMENT: "ALL" })).toBe(
      "off",
    );
    expect(enforcementMode({ OVERLOAD_ELIGIBILITY_ENFORCEMENT: "on" })).toBe(
      "off",
    );
  });

  const table: [string, string, string, string][] = [
    // state, mode, client, decision
    ["complete", "all", "legacy", "allow"],
    ["under_13", "off", "web", "age_ineligible"],
    ["under_13", "off", "capable", "age_ineligible"],
    ["under_13", "off", "legacy", "upgrade_required"],
    ["required", "off", "web", "allow"],
    ["required", "off", "legacy", "allow"],
    ["required", "current", "web", "eligibility_required"],
    ["required", "current", "capable", "eligibility_required"],
    ["required", "current", "legacy", "allow"],
    ["required", "all", "capable", "eligibility_required"],
    ["required", "all", "legacy", "upgrade_required"],
  ];
  it.each(table)("%s / %s / %s → %s", (state, mode, client, decision) => {
    expect(
      gateDecision({
        state: state as never,
        mode: mode as never,
        client: client as never,
      }),
    ).toBe(decision);
  });

  it("an exempt route is reachable in every state", () => {
    for (const state of ["required", "under_13"] as const) {
      expect(
        gateDecision({ state, mode: "all", client: "legacy", exempt: true }),
      ).toBe("allow");
    }
  });

  it("leaving the header out never answers more permissively than declaring it, except the approved current-mode legacy window", () => {
    const rank = {
      allow: 0,
      eligibility_required: 1,
      age_ineligible: 1,
      upgrade_required: 1,
    };
    for (const state of ["required", "under_13"] as const)
      for (const mode of ["off", "current", "all"] as const) {
        const legacy = rank[gateDecision({ state, mode, client: "legacy" })];
        const capable = rank[gateDecision({ state, mode, client: "capable" })];
        if (state === "required" && mode === "current") continue; // R-4 window (RD-1)
        expect([state, mode, legacy >= capable]).toEqual([state, mode, true]);
      }
  });

  it("legacy signups are refused while enforcement is on (RD-2)", () => {
    expect(signupEligibility("legacy", "off")).toBe("skip");
    expect(signupEligibility("legacy", "current")).toBe("upgrade_required");
    expect(signupEligibility("legacy", "all")).toBe("upgrade_required");
    expect(signupEligibility("capable", "off")).toBe("required");
    expect(signupEligibility("web", "off")).toBe("required");
  });

  it("parses the capability header strictly", () => {
    expect(hasCapability("eligibility-v1", "eligibility-v1")).toBe(true);
    expect(hasCapability("units, Eligibility-V1 ", "eligibility-v1")).toBe(
      true,
    );
    expect(hasCapability("eligibility-v10", "eligibility-v1")).toBe(false);
    expect(hasCapability(null, "eligibility-v1")).toBe(false);
    expect(hasCapability("x".repeat(300), "eligibility-v1")).toBe(false);
  });
});
