/**
 * Overload 2.0 B — Profile & Friends privacy guards (spec §14.4; RD-B-2,
 * RD-B-5, RD-B-42, RD-B-43). Static pins plus the serialized key sets of the
 * three shipped responses about another account, so no PR can widen what a
 * friend, requester, stranger or blocked account receives.
 *
 * Overload 2.0 C (spec §14.4; RD-C-17, RD-C-18, RD-C-53, RD-C-58, RD-C-65):
 * the showcase's one cross-account path (`friendShowcase` → `showcaseFacts`
 * through an `OwnerReadScope`), its read-only reach, and the ShowcaseDto's
 * key set.
 */
jest.mock("@/lib/db", () => ({ prisma: {} }));
jest.mock("@/lib/progression/logged-exercise-list", () => ({
  newBestSetsWith: jest.fn(),
}));
jest.mock("@/lib/accounts/throttle", () => ({
  throttleRequest: async () => ({ allowed: true }),
}));
jest.mock("@/lib/data/social-access", () => ({
  resolvePerson: jest.fn(),
  listInvitations: jest.fn(),
  searchPeople: jest.fn(),
  invitationForRecipient: jest.fn(),
  invitationForSender: jest.fn(),
  settleInvitation: jest.fn(),
  socialCounts: jest.fn(),
  upsertInvitation: jest.fn(),
}));

import fs from "node:fs";
import path from "node:path";
import type { Account } from "@/lib/data/account";
import * as socialAccess from "@/lib/data/social-access";
import { personDto } from "@/lib/social/shared";
import { getProfile } from "@/lib/social/profiles";
import { listInvitations } from "@/lib/social/invitations";
import { showcaseFacts } from "@/lib/profile/showcase";
import { newBestSetsWith } from "@/lib/progression/logged-exercise-list";
import type { OwnerReadScope } from "@/lib/data/owner-read-scope";
import type {
  MySocialDto,
  PersonDto,
  ProfileDto,
} from "@overload/shared/contracts/social";
import type { NewBestSetDto } from "@overload/shared/contracts/logging";
import type {
  ShowcaseDto,
  VisibilitySettingsDto,
} from "@overload/shared/contracts/visibility";
import {
  addDays,
  parseIsoDate,
  todayIso,
} from "@overload/shared/plan/calendar";
import { SHOWCASE_CATEGORIES } from "@overload/shared/profile/showcase";

const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src");
const MOBILE_SRC = path.resolve(ROOT, "..", "mobile", "src");

