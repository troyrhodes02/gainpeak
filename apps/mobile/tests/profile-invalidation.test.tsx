/**
 * Overload 2.0 B (spec §11, RD-B-52): your profile's summary
 * (`["profile-summary"]`: counts, achievements, Highlights, finished workouts
 * per block) is marked by every write that changes it, so You never shows a
 * number from before the write: a logged set or finished workout
 * (`markDerivedStale` through `markTrainingStale` and `invalidateTraining`),
 * a goal reached or archived (`invalidateGoalReads`), a block activated,
 * copied or archived, and a friendship change (`useInvalidateSocial`).
 */
import { act, renderHook } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { invalidateGoalReads } from "../src/api/goals";
import {
  useActivateBlock,
  useArchiveBlock,
  useDuplicateBlock,
} from "../src/api/library";
import { PROFILE_KEYS } from "../src/api/profile";
import { useRelationship, useUpdateMySocial } from "../src/api/social";
import {
  invalidateTraining,
  markDerivedStale,
  markTrainingStale,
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
    expect(stale(client)).toBe(false);
    await write(client);
    expect(stale(client)).toBe(true);
    // Marked only: nothing reads while You is not in view.
    expect(mockApi.request).not.toHaveBeenCalled();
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
