/**
 * GAIN-373: the admin "send reset email" sends the same recovery email as
 * "Forgot password", so its link must return to /auth/confirm/recovery (the
 * recovery intent in the path), never the bare /auth/confirm.
 */
jest.mock("@/lib/db", () => ({ prisma: {} }));
jest.mock("next/headers", () => ({
  headers: jest.fn(
    async () =>
      new Headers({
        "x-forwarded-host": "gainpeak-git-staging-x.vercel.app",
        "x-forwarded-proto": "https",
      }),
  ),
}));
const resetPasswordForEmail = jest.fn(async () => ({ error: null }));
jest.mock("@/lib/supabase/server", () => ({
  createServerSupabase: jest.fn(async () => ({
    auth: { resetPasswordForEmail },
  })),
}));

import { defaultSendRecoveryEmail } from "@/lib/data/admin/reset-email";

it("the admin reset email's link returns to this deployment's /auth/confirm/recovery", async () => {
  await defaultSendRecoveryEmail("lifter@example.com");
  expect(resetPasswordForEmail).toHaveBeenCalledWith("lifter@example.com", {
    redirectTo:
      "https://gainpeak-git-staging-x.vercel.app/auth/confirm/recovery",
  });
});

it("a refused send throws so the action reports the failure", async () => {
  resetPasswordForEmail.mockResolvedValueOnce({
    error: { code: "over_email_send_rate_limit" },
  } as never);
  await expect(defaultSendRecoveryEmail("lifter@example.com")).rejects.toThrow(
    /admin reset email not sent/,
  );
});
