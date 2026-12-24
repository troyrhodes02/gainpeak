/**
 * Where Supabase auth email links return (21d staging QA: a native password
 * reset link opened the landing page, because no redirectTo was sent).
 */
jest.mock("next/headers", () => ({
  headers: jest.fn(async () => {
    throw new Error("outside a request");
  }),
}));

import {
  authConfirmUrl,
  isAllowedRedirectHost,
  requestAuthConfirmUrl,
} from "@/lib/accounts/auth-redirect";
import { isAllowedRedirectHost as reexported } from "@/lib/accounts/verification";

const env = { NEXT_PUBLIC_APP_URL: "https://overloadtraining.app" };
const h = (entries: Record<string, string>) => new Headers(entries);

describe("authConfirmUrl", () => {
  it("returns /auth/confirm/<intent> on the staging deployment the request reached", () => {
    expect(
      authConfirmUrl(
        h({
          "x-forwarded-host": "overload-training-git-staging-x.vercel.app",
          "x-forwarded-proto": "https",
        }),
        "recovery",
        env,
      ),
    ).toBe(
      "https://overload-training-git-staging-x.vercel.app/auth/confirm/recovery",
    );
  });

  it("uses the configured production host", () => {
    expect(
      authConfirmUrl(h({ host: "overloadtraining.app" }), "verify", env),
    ).toBe("https://overloadtraining.app/auth/confirm/verify");
  });

  it("uses http for localhost", () => {
    expect(authConfirmUrl(h({ host: "localhost:3000" }), "verify", env)).toBe(
      "http://localhost:3000/auth/confirm/verify",
    );
  });

  it("takes the first of a comma-separated forwarded host", () => {
    expect(
      authConfirmUrl(
        h({ "x-forwarded-host": "a.vercel.app, evil.com" }),
        "recovery",
        env,
      ),
    ).toBe("https://a.vercel.app/auth/confirm/recovery");
  });

  it("never points a link at an unknown host: it falls back to the app URL", () => {
    for (const host of ["evil.com", "overloadtraining.app.evil.com", ""]) {
      expect(authConfirmUrl(h({ host }), "recovery", env)).toBe(
        "https://overloadtraining.app/auth/confirm/recovery",
      );
    }
    expect(authConfirmUrl(null, "verify", env)).toBe(
      "https://overloadtraining.app/auth/confirm/verify",
    );
  });

  it("ignores a forged protocol", () => {
    expect(
      authConfirmUrl(
        h({ host: "a.vercel.app", "x-forwarded-proto": "javascript" }),
        "verify",
        env,
      ),
    ).toBe("https://a.vercel.app/auth/confirm/verify");
  });

  it("always ends at /auth/confirm/<intent>, never the bare site root", () => {
    expect(authConfirmUrl(null, "verify", {})).toBe(
      "http://localhost:3000/auth/confirm/verify",
    );
    expect(authConfirmUrl(null, "recovery", {})).toBe(
      "http://localhost:3000/auth/confirm/recovery",
    );
  });

  it("the NEXT_PUBLIC_APP_URL fallback carries the intent too (trailing slash trimmed)", () => {
    const withSlash = { NEXT_PUBLIC_APP_URL: "https://staging.gainpeak.app/" };
    expect(authConfirmUrl(null, "verify", withSlash)).toBe(
      "https://staging.gainpeak.app/auth/confirm/verify",
    );
    expect(authConfirmUrl(h({ host: "evil.com" }), "recovery", withSlash)).toBe(
      "https://staging.gainpeak.app/auth/confirm/recovery",
    );
  });

  it("an empty or whitespace NEXT_PUBLIC_APP_URL counts as unset (never a relative URL)", () => {
    for (const blank of ["", "   "]) {
      const e = { NEXT_PUBLIC_APP_URL: blank };
      expect(authConfirmUrl(null, "verify", e)).toBe(
        "http://localhost:3000/auth/confirm/verify",
      );
      expect(authConfirmUrl(h({ host: "evil.com" }), "recovery", e)).toBe(
        "http://localhost:3000/auth/confirm/recovery",
      );
    }
  });

  it("outside a request, the server helper still returns a confirm URL for the intent", async () => {
    expect(await requestAuthConfirmUrl("verify")).toMatch(
      /\/auth\/confirm\/verify$/,
    );
    expect(await requestAuthConfirmUrl("recovery")).toMatch(
      /\/auth\/confirm\/recovery$/,
    );
  });

  it("verification keeps the same allow-list", () => {
    expect(reexported).toBe(isAllowedRedirectHost);
  });
});
