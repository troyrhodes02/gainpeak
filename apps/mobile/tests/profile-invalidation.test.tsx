/**
 * Overload 2.0 B (spec §11, RD-B-52): your profile's summary
 * (`["profile-summary"]`: counts, achievements, Highlights, finished workouts
 * per block) is marked by every write that changes it, so You never shows a
 * number from before the write: a logged set or finished workout
 * (`markDerivedStale` through `markTrainingStale` and `invalidateTraining`),
 * a goal reached or archived (`invalidateGoalReads`), a block activated,
 * copied or archived, and a friendship change (`useInvalidateSocial`).
 *
 * The profile's Workouts months (`["profile-month", m]`, RD-B-113) are kept
 * apart from History's `["history-month", m]`: a training write only marks
 * them, and a cardio save neither refetches nor waits on them, while
 * History's calendar keeps its immediate refetch.
 */
import { act, renderHook } from "@testing-library/react-native";
import {
  QueryClient,
  QueryClientProvider,
  QueryObserver,
} from "@tanstack/react-query";
import { invalidateGoalReads } from "../src/api/goals";
import {
  useActivateBlock,
  useArchiveBlock,
  useDuplicateBlock,
} from "../src/api/library";
import { PROFILE_KEYS, useProfileMonths } from "../src/api/profile";
import { useRelationship, useUpdateMySocial } from "../src/api/social";
import {
  invalidateTraining,
  markDerivedStale,
  markTrainingStale,
  TRAINING_KEYS,
  useLogCardio,
} from "../src/api/training";

const mockApi = { request: jest.fn(async () => ({})) };
jest.mock("../src/api/ApiProvider", () => ({ useApi: () => mockApi }));

function freshClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(PROFILE_KEYS.summary, { counts: {} });
  return client;
}
const stale = (client: QueryClient) =>
  client.getQueryState(PROFILE_KEYS.summary)?.isInvalidated ?? false;

/**
 * A mounted screen's read: an active observer on `key` whose fetches are
 * counted. `then` answers every fetch after the first (default: at once).
 */
function observe(
  client: QueryClient,
  key: readonly unknown[],
  then: () => Promise<unknown> = async () => ({ again: true }),
) {
  const fetches = { count: 0 };
  const observer = new QueryObserver(client, {
    queryKey: key,
    queryFn: () => {
      fetches.count += 1;
      return fetches.count === 1 ? Promise.resolve({ first: true }) : then();
    },
  });
  const stop = observer.subscribe(() => {});
  return { fetches, stop };
}

beforeEach(() => jest.clearAllMocks());

it("the summary's key is the literal the write paths name", () => {
  expect(PROFILE_KEYS.summary).toEqual(["profile-summary"]);
});

describe("training writes mark the summary stale without a refetch", () => {
  it.each([
    ["markDerivedStale", (c: QueryClient) => markDerivedStale(c)],
    ["markTrainingStale", (c: QueryClient) => markTrainingStale(c, "w1")],
    ["invalidateTraining", (c: QueryClient) => invalidateTraining(c, "w1")],
  ])("%s", async (_, write) => {
    const client = freshClient();
    // You's summary and a Workouts month are mounted (an observer each), as
    // when You sits under another tab: a write must not refetch them.
    const summary = observe(client, PROFILE_KEYS.summary);
    const month = observe(client, PROFILE_KEYS.month(null));
    await act(async () => {});
    const before = [summary.fetches.count, month.fetches.count];
    expect(stale(client)).toBe(false);
    await write(client);
    expect(stale(client)).toBe(true);
    expect(client.getQueryState(PROFILE_KEYS.month(null))?.isInvalidated).toBe(
      true,
    );
    // Marked only: they re-read when You is shown (its focus hooks).
    await act(async () => {});
    expect([summary.fetches.count, month.fetches.count]).toEqual(before);
    summary.stop();
    month.stop();
  });
});

it.each([
  ["refetching", {}],
  ["marking only", { refetch: false }],
])("goal writes mark it (%s)", async (_, opts) => {
  const client = freshClient();
  await invalidateGoalReads(client, opts);
  expect(stale(client)).toBe(true);
});

