import "server-only";
import { Prisma } from "@prisma/client";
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
 *  - Every argument is walked before it reaches the client (security review
 *    1, S1): a relation in `select`, `include`, `_count`, `where` (at any
 *    depth, through AND/OR/NOT and some/every/none/is/isNot), `orderBy` or
 *    `cursor` may only reach the training models the showcase reads
 *    (OWNER_READ_RELATION_TARGETS). A `profile` relation, or any other model,
 *    in any position throws OwnerScopeViolation, so the account-scoped
 *    client's top-level owner filter can't be stepped around through a
 *    relation to another account's profile, friendships or invitations.
 *    Unknown argument keys throw too.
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

/* --------------------------------------------- relation walk (review S1) */

/**
 * The only models a relation may reach from an owner read: what the
 * showcase's own queries traverse (`factSelect`, `newBestSetsWith`, the
 * recent-bests lift read). Never Profile, Gym, Goal, Session, a social table
 * or anything else.
 */
export const OWNER_READ_RELATION_TARGETS = [
  "LoggedSession",
  "LoggedExercise",
  "LoggedSet",
  "Exercise",
  "Mesocycle",
] as const;
const TARGETS: ReadonlySet<string> = new Set(OWNER_READ_RELATION_TARGETS);

/** For each model, its relation fields and the model each one reaches. */
const RELATIONS = new Map<string, Map<string, string>>(
  Prisma.dmmf.datamodel.models.map((m) => [
    m.name,
    new Map(
      m.fields
        .filter((f) => f.kind === "object")
        .map((f) => [f.name, f.type as string]),
    ),
  ]),
);

/** The argument keys a read may carry, at the top and inside a relation. */
const ARG_KEYS: ReadonlySet<string> = new Set([
  "where",
  "select",
  "include",
  "omit",
  "orderBy",
  "cursor",
  "take",
  "skip",
  "distinct",
]);
const LOGICAL_KEYS: ReadonlySet<string> = new Set(["AND", "OR", "NOT"]);
const RELATION_FILTER_KEYS: ReadonlySet<string> = new Set([
  "some",
  "every",
  "none",
  "is",
  "isNot",
]);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);

/** The model `model.field` reaches, refused unless it is a training target; null for a scalar. */
function relationTarget(model: string, field: string): string | null {
  const target = RELATIONS.get(model)?.get(field);
  if (target === undefined) return null;
  // The library Exercise is shared: a relation out of it reaches every
  // account's rows (scope.ts refuses it too), and the showcase never needs one.
  if (model === "Exercise" || !TARGETS.has(target)) {
    throw new OwnerScopeViolation(`the relation ${model}.${field}`);
  }
  return target;
}

function walkArgs(model: string, args: unknown): void {
  if (args === undefined) return;
  if (!isPlainObject(args)) {
    throw new OwnerScopeViolation(`non-object arguments on ${model}`);
  }
  for (const key of Object.keys(args)) {
    if (!ARG_KEYS.has(key)) {
      throw new OwnerScopeViolation(`the argument ${key} on ${model}`);
    }
  }
  walkSelection(model, args.select);
  walkSelection(model, args.include);
  walkWhere(model, args.where);
  walkWhere(model, args.cursor);
  walkOrderBy(model, args.orderBy);
}

function walkSelection(model: string, selection: unknown): void {
  if (selection === undefined) return;
  if (!isPlainObject(selection)) {
    throw new OwnerScopeViolation(`a non-object selection on ${model}`);
  }
  for (const [key, value] of Object.entries(selection)) {
    if (key === "_count") {
      walkCount(model, value);
      continue;
    }
    const target = relationTarget(model, key);
    if (target && isPlainObject(value)) walkArgs(target, value);
  }
}

function walkCount(model: string, value: unknown): void {
  if (value === false || value === undefined) return;
  if (!isPlainObject(value) || !isPlainObject(value.select)) {
    // `_count: true` counts EVERY relation: each must be a permitted target.
    for (const field of RELATIONS.get(model)?.keys() ?? []) {
      relationTarget(model, field);
    }
    return;
  }
  for (const [field, spec] of Object.entries(value.select)) {
    const target = relationTarget(model, field);
    if (!target) throw new OwnerScopeViolation(`counting ${model}.${field}`);
    if (isPlainObject(spec)) walkWhere(target, spec.where);
  }
}

function walkWhere(model: string, where: unknown): void {
  if (where === undefined || where === null) return;
  for (const clause of asArray(where)) {
    if (!isPlainObject(clause)) continue;
    for (const [key, value] of Object.entries(clause)) {
      if (LOGICAL_KEYS.has(key)) {
        walkWhere(model, value);
        continue;
      }
      const target = relationTarget(model, key);
      if (!target || !isPlainObject(value)) continue; // a scalar, or `rel: null`
      // Every relation-filter key present (some/every/none/is/isNot) is
      // walked, and so is the rest as a direct to-one filter, even when the
      // two are mixed in one object (review 1 nit).
      const direct: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        if (RELATION_FILTER_KEYS.has(k)) walkWhere(target, v);
        else direct[k] = v;
      }
      if (Object.keys(direct).length > 0) walkWhere(target, direct);
    }
  }
}

function walkOrderBy(model: string, orderBy: unknown): void {
  if (orderBy === undefined) return;
  for (const clause of asArray(orderBy)) {
    if (!isPlainObject(clause)) continue;
    for (const [key, value] of Object.entries(clause)) {
      const target = relationTarget(model, key);
      if (target && isPlainObject(value) && !("_count" in value)) {
        walkOrderBy(target, value);
      }
    }
  }
}

/** `loggedSession` → `LoggedSession`. */
const dmmfName = (model: OwnerReadModel): string =>
  model.charAt(0).toUpperCase() + model.slice(1);

/**
 * Throws OwnerScopeViolation unless every relation `args` reaches is a
 * training target (review S1). Exported for its unit tests.
 */
export function assertOwnerReadArgs(
  model: OwnerReadModel,
  args: unknown,
): void {
  const name = dmmfName(model);
  if (!RELATIONS.has(name)) throw new OwnerScopeViolation(`the model ${name}`);
  walkArgs(name, args);
}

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
    allowed[op] = (args?: unknown) => {
      // Before the client is reached: a refused relation never runs a query.
      assertOwnerReadArgs(model, args);
      return fn.call(delegate, args);
    };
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
