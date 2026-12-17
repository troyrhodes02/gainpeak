import { pagedHref, readPage, readText } from "@/lib/paging/url";

/**
 * GainPeak 2.0 E5b (RD-E-70): the web's paged-list URLs. Lenient as every
 * web URL here: junk is page 1 (null), never an error; page 1 has one URL.
 */
describe("readPage", () => {
  it("reads a positive whole page, by name, the first of repeats", () => {
    expect(readPage({ page: "3" })).toBe(3);
    expect(readPage({ friendsPage: "2" }, "friendsPage")).toBe(2);
    expect(readPage({ page: ["4", "9"] })).toBe(4);
  });

  it("anything that isn't a page is null (page 1)", () => {
    for (const v of [undefined, "", "0", "-2", "1.5", "abc", "2e3", " "]) {
      expect({ v, page: readPage({ page: v }) }).toEqual({ v, page: null });
    }
  });
});

describe("readText", () => {
  it("trims, keeps at most 64 characters, and is empty when absent", () => {
    expect(readText({ q: "  jo  " }, "q")).toBe("jo");
    expect(readText({ q: "x".repeat(80) }, "q")).toHaveLength(64);
    expect(readText({}, "q")).toBe("");
    expect(readText({ q: ["a", "b"] }, "q")).toBe("a");
  });
});

describe("pagedHref", () => {
  it("drops empty values and page 1, keeps the rest in order, adds the anchor", () => {
    expect(pagedHref("/plan", { page: 1 }, "plan-library")).toBe(
      "/plan#plan-library",
    );
    expect(pagedHref("/plan", { page: 2 }, "plan-library")).toBe(
      "/plan?page=2#plan-library",
    );
    expect(
      pagedHref("/people", {
        q: "jo",
        requestsPage: null,
        sentPage: 1,
        friendsPage: 3,
      }),
    ).toBe("/people?q=jo&friendsPage=3");
    expect(pagedHref("/people", { q: "" })).toBe("/people");
  });

  it("a non-page number of 1 is kept (only *page keys drop page 1)", () => {
    expect(pagedHref("/x", { year: 1 })).toBe("/x?year=1");
  });

  it("encodes what it carries", () => {
    expect(pagedHref("/people", { q: "a&b c" })).toBe("/people?q=a%26b+c");
  });
});
