import {
  EXPORT_FILE_PREFIX,
  EXPORT_FORMAT_VERSION,
  LEGACY_EXPORT_FILE_PREFIX,
  exportFilename,
  isAccountExport,
  isExportFilename,
  serializeAccountExport,
} from "@overload/shared/accounts/export-file";
import { proHighlights } from "@/lib/billing/pro-highlights";

describe("the shared export file (Pitch 21j RD-12)", () => {
  it("names the file gainpeak-export-YYYY-MM-DD.json on both clients (O2-E RD-E-51)", () => {
    expect(exportFilename("2026-11-24")).toBe(
      "gainpeak-export-2026-11-24.json",
    );
    expect(EXPORT_FILE_PREFIX).toBe("gainpeak-export-");
    expect(LEGACY_EXPORT_FILE_PREFIX).toBe("overload-export-");
  });

  it("the format is unchanged by the rename: version 1 (RD-E-51)", () => {
    expect(EXPORT_FORMAT_VERSION).toBe(1);
  });

  it("recognizes a new file and every file saved before GainPeak 2.0 (RD-E-51)", () => {
    for (const name of [
      "gainpeak-export-2026-12-16.json",
      "overload-export-2026-11-24.json",
      "Downloads/overload-export-2026-11-24.json",
      "C:\\Users\\sam\\gainpeak-export-2026-12-16.json",
      exportFilename("2027-01-02"),
    ]) {
      expect({ name, export: isExportFilename(name) }).toEqual({
        name,
        export: true,
      });
    }
    for (const name of [
      "gainpeak-export.json", // the web's fallback when no header names it
      "overload-export-2026-11-24.json.txt",
      "overload-export-Nov-24.json",
      "Overload-Export-2026-11-24.json",
      "gainpeak-goal-2026-11-30.png",
      "export-2026-11-24.json",
    ]) {
      expect({ name, export: isExportFilename(name) }).toEqual({
        name,
        export: false,
      });
    }
  });

  it("reads an old file and a new file alike: the content decides, never the name (RD-E-51)", () => {
    const doc = { formatVersion: 1, exportedOn: "2026-11-24", profile: {} };
    const bytes = serializeAccountExport(doc);
    // What an `overload-export-…` file and a `gainpeak-export-…` file hold
    // is byte-for-byte the same document, and both parse as an export.
    for (const name of [
      `${LEGACY_EXPORT_FILE_PREFIX}2026-11-24.json`,
      exportFilename("2026-11-24"),
    ]) {
      expect(isExportFilename(name)).toBe(true);
      expect(isAccountExport(JSON.parse(bytes))).toBe(true);
    }
  });

  it("serializes as two-space JSON", () => {
    expect(serializeAccountExport({ a: 1, b: [2] })).toBe(
      '{\n  "a": 1,\n  "b": [\n    2\n  ]\n}',
    );
  });

  it("accepts only a complete export of the known format", () => {
    expect(
      isAccountExport({ formatVersion: 1, exportedOn: "2026-11-24", x: [] }),
    ).toBe(true);
    for (const bad of [
      null,
      [],
      "text",
      { formatVersion: 2, exportedOn: "2026-11-24" },
      { formatVersion: 1 },
      { formatVersion: 1, exportedOn: "Nov 24" },
    ]) {
      expect(isAccountExport(bad)).toBe(false);
    }
  });
});

describe("proHighlights for the app (Pitch 21j RD-15)", () => {
  it("says plan import is on the web, and the web wording is unchanged", () => {
    const app = proHighlights({ planImportEnabled: true, client: "app" });
    const web = proHighlights({ planImportEnabled: true });
    expect(app.length).toBe(web.length);
    expect(app.find((l) => /import/i.test(l))).toMatch(/, on the web$/);
    expect(web.find((l) => /import/i.test(l))).not.toMatch(/on the web/);
  });
});
