import "server-only";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import type { Account } from "@/lib/data/account";
import {
  authenticateMobileRequest,
  type MobileAuthDeps,
} from "@/lib/data/mobile-auth";
import { apiErrorResponse, ApiFailure, toApiFailure } from "./errors";
import { WEIGHT_UNITS_HEADER } from "@overload/shared/contracts/units";
import { weightViewForHeader } from "@overload/shared/units/view";
import { checkMobileRateLimit } from "./rate-limit";
import {
  CLIENT_CAPABILITIES_HEADER,
  ELIGIBILITY_CAPABILITY,
  hasCapability,
  type EligibilityDto,
} from "@overload/shared/contracts/eligibility";
import { enforcementMode, gateDecision } from "@/lib/accounts/eligibility-gate";
import {
  APP_VERSION_HEADER,
  checkAppVersion,
  type AppVersion,
} from "./version";

/**
 * The mobile API request pipeline (Pitch 21c spec §6.3). Every route under
 * src/app/api/mobile is built with one of these two wrappers (static guard),
 * so no endpoint can skip the version gate, token verification, the
 * suspension check, the rate limit, or the error envelope.
 *
 *   connection() → version gate → token → account → suspension
 *     → last-active → rate limit → handler → JSON (or the error envelope)
 *
 * Handlers never redirect, never call notFound(), never read cookies, and
 * never take an account id from the request: the account is handed to them.
 */

export type MobileContext = {
  account: Account;
  /** Launch readiness (GAIN-376): the account's age check and acceptance. */
  eligibility: EligibilityDto;
  /** The app declared the eligibility capability (never trusted for access). */
  eligibilityCapable: boolean;
  /** The verified email from Supabase Auth (for `me`), never from the request. */
  email: string;
  request: Request;
  appVersion: AppVersion;
};

type RouteArgs<P> = { params: Promise<P> };

export type PipelineDeps = MobileAuthDeps & {
  /**
   * Launch readiness (GAIN-376, spec §4): the route stays reachable for an
   * account that hasn't finished its age check, or is recorded as under 13
   * (me, me/eligibility, export, delete, deletion inventory, feedback). A
   * static guard pins exactly that list.
   */
  eligibility?: "exempt";
  env?: Record<string, string | undefined>;
};

/** The client class the eligibility gate answers (spec §4, RD-1). */
export function eligibilityClient(request: Request): "capable" | "legacy" {
  return hasCapability(
    request.headers.get(CLIENT_CAPABILITIES_HEADER),
    ELIGIBILITY_CAPABILITY,
  )
    ? "capable"
    : "legacy";
}

export const ELIGIBILITY_REQUIRED_MESSAGE =
  "Confirm your age and agree to the Terms to continue.";
export const AGE_INELIGIBLE_MESSAGE = "This account can't be used.";
export const UPDATE_REQUIRED_MESSAGE =
  "Update GainPeak to keep using your account.";

/**
 * Request-time work first, OUTSIDE the error envelope: during `next build`,
 * `connection()` throws Next's own prerender bail-out, which must reach Next
 * (so the route is dynamic) instead of being answered as a 500. Inside, any
 * other Next control-flow error is re-thrown the same way.
 */
async function run(fn: () => Promise<Response>): Promise<Response> {
  await connection();
  try {
    return await fn();
  } catch (error) {
    unstable_rethrow(error);
    return apiErrorResponse(toApiFailure(error));
  }
}

/** An authenticated endpoint. */
export function mobileRoute<P = Record<string, never>>(
  handler: (ctx: MobileContext, params: P) => Promise<Response>,
  deps: PipelineDeps = {},
): (request: Request, route: RouteArgs<P>) => Promise<Response> {
  return (request, route) =>
    run(async () => {
      const version = checkAppVersion(request.headers.get(APP_VERSION_HEADER));
      if (version instanceof ApiFailure) return apiErrorResponse(version);

      const auth = await authenticateMobileRequest(request, deps);
      if (!auth.ok) return apiErrorResponse(auth.failure);

      // Per ACCOUNT, after authentication (spec §11, RD-8): never per IP.
      const limited = await checkMobileRateLimit(auth.account);
      if (limited) return apiErrorResponse(limited);

      // Launch readiness (GAIN-376, spec §4): after suspension (checked in
      // authentication), before any handler. The capability header only
      // chooses the answer's form; see gateDecision.
      const client = eligibilityClient(request);
      const decision = gateDecision({
        state: auth.eligibility.state,
        mode: enforcementMode(deps.env),
        client,
        exempt: deps.eligibility === "exempt",
      });
      if (decision === "eligibility_required") {
        return apiErrorResponse(
          new ApiFailure("eligibility_required", ELIGIBILITY_REQUIRED_MESSAGE),
        );
      }
      if (decision === "age_ineligible") {
        return apiErrorResponse(
          new ApiFailure("age_ineligible", AGE_INELIGIBLE_MESSAGE),
        );
      }
      if (decision === "upgrade_required") {
        return apiErrorResponse(
          new ApiFailure("upgrade_required", UPDATE_REQUIRED_MESSAGE),
        );
      }

      const params = (await route?.params) ?? ({} as P);
      // Weight Units (A4c §11.2; RD-U9, GainPeak RD-E-97): the request's
      // display unit and unit fields. Only an app that sends
      // `X-Overload-Weight-Units: 1` reads its preference and the new
      // fields; any other request reads the legacy pound response.
      const account = {
        ...auth.account,
        weightView: weightViewForHeader(
          request.headers.get(WEIGHT_UNITS_HEADER),
          auth.account.weightUnit,
        ),
      };
      return handler(
        {
          account,
          eligibility: auth.eligibility,
          eligibilityCapable: client === "capable",
          email: auth.email,
          request,
          appVersion: version,
        },
        params,
      );
    });
}

export type PublicMobileContext = {
  request: Request;
  appVersion: AppVersion;
};

/**
 * A public, version-gated endpoint (Pitch 21d spec §10.2): no token and no
 * per-account rate limit, but the version gate runs first. Only native signup
 * and the native reset request use it (a static guard pins that list). Their
 * own modules apply the per-fingerprint throttle.
 */
export function publicVersionedMobileRoute<P = Record<string, never>>(
  handler: (ctx: PublicMobileContext, params: P) => Promise<Response>,
): (request: Request, route: RouteArgs<P>) => Promise<Response> {
  return (request, route) =>
    run(async () => {
      const version = checkAppVersion(request.headers.get(APP_VERSION_HEADER));
      if (version instanceof ApiFailure) return apiErrorResponse(version);
      const params = (await route?.params) ?? ({} as P);
      return handler({ request, appVersion: version }, params);
    });
}

/**
 * A public endpoint: no token, no version gate, no rate limit. Only app config
 * (an old app must still be able to read it) and the unknown-path 404 use it;
 * a static guard pins that list.
 */
export function publicMobileRoute<P = Record<string, never>>(
  handler: (request: Request, params: P) => Promise<Response>,
): (request: Request, route: RouteArgs<P>) => Promise<Response> {
  return (request, route) =>
    run(async () => {
      const params = (await route?.params) ?? ({} as P);
      return handler(request, params);
    });
}