function walk(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx)$/.test(e.name)) acc.push(full);
  }
  return acc;
}
const rel = (f: string) => path.relative(ROOT, f).replace(/\\/g, "/");
const read = (f: string) => fs.readFileSync(f, "utf8");
/** Source without comments, so a guard never trips on (or hides behind) prose. */
const code = (f: string) =>
  read(f)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("social-access.ts touches only the social tables", () => {
  const src = code(path.join(SRC, "lib/data/social-access.ts"));

  it("its SQL names only profiles, friendships, user_blocks and share_invitations", () => {
    const named = new Set(
      [...src.matchAll(/\b(?:FROM|JOIN|INTO|UPDATE)\s+"([a-z_]+)"/g)].map(
        (m) => m[1],
      ),
    );
    expect(named.size).toBeGreaterThan(0);
    for (const t of named) {
      expect([
        "profiles",
        "friendships",
        "user_blocks",
        "share_invitations",
      ]).toContain(t);
    }
  });

  it("it never names a training or share-link table, even inside a string", () => {
    for (const table of [
      "logged_",
      "goals",
      "mesocycles",
      "sessions",
      "session_exercises",
      "gyms",
      "gym_exercise_baselines",
      "exercises",
      "cardio_logs",
      "planned_cardio",
      "workout_shares",
    ]) {
      expect({ table, hit: src.includes(`"${table}`) }).toEqual({
        table,
        hit: false,
      });
    }
  });

  it("names no other table of the schema anywhere, bare or quoted (review fix)", () => {
    // Every table the schema maps, read from the schema itself, so a table
    // added later is covered with no edit here. Matched as a whole word, so a
    // bare `FROM logged_sets` (no quotes) or a table inside a string trips it.
    const schema = read(path.join(ROOT, "prisma/schema.prisma"));
    const tables = [...schema.matchAll(/@@map\("([a-z_]+)"\)/g)].map(
      (m) => m[1],
    );
    expect(tables).toEqual(
      expect.arrayContaining(["logged_sets", "goals", "mesocycles"]),
    );
    const allowed = new Set([
      "profiles",
      "friendships",
      "user_blocks",
      "share_invitations",
    ]);
    const hits = tables
      .filter((t) => !allowed.has(t))
      .filter((t) => new RegExp(`\\b${t}\\b`).test(src));
    expect(hits).toEqual([]);
  });

  it("builds no SQL from a raw string: no Prisma.raw and no unsafe raw query", () => {
    expect(src).not.toMatch(/\bPrisma\s*\.\s*raw\b/);
    expect(src).not.toMatch(/\$(queryRawUnsafe|executeRawUnsafe)\b/);
    expect(src).not.toMatch(/\braw\s*\(/);
  });

  it("countFriends returns a number from a count, and reads no profile field", () => {
    const start = src.indexOf("export async function countFriends");
    expect(start).toBeGreaterThan(-1);
    const fn = src.slice(
      start,
      src.indexOf("export async function", start + 1),
    );
    expect(fn).toMatch(/SELECT count\(\*\)::int AS "n"/);
    expect(fn).not.toMatch(/display_name|"bio"|discoverable|incoming_shares/);
    expect(fn).toMatch(/Promise<number>/);
  });
});

describe("lib/profile/** stays owner-only", () => {
  const files = walk(path.join(SRC, "lib/profile"));

  it("exists and holds the summary, the send sources and the showcase", () => {
    expect(files.map(rel).sort()).toEqual(
      expect.arrayContaining([
        "src/lib/profile/send-sources.ts",
        "src/lib/profile/showcase.ts",
        "src/lib/profile/summary.ts",
      ]),
    );
  });

  it("only showcase.ts may read through an owner read scope (Overload 2.0 C, N7)", () => {
    // showcase.ts is the ONE file here whose reads may run on another
    // account's rows, and only through the OwnerReadScope it receives. Every
    // other lib/profile file keeps B's rule: the acting account's own rows.
    const others = files.filter(
      (f) => rel(f) !== "src/lib/profile/showcase.ts",
    );
    for (const f of others) {
      expect({
        f: rel(f),
        scope:
          /owner-read-scope|OwnerReadScope|ownerReadScope|selfReadScope|newBestSetsWith|showcaseFacts/.test(
            code(f),
          ),
      }).toEqual({ f: rel(f), scope: false });
    }
    const src = code(path.join(SRC, "lib/profile/showcase.ts"));
    // Its data-layer imports: the Account type and the read scope, nothing else.
    const dataImports = [
      ...src.matchAll(/from\s+["'](@\/lib\/data\/[^"']+)["']/g),
    ].map((m) => m[1]);
    expect([...new Set(dataImports)].sort()).toEqual([
      "@/lib/data/account",
      "@/lib/data/owner-read-scope",
    ]);
    // The acting account's client reaches only its own profile row.
    const accountDb = [...src.matchAll(/account\.db\.(\w+)/g)].map((m) => m[1]);
    expect(accountDb.length).toBeGreaterThan(0);
    expect([...new Set(accountDb)]).toEqual(["profile"]);
  });

  it("never imports the raw Prisma client or the share-link reader", () => {
    for (const f of files) {
      const src = code(f);
      expect({
        f: rel(f),
        raw: /["']@\/lib\/db["']|lib\/db\.ts/.test(src),
      }).toEqual({ f: rel(f), raw: false });
      // Every module specifier (static, dynamic import() and require()),
      // resolved, so a relative "../db" or "../../lib/db" is caught too.
      const db = path.join(SRC, "lib/db");
      const specifiers = [
        ...src.matchAll(
          /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)["'`]([^"'`]+)["'`]/gm,
        ),
      ].map((m) => m[1]);
      const resolved = specifiers.map((spec) =>
        spec.startsWith("@/")
          ? path.join(SRC, spec.slice(2))
          : spec.startsWith(".")
            ? path.resolve(path.dirname(f), spec)
            : spec,
      );
      expect({
        f: rel(f),
        db: resolved.filter((r) => r.replace(/\.(ts|js)$/, "") === db),
      }).toEqual({ f: rel(f), db: [] });
      // A computed import can't be resolved statically: none are allowed.
      expect({
        f: rel(f),
        dynamic: /\b(?:import|require)\s*\(\s*[^"'`\s]/.test(src),
      }).toEqual({ f: rel(f), dynamic: false });
      expect({ f: rel(f), share: /workout-share-access/.test(src) }).toEqual({
        f: rel(f),
        share: false,
      });
      expect({ f: rel(f), raw: /\$(queryRaw|executeRaw)/.test(src) }).toEqual({
        f: rel(f),
        raw: false,
      });
    }
  });

  it("imports from social-access only countFriends", () => {
    const imports: string[] = [];
    for (const f of files) {
      for (const m of code(f).matchAll(
        /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+["']@\/lib\/data\/social-access["']/g,
      )) {
        imports.push(
          ...m[1]
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }
      // No namespace or default import that would reach everything.
      expect(code(f)).not.toMatch(
        /import\s+(?:\*\s+as\s+\w+|\w+)\s+from\s+["']@\/lib\/data\/social-access["']/,
      );
    }
    expect(imports).toEqual(["countFriends"]);
  });
});

describe("sendToPersonAction takes the sender from the auth session only (§8.6)", () => {
  const src = code(path.join(SRC, "app/(app)/people/actions.ts"));
  const start = src.indexOf("export async function sendToPersonAction(");
  const end = src.indexOf("\nexport ", start + 1);
  const fn = src.slice(start, end === -1 ? undefined : end);
  const bodyStart = fn.indexOf("{", fn.indexOf("): Promise<"));
  const body = fn.slice(bodyStart + 1);

  it("exists, and its arguments are only username, kind and sourceId", () => {
    expect(start).toBeGreaterThan(-1);
    expect(fn).toMatch(
      /sendToPersonAction\(\s*username: string,\s*kind: string,\s*sourceId: string,?\s*\)/,
    );
  });

  it("calls requireAccount() first, before any argument is used", () => {
    const auth = body.indexOf("await requireAccount()");
    expect(auth).toBeGreaterThan(-1);
    const firstUse = Math.min(
      ...["username", "kind", "sourceId"]
        .map((a) => body.search(new RegExp(`\\b${a}\\b`)))
        .filter((i) => i > -1),
    );
    expect(firstUse).toBeGreaterThan(auth);
    // Nothing runs before it: it is the body's first statement.
    expect(body.trimStart()).toMatch(
      /^const account = await requireAccount\(\);/,
    );
  });

  it("passes the session account, never an id from the arguments, to sendInvitation", () => {
    expect(body).toMatch(
      /sendInvitation\(account, \{ username, kind, sourceId \}\)/,
    );
    expect(body).not.toMatch(/userId|personId|recipientId/);
  });
});

describe("no UI reads another person's sharing choice (RD-B-42)", () => {
  const uiFiles = [
    ...walk(path.join(SRC, "app/(app)/people")),
    ...walk(path.join(SRC, "components/social")),
    // Overload 2.0 C (spec §14.4): the profile components draw a showcase.
    ...walk(path.join(SRC, "components/profile")),
    ...walk(path.join(MOBILE_SRC, "social")),
    // Overload 2.0 B PR 6: the iPhone's profile and social routes.
    ...walk(path.join(MOBILE_SRC, "profile")),
    ...walk(path.join(MOBILE_SRC, "app/send-to")),
    ...walk(path.join(MOBILE_SRC, "app/(tabs)/more/person")),
    ...[
      "app/share-send.tsx",
      "app/(tabs)/more/friends.tsx",
      "app/(tabs)/more/people.tsx",
      "app/(tabs)/more/blocked.tsx",
    ].map((f) => path.join(MOBILE_SRC, f)),
  ];

  it("finds the UI directories", () => {
    expect(uiFiles.length).toBeGreaterThan(5);
    for (const f of uiFiles)
      expect({ f, exists: fs.existsSync(f) }).toEqual({ f, exists: true });
    expect(uiFiles.map(rel)).toEqual(
      expect.arrayContaining([
        "../mobile/src/social/PersonScreen.tsx",
        "../mobile/src/social/SendPickerScreen.tsx",
        "../mobile/src/app/send-to/[username].tsx",
      ]),
    );
  });

  it("never reads canSend", () => {
    const offenders = uiFiles
      .filter((f) => /\bcanSend\b/.test(code(f)))
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it("on the iPhone, nothing anywhere in apps/mobile/src reads canSend (PR 6)", () => {
    // The feedback form has its own, unrelated canSend(draft): allowed by
    // name, and only while it imports nothing social.
    const FEEDBACK = new Set([
      "../mobile/src/account/feedback-model.ts",
      "../mobile/src/account/FeedbackScreen.tsx",
    ]);
    const mobile = walk(MOBILE_SRC);
    expect(mobile.length).toBeGreaterThan(50);
    const offenders = mobile
      .filter((f) => /\bcanSend\b/.test(code(f)))
      .map(rel)
      .filter((f) => !FEEDBACK.has(f));
    expect(offenders).toEqual([]);
    for (const f of FEEDBACK) {
      const src = code(path.join(ROOT, f));
      expect({
        f,
        social: /contracts\/social|api\/social|\/social\//.test(src),
      }).toEqual({ f, social: false });
      expect(src).toMatch(/canSend\(d(raft)?\b/);
    }
  });

  it("in packages/shared, canSend is only ProfileDto's field (PR 6 review)", () => {
    // No shared helper, selector or word may read it for a UI to draw.
    const shared = walk(
      path.resolve(ROOT, "..", "..", "packages", "shared", "src"),
    );
    expect(shared.length).toBeGreaterThan(20);
    const hits = shared.filter((f) => /\bcanSend\b/.test(code(f))).map(rel);
    expect(hits).toEqual(["../../packages/shared/src/contracts/social.ts"]);
    const contract = code(
      path.resolve(ROOT, "..", "..", "packages/shared/src/contracts/social.ts"),
    );
    expect(contract.match(/\bcanSend\b/g)).toEqual(["canSend"]);
    expect(contract).toMatch(/^\s*canSend: boolean;$/m);
  });

  it("references no field outside ProfileDto and PersonDto for another person", () => {
    // spec §14.4 (RD-B-61): the server-only person types and an account's
    // identity fields never reach these components; the person shapes they
    // receive are the shipped ProfileDto and PersonDto, whose keys are pinned
    // below.
    const offenders = uiFiles
      .filter((f) =>
        /\b(personId|policyRefuses|PersonView|PersonRef|userId|firstName|lastName|email)\b/.test(
          code(f),
        ),
      )
      .map(rel);
    expect(offenders).toEqual([]);
    const importsSocialAccess = uiFiles
      .filter((f) => /lib\/data\/social-access/.test(code(f)))
      .map(rel);
    expect(importsSocialAccess).toEqual([]);
  });
});

describe("responses about another account keep exactly their shipped keys (RD-B-2)", () => {
  const account = { userId: "me", timeZone: "UTC" } as unknown as Account;
  const person = {
    username: "jordan",
    displayName: "Jordan Lee",
    relationship: "friends" as const,
  };

  it("PersonDto: username, displayName, relationship", () => {
    const dto = personDto({ ...person, extra: "x" } as typeof person);
    expect(Object.keys(JSON.parse(JSON.stringify(dto))).sort()).toEqual([
      "displayName",
      "relationship",
      "username",
    ]);
  });

  it("ProfileDto: PersonDto plus bio and canSend, never an id or a policy", async () => {
    jest.mocked(socialAccess.resolvePerson).mockResolvedValue({
      personId: "secret-user-id",
      ...person,
      bio: "Lifts.",
      canSend: true,
      policyRefuses: false,
    });
    const dto = await getProfile(account, "jordan");
    const json = JSON.stringify(dto);
    expect(Object.keys(JSON.parse(json)).sort()).toEqual([
      "bio",
      "canSend",
      "displayName",
      "relationship",
      "username",
    ]);
    expect(json).not.toContain("secret-user-id");
  });

  it("InvitationSummaryDto: the shipped eight keys, its person a PersonDto", async () => {
    const row = {
      id: "inv-1",
      kind: "template" as const,
      title: "Upper A",
      snapshot: null,
      status: "pending" as const,
      createdAt: new Date("2026-12-01T12:00:00Z"),
      respondedAt: null,
      person: { ...person, personId: "secret-user-id" },
      eligible: true,
    };
    jest
      .mocked(socialAccess.listInvitations)
      .mockResolvedValue({ incoming: [row], outgoing: [row] });
    const res = await listInvitations(account);
    for (const dto of [...res.incoming, ...res.outgoing]) {
      const parsed = JSON.parse(JSON.stringify(dto));
      expect(Object.keys(parsed).sort()).toEqual([
        "createdAt",
        "id",
        "kind",
        "person",
        "respondedAt",
        "status",
        "summary",
        "title",
      ]);
      expect(Object.keys(parsed.person).sort()).toEqual([
        "displayName",
        "relationship",
        "username",
      ]);
    }
    expect(JSON.stringify(res)).not.toContain("secret-user-id");
  });
});

/* ------------------------------------------------------------------------ */
/* Overload 2.0 C — the showcase (spec §14.4).                              */
/* ------------------------------------------------------------------------ */

/** Every non-comment occurrence of `name` as a word, by file. */
const filesNaming = (name: string, roots: string[] = [SRC]) =>
  roots
    .flatMap((r) => walk(r))
    .filter((f) => new RegExp(`\\b${name}\\b`).test(code(f)))
    .map(rel)
    .sort();

/** The body of `function name(` in `src` (to the next top-level declaration). */
function fnBody(src: string, name: string): string {
  const start = src.search(
    new RegExp(`(?:export\\s+)?(?:async\\s+)?function\\s+${name}\\s*[<(]`),
  );
  expect([name, start]).not.toEqual([name, -1]);
  const rest = src.slice(start + 1);
  const next = rest.search(
    /\n(?:export\s+)?(?:async\s+)?function\s|\n(?:export\s+)?(?:const|type|let)\s/,
  );
  return src.slice(start, next === -1 ? undefined : start + 1 + next);
}

/** Writes, raw SQL, transactions, the raw client, and every Pro reader. */
const WRITE =
  /\.(create|createMany|createManyAndReturn|update|updateMany|updateManyAndReturn|upsert|delete|deleteMany)\s*\(|\$(executeRaw|executeRawUnsafe|queryRaw|queryRawUnsafe|transaction)\b/;
const RAW_DB = /["']@\/lib\/db["']|(?<![@\w])prisma\s*\./;
const PRO_READERS =
  /\b(getExerciseListCalls|requireCapability|computeEntitlement|resolveRequestEntitlement|checkPlan|gatherRows|describeScope|getExerciseProgression|resolveEntitlement|getEntitlement)\b|@\/lib\/entitlements/;

describe("the showcase's one cross-account path (RD-C-17, RD-C-53)", () => {
  it("ownerReadScope is named only by social-access.ts, and called only in friendShowcase", () => {
    expect(
      filesNaming("ownerReadScope").filter(
        (f) => f !== "src/lib/data/owner-read-scope.ts",
      ),
    ).toEqual(["src/lib/data/social-access.ts"]);
    const src = code(path.join(SRC, "lib/data/social-access.ts"));
    const calls = [...src.matchAll(/\bownerReadScope\s*\(/g)].map(
      (m) => m.index as number,
    );
    expect(calls).toHaveLength(1);
    const body = fnBody(src, "friendShowcase");
    const start = src.indexOf(body);
    expect(calls[0]).toBeGreaterThan(start);
    expect(calls[0]).toBeLessThan(start + body.length);
  });

  it("selfReadScope is named only by lib/profile/showcase.ts", () => {
    expect(
      filesNaming("selfReadScope").filter(
        (f) => f !== "src/lib/data/owner-read-scope.ts",
      ),
    ).toEqual(["src/lib/profile/showcase.ts"]);
  });

  it("showcaseFacts is named only by social-access.ts and lib/profile/showcase.ts", () => {
    expect(filesNaming("showcaseFacts")).toEqual([
      "src/lib/data/social-access.ts",
      "src/lib/profile/showcase.ts",
    ]);
    // Nothing on the iPhone or in the shared package reaches it.
    expect(
      filesNaming("showcaseFacts", [
        MOBILE_SRC,
        path.resolve(ROOT, "..", "..", "packages", "shared", "src"),
      ]),
    ).toEqual([]);
  });

  it("friendShowcase is called only by the mobile adapter and the web's profile service (C PR 2)", () => {
    expect(
      filesNaming("friendShowcase").filter(
        (f) => f !== "src/lib/data/social-access.ts",
      ),
    ).toEqual([
      "src/lib/api/mobile/visibility.ts",
      "src/lib/social/profiles.ts",
    ]);
    // The web's service passes the session's account and a username only.
    const body = fnBody(
      code(path.join(SRC, "lib/social/profiles.ts")),
      "getFriendShowcase",
    );
    expect(body).toMatch(
      /return friendShowcase\(account, requireUsername\(rawUsername\)\);/,
    );
    expect(body).not.toMatch(/userId|personId|ownerId|\.db\./);
  });

  it("the web reads a friend's showcase on the server, for an accepted friend only (spec §10.1)", () => {
    // One reader, in the person route's server module.
    expect(filesNaming("getFriendShowcase")).toEqual([
      "src/app/(app)/people/[username]/read-person.ts",
      "src/lib/social/profiles.ts",
    ]);
    const reader = code(
      path.join(SRC, "app/(app)/people/[username]/read-person.ts"),
    );
    expect(reader).toMatch(/^import "server-only";/);
    // Projected once more through the shared allowlist before any component.
    expect(fnBody(reader, "readPersonShowcase")).toMatch(
      /projectShowcase\(read\.value \?\? \{\}, new Set\(SHOWCASE_CATEGORIES\)\)/,
    );
    expect(filesNaming("readPersonShowcase")).toEqual([
      "src/app/(app)/people/[username]/page.tsx",
      "src/app/(app)/people/[username]/read-person.ts",
    ]);
    const page = code(path.join(SRC, "app/(app)/people/[username]/page.tsx"));
    expect(page).not.toMatch(/^"use client"/);
    expect([...page.matchAll(/\breadPersonShowcase\(/g)]).toHaveLength(1);
    expect(page).toMatch(
      /relationship === "friends"\s*\?\s*await readPersonShowcase\(account, person\.username\)\s*:\s*null/,
    );
    // Nothing on the web fetches it from the browser (server-first).
    const clientFiles = walk(SRC).filter((f) => /^"use client"/.test(read(f)));
    expect(clientFiles.length).toBeGreaterThan(10);
    const fetching = clientFiles
      .filter(
        (f) =>
          /showcase|visibility/i.test(code(f)) && /\bfetch\(/.test(code(f)),
      )
      .map(rel);
    expect(fetching).toEqual([]);
  });

  it("the web's showcase UI reads only ShowcaseDto's fields (spec §14.4; RD-C-65)", () => {
    const files = [
      "components/profile/showcase-section.tsx",
      "components/profile/what-friends-see.tsx",
      "components/social/friend-showcase.tsx",
      "app/(app)/you/what-friends-see-section.tsx",
      "app/(app)/people/[username]/page.tsx",
    ].map((f) => path.join(SRC, f));
    for (const f of files) {
      const src = code(f);
      // No weight, reps, record, date, gym, exercise or block identity, plan
      // or Pro value; no other person field.
      expect({
        f: rel(f),
        hit: src.match(
          /\b(weightLbs|reps|e1rm|estimateOneRepMax|bestSet|dateIso|startDate|lengthWeeks|gymId|gymName|exerciseId|isCustom|sessionName|mesocycle|blockName|locked|entitlement|canSend|userId|personId|ownerId|firstName|lastName|email)\b/,
        )?.[0],
      }).toEqual({ f: rel(f), hit: undefined });
    }
    // The one drawing component names exactly the DTO's keys.
    const section = code(files[0]);
    expect(
      [
        ...new Set([...section.matchAll(/showcase\.(\w+)/g)].map((m) => m[1])),
      ].sort(),
    ).toEqual(["currentBlock", "recentBests", "workoutCount"]);
    expect(
      [
        ...new Set([...section.matchAll(/\bblock\.(\w+)/g)].map((m) => m[1])),
      ].sort(),
    ).toEqual(["week", "weeks"]);
    expect([
      ...new Set([...section.matchAll(/\bb\.(\w+)/g)].map((m) => m[1])),
    ]).toEqual(["exerciseName"]);
    // Its props: the DTO and a layout flag, nothing about the person.
    expect(fnBody(section, "ShowcaseSection")).toMatch(
      /\}: \{\s*showcase: ShowcaseDto;\s*wideTiles\?: boolean;\s*\}\)/,
    );
  });

  it("friendShowcase checks the grant before the read and again after it", () => {
    const body = fnBody(
      code(path.join(SRC, "lib/data/social-access.ts")),
      "friendShowcase",
    );
    const at = (re: RegExp) => body.search(re);
    const resolve = at(/resolvePerson\(/);
    const friends = at(/relationship !== "friends"\) return \{\};/);
    const grants = [...body.matchAll(/\bgrantRow\(/g)].map(
      (m) => m.index as number,
    );
    const facts = at(/showcaseFacts\(/);
    const project = at(/projectShowcase\(/);
    expect(resolve).toBeGreaterThan(-1);
    expect(grants).toHaveLength(2);
    expect([resolve < friends, friends < grants[0]]).toEqual([true, true]);
    expect([grants[0] < facts, facts < grants[1], grants[1] < project]).toEqual(
      [true, true, true],
    );
    // Nothing reads before the grant: the only reads are these.
    expect(body).not.toMatch(/\baccount\.db\.\w+\.(find|count)/);
    expect(body).not.toMatch(PRO_READERS);
  });

  it("the grant reads only the social tables, and only the visibility columns and zone", () => {
    const body = fnBody(
      code(path.join(SRC, "lib/data/social-access.ts")),
      "grantRow",
    );
    const tables = [...body.matchAll(/\b(?:FROM|JOIN)\s+"([a-z_]+)"/g)].map(
      (m) => m[1],
    );
    expect([...new Set(tables)].sort()).toEqual([
      "friendships",
      "profiles",
      "user_blocks",
    ]);
    const selected = body.slice(body.indexOf("SELECT"), body.indexOf("FROM"));
    expect(
      [...selected.matchAll(/AS "(\w+)"/g)].map((m) => m[1]).sort(),
    ).toEqual(["currentBlock", "recentBests", "timeZone", "workoutCount"]);
    expect(body).toMatch(/f\."status"::text = 'accepted'/);
    expect(body).toMatch(
      /o\."status"::text = 'active' AND o\."username" IS NOT NULL/,
    );
    expect(body).toMatch(
      /v\."status"::text = 'active' AND v\."username" IS NOT NULL/,
    );
    expect(body).toMatch(/NOT EXISTS \(\s*SELECT 1 FROM "user_blocks"/);
  });
});

/**
 * Overload 2.0 C PR 3 (spec §11, §14.4; RD-C-38, RD-C-65, RD-C-90): the
 * iPhone asks for a showcase in exactly two places, the friend profile and
 * the You card, through the one API module, and draws only ShowcaseDto's
 * fields, in one component.
 */
describe("the iPhone's showcase (C PR 3)", () => {
  const mobile = () => walk(MOBILE_SRC);
  const mobileNaming = (re: RegExp) =>
    mobile()
      .filter((f) => re.test(code(f)))
      .map(rel)
      .sort();
  const mobileFile = (f: string) => code(path.join(MOBILE_SRC, f));

  it("only api/visibility.ts names the showcase and visibility endpoints", () => {
    // A request path (not an import): "/me/showcase", "/me/visibility…",
    // "/people/…/showcase".
    expect(
      mobileNaming(
        /["'`]\/me\/(?:showcase|visibility)\b|["'`]\/people\/[^"'`]*\/showcase\b/,
      ),
    ).toEqual(["../mobile/src/api/visibility.ts"]);
    const api = mobileFile("api/visibility.ts");
    // The four PR 1 endpoints, by username or category only.
    expect(
      [...api.matchAll(/(["`])(\/(?:me|people)\/[^"`]*)\1/g)].map((m) => m[2]),
    ).toEqual([
      "/me/visibility",
      "/me/visibility/${pathOfCategory(category)}",
      "/me/showcase",
      "/people/${enc(username)}/showcase",
    ]);
    expect(api).not.toMatch(/userId|personId|ownerId|accountId/);
  });

  it("a friend's showcase is asked for only by the friend profile, for friends only", () => {
    expect(mobileNaming(/\buseShowcase\b/)).toEqual([
      "../mobile/src/api/visibility.ts",
      "../mobile/src/social/PersonScreen.tsx",
    ]);
    const person = mobileFile("social/PersonScreen.tsx");
    expect([...person.matchAll(/\buseShowcase\(/g)]).toHaveLength(1);
    expect(person).toMatch(/const friends = relationship === "friends";/);
    expect(person).toMatch(/useShowcase\(username, \{ enabled: friends \}\)/);
    // Drawn for friends only, and never with a bio for a blocked account.
    expect(person).toMatch(
      /relationship === "friends" && showcase \? \(\s*<FriendShowcase/,
    );
    expect(person).toMatch(
      /bio=\{relationship === "blocked" \? null : resolved\.bio\}/,
    );
  });

  it("your own showcase is asked for only by the You card, and not without a username (RD-C-90)", () => {
    expect(mobileNaming(/\buseMyShowcase\b/)).toEqual([
      "../mobile/src/api/visibility.ts",
      "../mobile/src/profile/ProfileScreen.tsx",
    ]);
    const you = mobileFile("profile/ProfileScreen.tsx");
    expect([...you.matchAll(/\buseMyShowcase\(/g)]).toHaveLength(1);
    expect(you).toMatch(/useMyShowcase\(\{ enabled: username !== null \}\)/);
    expect(you).toMatch(
      /username === null\s*\?\s*\{ state: "shown", showcase: \{\} \}/,
    );
  });

  it("draws only ShowcaseDto's fields, in one component (spec §14.4; RD-C-65)", () => {
    // The one file that names a showcase key.
    expect(mobileNaming(/\b(recentBests|workoutCount|currentBlock)\b/)).toEqual(
      ["../mobile/src/profile/ShowcaseSection.tsx"],
    );
    const files = [
      "profile/ShowcaseSection.tsx",
      "profile/WhatFriendsSee.tsx",
      "social/FriendShowcase.tsx",
      "social/VisibilitySection.tsx",
      "api/visibility.ts",
    ];
    for (const f of files) {
      expect({
        f,
        hit: mobileFile(f).match(
          /\b(weightLbs|reps|e1rm|estimateOneRepMax|bestSet|dateIso|startDate|lengthWeeks|gymId|gymName|exerciseId|isCustom|sessionName|mesocycle|blockName|locked|entitlement|canSend|userId|personId|ownerId|firstName|lastName|email|bio)\b/,
        )?.[0],
      }).toEqual({ f, hit: undefined });
    }
    const section = mobileFile("profile/ShowcaseSection.tsx");
    expect(
      [
        ...new Set([...section.matchAll(/showcase\.(\w+)/g)].map((m) => m[1])),
      ].sort(),
    ).toEqual(["currentBlock", "recentBests", "workoutCount"]);
    expect(
      [
        ...new Set([...section.matchAll(/\bblock\.(\w+)/g)].map((m) => m[1])),
      ].sort(),
    ).toEqual(["week", "weeks"]);
    expect([
      ...new Set([...section.matchAll(/\bb\.(\w+)/g)].map((m) => m[1])),
    ]).toEqual(["exerciseName"]);
    // Its props: the DTO, nothing about the person.
    expect(fnBody(section, "ShowcaseSection")).toMatch(
      /\(\{ showcase \}: \{ showcase: ShowcaseDto \}\)/,
    );
    // Nothing else reads into an answer: the screens pass it whole.
    for (const f of [
      "social/PersonScreen.tsx",
      "profile/ProfileScreen.tsx",
      "social/FriendShowcase.tsx",
      "profile/WhatFriendsSee.tsx",
    ]) {
      expect({
        f,
        hit: mobileFile(f).match(/\b(?:data|showcase)\.\w+\./)?.[0],
      }).toEqual({ f, hit: undefined });
    }
  });
});

describe("the showcase's read-only reach (RD-C-53, RD-C-18)", () => {
  const showcase = code(path.join(SRC, "lib/profile/showcase.ts"));
  const scope = code(path.join(SRC, "lib/data/owner-read-scope.ts"));
  const list = code(path.join(SRC, "lib/progression/logged-exercise-list.ts"));

  it("lib/profile/showcase.ts writes only its own profile row, in setVisibility", () => {
    const setter = fnBody(showcase, "setVisibility");
    expect(setter.match(/\.update\s*\(/g)).toHaveLength(1);
    expect(setter).toMatch(/account\.db\.profile\.update\(/);
    expect(setter).not.toMatch(/privacyChosenAt/);
    const rest = showcase.replace(setter, "");
    expect(rest).not.toMatch(WRITE);
    expect(showcase).not.toMatch(/\$(executeRaw|queryRaw|transaction)/);
    expect(showcase).not.toMatch(RAW_DB);
    expect(showcase).not.toMatch(PRO_READERS);
    expect(showcase).not.toMatch(/social-access|workout-share-access/);
  });

  it("owner-read-scope.ts only reads", () => {
    expect(scope).not.toMatch(WRITE);
    expect(scope).not.toMatch(RAW_DB);
    expect(scope).not.toMatch(PRO_READERS);
  });

  it("newBestSetsWith and everything it calls only read, and reach no Pro value", () => {
    const core = fnBody(list, "newBestSetsWith");
    expect(core).not.toMatch(WRITE);
    expect(core).not.toMatch(RAW_DB);
    expect(core).not.toMatch(PRO_READERS);
    expect(core).not.toMatch(/\baccount\b/);
    // Every function it calls, by name: the read client's findMany, the
    // file's own pure helpers, and pure shared judgements.
    const called = new Set(
      [...core.matchAll(/(?<![.\w])([A-Za-z_]\w*)\s*\(/g)]
        .map((m) => m[1])
        .filter(
          (n) =>
            !["newBestSetsWith", "if", "for", "Map", "Set", "Promise"].includes(
              n,
            ),
        ),
    );
    expect([...called].sort()).toEqual(
      [
        "fact",
        "inScope",
        "isEarlier",
        "isGymVariable",
        "newBestOf",
        "requiresExternalWeight",
        "toIsoDate",
      ].sort(),
    );
    // Passed by reference to map(): the file's own pure row mapper.
    expect(core).toMatch(/\.map\(toHistoryRow\)/);
    for (const helper of ["isEarlier"]) {
      const body = fnBody(list, helper);
      expect([helper, WRITE.test(body), PRO_READERS.test(body)]).toEqual([
        helper,
        false,
        false,
      ]);
    }
    const toRow = list.slice(
      list.indexOf("const toHistoryRow"),
      list.indexOf('/** "Earlier"'),
    );
    expect(toRow).toMatch(/strengthFactsOf/);
    expect(toRow).not.toMatch(WRITE);
    // strengthFactsOf, newBestOf, recordPopulation and bestRecordSet are pure.
    const strength = code(path.join(SRC, "lib/progression/strength-rows.ts"));
    expect(strength).not.toMatch(WRITE);
    expect(strength).not.toMatch(RAW_DB);
    expect(strength).not.toMatch(/\bdb\b/);
    expect(strength).not.toMatch(PRO_READERS);
    for (const shared of [
      "progression/spotlight.ts",
      "progression/history.ts",
    ]) {
      const src = code(
        path.resolve(ROOT, "..", "..", "packages", "shared", "src", shared),
      );
      expect([shared, WRITE.test(src), /@\/lib|prisma/.test(src)]).toEqual([
        shared,
        false,
        false,
      ]);
    }
  });

  it("newBestSetsFor keeps its signature and calls the core without a cutoff", () => {
    const wrapper = fnBody(list, "newBestSetsFor");
    expect(wrapper).toMatch(
      /newBestSetsFor\(\s*account: Account,\s*loggedSessionIds: readonly string\[\],\s*tx\?: AccountTx,?\s*\)/,
    );
    expect(wrapper).toMatch(
      /return newBestSetsWith\(tx \?\? account\.db, loggedSessionIds\);/,
    );
  });

  it("the block's name is never read: the active block selects its start and length only (RD-C-65)", () => {
    const reads = [...showcase.matchAll(/\.mesocycle\.(\w+)\(/g)].map(
      (m) => m[1],
    );
    expect(reads).toEqual(["findFirst"]);
    expect(showcase).toMatch(
      /mesocycle\.findFirst\(\{\s*where: \{ status: "active" \},\s*select: \{ startDate: true, lengthWeeks: true \},\s*\}\)/,
    );
    // Security review 1, S1: the facts' queries never name a profile or
    // use `include` (the runtime walk refuses both as well).
    const facts = showcase.slice(showcase.indexOf("function finishedBefore("));
    expect(facts.length).toBeGreaterThan(100);
    expect(facts).not.toMatch(/\bprofile\b|\binclude\b/);
    // No weight, rep, gym, goal or session name is selected anywhere.
    expect(showcase).not.toMatch(
      /\b(weightLbs|reps|rir|gym|gymId|goal|sessionId|session:|sets:)\b/,
    );
  });

  it("the mobile adapter and routes resolve no plan", () => {
    const files = [
      path.join(SRC, "lib/api/mobile/visibility.ts"),
      path.join(SRC, "app/api/mobile/v1/me/visibility/route.ts"),
      path.join(SRC, "app/api/mobile/v1/me/visibility/[category]/route.ts"),
      path.join(SRC, "app/api/mobile/v1/me/showcase/route.ts"),
      path.join(SRC, "app/api/mobile/v1/people/[username]/showcase/route.ts"),
    ];
    for (const f of files)
      expect([rel(f), PRO_READERS.test(code(f))]).toEqual([rel(f), false]);
  });
});

describe("setVisibilityAction takes the account from the auth session only (§8.7)", () => {
  const src = code(path.join(SRC, "app/(app)/settings/privacy/actions.ts"));
  const start = src.indexOf("export async function setVisibilityAction(");
  const fn = src.slice(start);
  const body = fn.slice(fn.indexOf("{", fn.indexOf("): Promise<")) + 1);

  it("exists, with exactly two client arguments", () => {
    expect(start).toBeGreaterThan(-1);
    expect(fn).toMatch(
      /setVisibilityAction\(\s*category: unknown,\s*visibility: unknown,?\s*\)/,
    );
  });

  it("calls requireAccount() first, before any argument is used", () => {
    expect(body.trimStart()).toMatch(
      /^const account = await requireAccount\(\);/,
    );
    const auth = body.indexOf("await requireAccount()");
    const firstUse = Math.min(
      ...["category", "visibility"]
        .map((a) => body.search(new RegExp(`\\b${a}\\b`)))
        .filter((i) => i > -1),
    );
    expect(firstUse).toBeGreaterThan(auth);
    expect(body).toMatch(/setVisibility\(account, category, value\)/);
    expect(body).not.toMatch(/userId|personId|ownerId/);
  });
});

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

describe("the showcase's key set, and the shipped DTOs unchanged (RD-C-19, RD-C-65)", () => {
  it("ShowcaseDto has exactly the three categories' fields, and no block name", () => {
    const top: Equal<
      keyof ShowcaseDto,
      "recentBests" | "workoutCount" | "currentBlock"
    > = true;
    const best: Equal<
      keyof NonNullable<ShowcaseDto["recentBests"]>[number],
      "exerciseName"
    > = true;
    const block: Equal<
      keyof NonNullable<ShowcaseDto["currentBlock"]>,
      "week" | "weeks"
    > = true;
    const settings: Equal<
      keyof VisibilitySettingsDto,
      "recentBests" | "workoutCount" | "currentBlock"
    > = true;
    expect([top, best, block, settings]).toEqual([true, true, true, true]);
    expect(SHOWCASE_CATEGORIES).toHaveLength(3);
  });

  it("the shipped DTOs keep their keys", () => {
    const person: Equal<
      keyof PersonDto,
      "username" | "displayName" | "relationship"
    > = true;
    const profile: Equal<
      keyof ProfileDto,
      "username" | "displayName" | "relationship" | "bio" | "canSend"
    > = true;
    const mine: Equal<
      keyof MySocialDto,
      "username" | "displayName" | "bio" | "discoverable" | "incomingShares"
    > = true;
    // Weight Units (A4c §11.3) adds the owner's own `weight` beside
    // `weightLbs` on a unit-aware read; nothing social reads this DTO.
    const newBest: Equal<
      keyof NewBestSetDto,
      "loggedSetId" | "weightLbs" | "weight" | "reps" | "previousBest"
    > = true;
    expect([person, profile, mine, newBest]).toEqual([true, true, true, true]);
  });

  it("showcaseFacts serializes only the allowed keys, whatever the rows hold", async () => {
    const today = todayIso("UTC");
    const leaky = {
      exerciseId: "ex-1",
      weightLbs: 315,
      reps: 5,
      gymId: "gym-1",
      loggedSession: {
        scheduledFor: parseIsoDate(addDays(today, -3)),
        name: "Canary Session",
      },
      exercise: { name: "Barbell Bench Press", isCustom: false },
    };
    const custom = {
      ...leaky,
      exerciseId: "ex-2",
      exercise: { name: "Canary Press", isCustom: true },
    };
    jest.mocked(newBestSetsWith).mockResolvedValue(
      new Map([
        [
          "s1",
          new Map([
            ["le1", { loggedSetId: "x" } as NewBestSetDto],
            ["le2", { loggedSetId: "y" } as NewBestSetDto],
          ]),
        ],
      ]),
    );
    const db = {
      loggedSession: {
        findMany: async () => [{ id: "s1", name: "Canary Session" }],
        count: async () => 12,
      },
      loggedExercise: { findMany: async () => [leaky, custom] },
      mesocycle: {
        findFirst: async () => ({
          startDate: parseIsoDate(addDays(today, -15)),
          lengthWeeks: 6,
          name: "Canary Block",
        }),
      },
      exercise: {},
    };
    const scope = {
      kind: "owner-read",
      ownerId: "secret-owner-id",
      timeZone: "UTC",
      db,
    } as unknown as OwnerReadScope;
    const out = await showcaseFacts(scope, new Set(SHOWCASE_CATEGORIES));
    const json = JSON.parse(JSON.stringify(out));
    expect(json).toEqual({
      recentBests: [{ exerciseName: "Barbell Bench Press" }],
      workoutCount: 12,
      currentBlock: { week: 3, weeks: 6 },
    });
    expect(JSON.stringify(out)).not.toMatch(
      /Canary|secret|315|gym|ex-1|le1|s1|name"/,
    );
    // Only the asked categories run.
    const countOnly = await showcaseFacts(scope, new Set(["workout_count"]));
    expect(countOnly).toEqual({ workoutCount: 12 });
  });
});
