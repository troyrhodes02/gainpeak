import {
  orderedReleaseNotes,
  toReleaseNoteView,
} from "@overload/shared/release-notes/catalog";
import { ReleaseNote } from "@/components/release-notes/release-note";

export const metadata = { title: "What's New · Overload" };

/**
 * The What's New page (design doc Screen 4, preview §04–§05; spec R19): every
 * release-note entry, significant and ordinary, newest first. Read-only, and
 * it reads nothing from the account — visiting it changes nothing about the
 * dialog. Behind the (app) layout's auth gate like every Settings page. An
 * invalid catalog throws to the error boundary (R23); CI blocks one first.
 */
export default function WhatsNewPage() {
  const entries = orderedReleaseNotes().map(toReleaseNoteView);
  return (
    <section className="space-y-6 pb-20 md:pb-0">
      {/* A navigation destination of its own since OVE-119: no "‹ Settings". */}
      <div className="space-y-2">
        <h1 className="text-[30px] leading-[34px] font-medium tracking-[-0.025em]">
          What&apos;s New
        </h1>
        <p className="text-[15px] leading-5 text-text-secondary">
          Every update to Overload, newest first.
        </p>
      </div>
      {entries.length === 0 ? (
        <p className="layered-card rounded-card p-4 text-sm text-text-secondary">
          No updates yet. When something changes in Overload, it&apos;s listed
          here.
        </p>
      ) : (
        <ol className="layered-card divide-y divide-edge rounded-card px-4">
          {entries.map((entry) => (
            <li key={entry.id} className="py-4">
              <ReleaseNote entry={entry} headingLevel={2} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
