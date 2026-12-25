/**
 * The data-export FILE (Public Accounts spec §9, R7; Pitch 21j RD-12). Moved
 * here from apps/web/src/lib/accounts/export.ts so the web download and the
 * iPhone share sheet name and serialize the same document identically. The
 * document itself is built only on the server (`buildAccountExport`).
 */

/**
 * Every new export file name starts with this: the product's name since
 * GainPeak 2.0 (O2-E RD-E-51). Only the name changed; the document, its
 * `formatVersion` and its bytes are the same.
 */
export const EXPORT_FILE_PREFIX = "gainpeak-export-";

/**
 * The prefix of every export made before GainPeak 2.0. Lifters keep those
 * files, so anything that recognizes an export by its name accepts both
 * (RD-E-51).
 */
export const LEGACY_EXPORT_FILE_PREFIX = "overload-export-";

/** `gainpeak-export-YYYY-MM-DD.json`, from the export's own `exportedOn`. */
export function exportFilename(exportedOn: string): string {
  return `${EXPORT_FILE_PREFIX}${exportedOn}.json`;
}

const EXPORT_FILE_NAME =
  /^(?:gainpeak|overload)-export-\d{4}-\d{2}-\d{2}\.json$/;

/**
 * Whether a file name is an export's: `gainpeak-export-YYYY-MM-DD.json`, or
 * the `overload-export-…` name every export had before GainPeak 2.0
 * (RD-E-51). Case-sensitive, as the clients write it; a directory part is
 * ignored.
 *
 * Nothing calls this yet: it is for recognising a file the lifter exported,
 * old name or new, when a future import picks one. It only recognises a
 * name. Whether a file is a complete export is decided by its content, and
 * `isAccountExport` stays the authority on that: a well-named file with
 * other content is never an export, and an export renamed by the lifter
 * still is.
 */
export function isExportFilename(name: string): boolean {
  const base = name.slice(
    Math.max(name.lastIndexOf("/"), name.lastIndexOf("\\")) + 1,
  );
  return EXPORT_FILE_NAME.test(base);
}

/** The file's bytes: two-space JSON, the web download's format since R7. */
export function serializeAccountExport(doc: unknown): string {
  return JSON.stringify(doc, null, 2);
}

/** The export format version the clients know how to save. */
export const EXPORT_FORMAT_VERSION = 1 as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Whether a parsed response is a complete export the app may write: an object
 * of the known format version with a calendar `exportedOn`. A truncated or
 * foreign body never parses into this shape, so it is never saved. It reads
 * only the content, so an export saved as `overload-export-…` and one saved
 * as `gainpeak-export-…` are recognized alike (RD-E-51).
 */
export function isAccountExport(
  value: unknown,
): value is { formatVersion: 1; exportedOn: string } & Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return (
    v.formatVersion === EXPORT_FORMAT_VERSION &&
    typeof v.exportedOn === "string" &&
    ISO_DATE.test(v.exportedOn)
  );
}
