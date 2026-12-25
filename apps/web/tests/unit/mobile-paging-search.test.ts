import { FRIENDS_QUERY_MAX, searchParam } from "@/lib/api/mobile/paging";
import { ApiFailure } from "@/lib/api/mobile/errors";

/**
 * The Friends search parameter (GainPeak 2.0 E5b, RD-E-79; review fix): the
 * leading `@` of a handle is dropped before the length check, so a 64-
 * character username typed as `@name` is a search, never a 400.
 */
describe("searchParam (mobile API)", () => {
  const sp = (q?: string) => new URLSearchParams(q === undefined ? "" : { q });

  it("absent is empty; trimmed; a leading @ dropped", () => {
    expect(searchParam(sp())).toBe("");
    expect(searchParam(sp("  jo  "))).toBe("jo");
    expect(searchParam(sp(" @jo "))).toBe("jo");
    expect(searchParam(sp("@ jo"))).toBe("jo");
    expect(searchParam(sp("@"))).toBe("");
    // Only the leading one: an @ inside is searched for as typed.
    expect(searchParam(sp("a@b"))).toBe("a@b");
  });

  it("checks the length after the @ is dropped", () => {
    const max = "a".repeat(FRIENDS_QUERY_MAX);
    expect(searchParam(sp(`@${max}`))).toBe(max);
    expect(searchParam(sp(max))).toBe(max);
    let thrown: unknown;
    try {
      searchParam(sp(`${max}a`));
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(ApiFailure);
    expect((thrown as ApiFailure).code).toBe("validation_error");
  });
});
