import "server-only";
import { isValidTimeZone } from "@overload/shared/plan/calendar";
import type { Account } from "./account";
import { createAccountClient, type AccountClient } from "./account-db";

/**
 * Overload 2.0 C — the owner read scope (spec §8.1; RD-C-53, RD-C-61). A
 * READ-ONLY view of ONE account's rows, for the showcase only:
 *
 *  - `ownerReadScope` is called only by social-access.ts (`friendShowcase`),
 *    after it has decided the grant; `selfReadScope` only by
 *    lib/profile/showcase.ts, for the acting account's own preview (guards in
 *    social-privacy-guards.test.ts).
 *  - Its client is the account-scoped client for the owner (every read ANDs
 *    the owner's id, library exercises stay read-only), wrapped so that at
 *    RUNTIME only findUnique, findFirst, findMany and count on loggedSession,
 *    loggedExercise, exercise and mesocycle exist. Every other property
 *    (create, update, upsert, delete…, another model, $queryRaw,
 *    $executeRaw, their Unsafe forms, $transaction, $extends) throws
 *    OwnerScopeViolation. `OwnerReadDb` is the matching structural type, so
 *    a write does not type-check either.
 *  - It is not an `Account`, so no write function (they all take an Account)
 *    accepts it.
 *
 * The owner's id never leaves the server: nothing serializes a scope.
 */

export class OwnerScopeViolation extends Error {
  constructor(what: string) {
    super(`The owner read scope is read-only: ${what} is not allowed.`);
    this.name = "OwnerScopeViolation";
  }
}

/** The four models the showcase reads, and nothing else. */
export const OWNER_READ_MODELS = [
  "loggedSession",
  "loggedExercise",
  "exercise",
  "mesocycle",
] as const;
type OwnerReadModel = (typeof OWNER_READ_MODELS)[number];

/** The four read operations, and nothing else. */
export const OWNER_READ_OPERATIONS = [
  "findUnique",
  "findFirst",
  "findMany",
  "count",
] as const;
type OwnerReadOperation = (typeof OWNER_READ_OPERATIONS)[number];

export type OwnerReadDb = {
  readonly [M in OwnerReadModel]: Pick<AccountClient[M], OwnerReadOperation>;
};

export type OwnerReadScope = {
  readonly kind: "owner-read";
  /** Server-only; never serialized. */
  readonly ownerId: string;
  /** A valid IANA zone: the owner's, or UTC when the stored one is invalid. */
  readonly timeZone: string;
  readonly db: OwnerReadDb;
};

const MODELS: ReadonlySet<string> = new Set(OWNER_READ_MODELS);
const OPERATIONS: ReadonlySet<string> = new Set(OWNER_READ_OPERATIONS);

/**
 * A property that is not allowed throws; a symbol (inspection) or `then`
 * (so a scope is never mistaken for a promise) reads as absent.
 */
function refuse(where: string, prop: string | symbol): undefined {
  if (typeof prop === "symbol" || prop === "then") return undefined;
  throw new OwnerScopeViolation(`${where}${prop}`);
}

function readOnlyDelegate(model: OwnerReadModel, delegate: object): object {
  const allowed: Record<string, unknown> = {};
  for (const op of OWNER_READ_OPERATIONS) {
    const fn = (delegate as Record<string, (args?: unknown) => unknown>)[op];
    allowed[op] = (args?: unknown) => fn.call(delegate, args);
  }
  return new Proxy(Object.freeze(allowed), {
    get: (target, prop) =>
      typeof prop === "string" && OPERATIONS.has(prop)
        ? target[prop]
        : refuse(`${model}.`, prop),
    set: () => {
      throw new OwnerScopeViolation(`assigning to ${model}`);
    },
    defineProperty: () => {
      throw new OwnerScopeViolation(`defining on ${model}`);
    },
  });
}

/** Wraps an account-scoped client so only the four reads on the four models remain. */
export function readOnlyClient(client: AccountClient): OwnerReadDb {
  const delegates: Record<string, object> = {};
  for (const model of OWNER_READ_MODELS) {
    delegates[model] = readOnlyDelegate(model, client[model]);
  }
  return new Proxy(Object.freeze(delegates), {
    get: (target, prop) =>
      typeof prop === "string" && MODELS.has(prop)
        ? target[prop]
        : refuse("", prop),
    set: () => {
      throw new OwnerScopeViolation("assigning to the client");
    },
    defineProperty: () => {
      throw new OwnerScopeViolation("defining on the client");
    },
  }) as unknown as OwnerReadDb;
}

function scope(
  ownerId: string,
  timeZone: string,
  db: OwnerReadDb,
): OwnerReadScope {
  return Object.freeze({
    kind: "owner-read" as const,
    ownerId,
    timeZone: isValidTimeZone(timeZone) ? timeZone : "UTC",
    db,
  });
}

/** For social-access.ts only (guard): an owner chosen by the grant. */
export function ownerReadScope(
  ownerId: string,
  rawTimeZone: string,
): OwnerReadScope {
  return scope(
    ownerId,
    rawTimeZone,
    readOnlyClient(createAccountClient(ownerId)),
  );
}

/** For lib/profile/showcase.ts only (guard): the acting account's own rows. */
export function selfReadScope(account: Account): OwnerReadScope {
  return scope(account.userId, account.timeZone, readOnlyClient(account.db));
}
