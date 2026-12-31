/**
 * The reviewer demo-history operator tool (Launch readiness GAIN-380, R-7):
 * create-only on one account through the app's write functions, idempotent,
 * refusing an account with other history, and leaving every other account's
 * rows untouched.
 */
import { addDays, todayIso } from "@overload/shared/plan/calendar";
import {
  executeReviewerSeed,
  inspectReviewerTarget,
  type ReviewerPlan,
} from "../../scripts/operator/reviewer-demo/seed";
import { createTestAccount } from "./support/accounts";
import { getTestPrisma } from "./support/db";
import {
  createActiveTestMesocycle,
  createTestSession,
  createTestSessionExercise,
} from "./support/plan-factories";

async function reviewerLike() {
  const account = await createTestAccount("UTC");
  const userId = account.userId;
  const library = (sourceId: string, equipmentType: "barbell" | "bodyweight") =>
    getTestPrisma().exercise.upsert({
      where: { sourceId },
      create: {
        name: sourceId.replace(/_/g, " "),
        sourceId,
        primaryMuscle: "chest",
        equipmentType,
        isCustom: false,
      },
      update: {},
    });
  const bench = await library("Reviewer_Bench", "barbell");
  const pullup = await library("Reviewer_Pull_up", "bodyweight");
  const today = todayIso("UTC");
  const block = await createActiveTestMesocycle({
    userId,
    startDate: new Date(`${addDays(today, -20)}T00:00:00Z`),
    lengthWeeks: 6,
  });
  // Two sessions on two weekdays that occur in the last 20 days.
  const s1 = await createTestSession(block.id, {
    userId,
    name: "Upper",
    dayOfWeek: 1,
  });
  const s2 = await createTestSession(block.id, {
    userId,
    name: "Lower",
    dayOfWeek: 4,
    position: 1,
  });
  await createTestSessionExercise(s1.id, bench.id, { userId });
  await createTestSessionExercise(s2.id, pullup.id, {
    userId,
    targetRepMin: 5,
    targetRepMax: 10,
  });
  return account;
}

describe("reviewer demo history (GAIN-380)", () => {
  it("creates the planned history once, then reports it as already there", async () => {
    const reviewer = await reviewerLike();
    const other = await reviewerLike();
    const db = getTestPrisma();
    const otherBefore = await db.loggedSet.count({
      where: { userId: other.userId },
    });
    const today = todayIso("UTC");

    const first = await inspectReviewerTarget(reviewer, today);
    expect(first.state).toBe("empty");
    const plan = first as ReviewerPlan;
    expect(plan.workouts.length).toBeGreaterThanOrEqual(5);
    expect(plan.workouts.every((w) => w.scheduledFor < today)).toBe(true);

    const result = await executeReviewerSeed(reviewer, plan);
    expect(result.workouts).toBe(plan.workouts.length);
    expect(result.goal).toBe(true);
    expect(result.gymCreated).toBe(true);
    expect(
      await db.loggedSession.count({
        where: { userId: reviewer.userId, status: "complete" },
      }),
    ).toBe(plan.workouts.length);
    // Bodyweight sets have no weight, never 0.
    expect(
      await db.loggedSet.count({
        where: { userId: reviewer.userId, weightLbs: 0 },
      }),
    ).toBe(0);
    expect(
      await db.loggedSet.count({
        where: { userId: reviewer.userId, weightLbs: null },
      }),
    ).toBeGreaterThan(0);

    // Idempotent: a second look finds exactly this history.
    expect((await inspectReviewerTarget(reviewer, today)).state).toBe("seeded");
    await expect(
      executeReviewerSeed(reviewer, {
        ...(await inspectReviewerTarget(reviewer, today)),
      } as ReviewerPlan),
    ).rejects.toThrow();

    // Nothing of the other account changed.
    expect(await db.loggedSet.count({ where: { userId: other.userId } })).toBe(
      otherBefore,
    );
    expect(
      await db.loggedSession.count({ where: { userId: other.userId } }),
    ).toBe(0);
  });

  it("refuses an account that already has other training history", async () => {
    const reviewer = await reviewerLike();
    const today = todayIso("UTC");
    const plan = (await inspectReviewerTarget(reviewer, today)) as ReviewerPlan;
    // Log one workout differently from the demo plan, through the app.
    const changed: ReviewerPlan = {
      ...plan,
      workouts: [
        {
          ...plan.workouts[0],
          exercises: plan.workouts[0].exercises.map((e) => ({
            ...e,
            sets: e.sets.map((s) => ({ ...s, reps: s.reps + 1 })),
          })),
        },
      ],
      goal: null,
    };
    await executeReviewerSeed(reviewer, changed);
    const again = await inspectReviewerTarget(reviewer, today);
    expect(again.state).toBe("conflict");
  });

  it("refuses an account with no active block", async () => {
    const account = await createTestAccount("UTC");
    const r = await inspectReviewerTarget(account, todayIso("UTC"));
    expect(r.state).toBe("conflict");
  });
});
