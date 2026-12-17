jest.mock("@/lib/auth", () => ({
  requireUser: jest.fn(),
  getAuthUser: jest.fn(),
  currentUser: jest.fn(),
}));
jest.mock("@/lib/data/account-db", () => ({ createAccountClient: jest.fn() }));
jest.mock("next/navigation", () => ({ redirect: jest.fn() }));

import { createAccountClient } from "@/lib/data/account-db";
import { resolveAccount, resolveAccountState } from "@/lib/data/account";
import { weightViewOf } from "@/lib/units/view";
import { LEGACY_WEIGHT_VIEW } from "@overload/shared/units/view";

/**
 * Weight Units (A4c §11.2; GainPeak RD-E-97): which resolutions read a
 * unit-aware view. The web's request resolution reads the account's
 * preference with the unit fields; `resolveAccount` (operator-style callers)
 * reads the legacy view whatever the preference.
 */

const USER = "44444444-4444-4444-8444-444444444444";
const findUnique = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (createAccountClient as jest.Mock).mockReturnValue({
    profile: { findUnique, create: jest.fn() },
  });
  findUnique.mockResolvedValue({
    timeZone: "UTC",
    weightUnit: "kg",
    status: "active",
    lastActiveOn: null,
  });
});

it("the request resolution reads the preference with the unit fields", async () => {
  const { account } = await resolveAccountState(USER);
  expect(weightViewOf(account)).toEqual({ unit: "kg", byUnit: true });
});

it("resolveAccount reads the legacy view, whatever the preference", async () => {
  const account = await resolveAccount(USER);
  expect(account.weightUnit).toBe("kg");
  expect("weightView" in account).toBe(false);
  expect(weightViewOf(account)).toBe(LEGACY_WEIGHT_VIEW);
});
