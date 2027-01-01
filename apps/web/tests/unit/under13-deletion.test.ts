/**
 * The owner's named under-13 deletion (Launch readiness GAIN-383): the pure
 * decision, the operator tool's argument rules, and the guards that keep it
 * an operator-only wrapper around the deletion module (no second deletion
 * implementation, no bulk form, no application caller).
 */
import fs from "node:fs";
import path from "node:path";
import {
  decideUnder13Deletion,
  type Under13Facts,
} from "@/lib/accounts/under13-rules";
import {
  argumentProblem,
  parseArgs,
} from "../../scripts/operator/under13-deletion/cli";

const ID = "3f1c2b7e-9a4d-4c1e-8b2a-5d6e7f8a9b0c";
const AT = new Date("2027-01-05T10:11:12.345Z");
const facts = (over: Partial<Under13Facts> = {}): Under13Facts => ({
  ageEligibility: "under_13",
  ageDeterminedAt: AT,
  status: "active",
  ...over,
});

describe("decideUnder13Deletion", () => {
  it("allows a confirmed under-13 account and reports its determination time", () => {
    expect(
      decideUnder13Deletion(ID, facts(), { isAdminTarget: false }),
    ).toEqual({ ok: true, determinedAt: AT.toISOString() });
    expect(
      decideUnder13Deletion(ID, facts(), {
        isAdminTarget: false,
        expectedDeterminedAt: AT.toISOString(),
      }),
    ).toEqual({ ok: true, determinedAt: AT.toISOString() });
    // A suspended under-13 account is still the same confirmed case.
    expect(
      decideUnder13Deletion(ID, facts({ status: "suspended" }), {
        isAdminTarget: false,
      }).ok,
    ).toBe(true);
  });

  it.each([
    ["adult", facts({ ageEligibility: "adult" })],
    ["minor (13 to 17)", facts({ ageEligibility: "minor" })],
    [
      "not yet determined",
      facts({ ageEligibility: null, ageDeterminedAt: null }),
    ],
  ])("refuses an account whose age check is %s", (_label, f) => {
    expect(decideUnder13Deletion(ID, f, { isAdminTarget: false })).toEqual({
      ok: false,
      reason: "not_under_13",
    });
  });

  it("refuses a missing profile, a malformed id, and an admin account", () => {
    expect(decideUnder13Deletion(ID, null, { isAdminTarget: false })).toEqual({
      ok: false,
      reason: "no_profile",
    });
    expect(
      decideUnder13Deletion("not-a-uuid", facts(), { isAdminTarget: false }),
    ).toEqual({ ok: false, reason: "invalid_id" });
    expect(decideUnder13Deletion(ID, facts(), { isAdminTarget: true })).toEqual(
      { ok: false, reason: "admin_account" },
    );
  });

  it("refuses when the determination time differs from the dry run's", () => {
    expect(
      decideUnder13Deletion(ID, facts(), {
        isAdminTarget: false,
        expectedDeterminedAt: "2027-01-05T10:11:12.000Z",
      }),
    ).toEqual({ ok: false, reason: "determination_mismatch" });
  });
});

describe("the operator tool's arguments", () => {
  const base = [
    "--email",
    "kid@example.com",
    "--confirm-user",
    ID,
    "--actor",
    ID,
    "--confirm-ref",
    "vdxrmfadikwzodjljbdi",
  ];

  it("is a dry run unless --execute is given", () => {
    const a = parseArgs(base);
    expect(a.execute).toBe(false);
    expect(argumentProblem(a)).toBeNull();
  });

  it("needs the account named twice and the acting admin", () => {
    expect(argumentProblem(parseArgs(base.slice(2)))).toMatch(/--email/);
    expect(
      argumentProblem(parseArgs(base.slice(0, 4).concat(base.slice(6)))),
    ).toMatch(/--actor/);
  });

  it("--execute needs the determination time from the dry run, and only --execute takes it", () => {
    expect(argumentProblem(parseArgs([...base, "--execute"]))).toMatch(
      /--confirm-determined-at/,
    );
    expect(
      argumentProblem(
        parseArgs([...base, "--confirm-determined-at", AT.toISOString()]),
      ),
    ).toMatch(/only used with --execute/);
    expect(
      argumentProblem(
        parseArgs([
          ...base,
          "--execute",
          "--confirm-determined-at",
          AT.toISOString(),
        ]),
      ),
    ).toBeNull();
  });

  it("refuses unknown arguments and offers no bulk form", () => {
    for (const bulk of ["--all", "--emails", "--file", "--since"]) {
      expect(argumentProblem(parseArgs([...base, bulk]))).toMatch(
        /Unexpected argument/,
      );
    }
  });
});

describe("guards", () => {
  const WEB = path.resolve(__dirname, "..", "..");
  const rel = (f: string) => path.relative(WEB, f).replace(/\\/g, "/");
  const walk = (dir: string, acc: string[] = []): string[] => {
    if (!fs.existsSync(dir)) return acc;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full, acc);
      else if (/\.(ts|tsx|mjs|cjs|js)$/.test(e.name)) acc.push(full);
    }
    return acc;
  };
  const code = (f: string) =>
    fs
      .readFileSync(f, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
  const MODULE = "src/lib/data/admin/under13-deletion.ts";

  it("only the operator tool uses the under-13 deletion (no page, action, route or admin screen)", () => {
    const users = [
      ...walk(path.join(WEB, "src")),
      ...walk(path.join(WEB, "scripts")),
    ]
      .filter((f) => /admin\/under13-deletion["']/.test(code(f)))
      .map(rel)
      .sort();
    expect(users).toEqual(["scripts/operator/under13-deletion/cli.ts"]);
  });

  it("deletes only through deleteAccount: no delete of its own, no raw query, one account per call", () => {
    const src = code(path.join(WEB, MODULE));
    expect(src).toMatch(/\bdeleteAccount\(account, deps\)/);
    expect(src).not.toMatch(/\.delete(Many)?\s*\(/);
    expect(src).not.toMatch(/\$(queryRaw|executeRaw)/);
    expect(src).not.toMatch(/ACCOUNT_DELETION_STEPS/);
    // Reads the stored outcome only for the one named id.
    expect(src).not.toMatch(/findMany\s*\(/);
  });

  it("re-checks the admin and the under-13 outcome before deleting, and audits after", () => {
    const src = code(path.join(WEB, MODULE));
    const body = src.slice(
      src.indexOf("export async function deleteUnder13Account"),
    );
    const at = (s: string) => body.indexOf(s);
    expect(at("assertAdmin(actor)")).toBeGreaterThan(-1);
    expect(at("assertAdmin(actor)")).toBeLessThan(at("deleteAccount("));
    expect(at("decideUnder13Deletion(")).toBeLessThan(at("deleteAccount("));
    expect(at("deleteAccount(")).toBeLessThan(
      at('action: "account_deleted_under_13"'),
    );
  });
});