function hookWith<T>(client: QueryClient, hook: () => T) {
  return renderHook(hook, {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

describe("block lifecycle writes mark it", () => {
  it("activate", async () => {
    const client = freshClient();
    const { result } = await hookWith(client, useActivateBlock);
    await act(() =>
      result.current.mutateAsync({
        id: "m1",
        key: "k",
        expectedActiveId: null,
        startDate: null,
      }),
    );
    expect(stale(client)).toBe(true);
  });

  it("duplicate", async () => {
    const client = freshClient();
    const { result } = await hookWith(client, useDuplicateBlock);
    await act(() => result.current.mutateAsync({ id: "m1", key: "k" }));
    expect(stale(client)).toBe(true);
  });

  it("archive", async () => {
    const client = freshClient();
    const { result } = await hookWith(client, useArchiveBlock);
    await act(() => result.current.mutateAsync({ id: "m1", key: "k" }));
    expect(stale(client)).toBe(true);
  });
});

describe("social writes mark it (the Friends count)", () => {
  it.each(["accept", "end", "block", "unblock"] as const)(
    "relationship %s",
    async (op) => {
      const client = freshClient();
      const { result } = await hookWith(client, useRelationship);
      await act(() => result.current.mutateAsync({ op, username: "tess" }));
      expect(stale(client)).toBe(true);
    },
  );

  it("your own profile fields", async () => {
    const client = freshClient();
    const { result } = await hookWith(client, useUpdateMySocial);
    await act(() =>
      result.current.mutateAsync({ displayName: "Sam" } as never),
    );
    expect(stale(client)).toBe(true);
  });
});

it("an unrelated read's write leaves it alone", async () => {
  const client = freshClient();
  await client.invalidateQueries({ queryKey: ["plan"] });
  expect(stale(client)).toBe(false);
});

describe("the profile's months stay out of History's refetch (RD-B-113)", () => {
  it("useProfileMonths reads under the profile's own key", async () => {
    const client = freshClient();
    mockApi.request.mockResolvedValueOnce({ month: "2026-12" });
    await hookWith(client, () => useProfileMonths([null]));
    await act(async () => {});
    expect(client.getQueryState(PROFILE_KEYS.month(null))?.data).toEqual({
      month: "2026-12",
    });
    expect(
      client.getQueryState(TRAINING_KEYS.historyMonth(null)),
    ).toBeUndefined();
    expect(mockApi.request).toHaveBeenCalledWith(
      "/history/calendar",
      expect.anything(),
    );
  });

  it("a cardio save refetches History's calendar and waits for it, never the profile's months", async () => {
    const client = freshClient();
    const history = observe(client, TRAINING_KEYS.historyMonth(null));
    // Were the save to refetch the profile's month, it would wait forever.
    const profile = observe(
      client,
      PROFILE_KEYS.month(null),
      () => new Promise(() => {}),
    );
    await act(async () => {});
    const { result } = await hookWith(client, useLogCardio);
    await act(() =>
      result.current.mutateAsync({
        mesocycleId: "m1",
        scheduledFor: "2026-12-10",
        body: { type: "run", minutes: 20 } as never,
      }),
    );
    expect(history.fetches.count).toBe(2);
    expect(profile.fetches.count).toBe(1);
    expect(client.getQueryState(PROFILE_KEYS.month(null))?.isInvalidated).toBe(
      false,
    );
    history.stop();
    profile.stop();
  });

  it("a training write refetches History's mounted calendar at once, and only marks the profile's", async () => {
    const client = freshClient();
    const history = observe(client, TRAINING_KEYS.historyMonth(null));
    const profile = observe(
      client,
      PROFILE_KEYS.month(null),
      () => new Promise(() => {}),
    );
    await act(async () => {});
    await act(() => invalidateTraining(client, "w1"));
    expect(history.fetches.count).toBe(2);
    expect(profile.fetches.count).toBe(1);
    expect(client.getQueryState(PROFILE_KEYS.month(null))?.isInvalidated).toBe(
      true,
    );
    history.stop();
    profile.stop();
  });
});
