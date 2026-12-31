import type { ReactNode } from "react";
import Link from "next/link";
import { TERMS_PATH, TERMS_VERSION } from "@overload/shared/legal/versions";
import { publicPageMetadata } from "@/lib/marketing/site";
import { TERMS_BODY } from "./terms-content";

/**
 * The Terms of Service (GAIN-104; Launch readiness design §8). One public
 * page for the website and the iPhone app, in the Privacy Policy's frame.
 * The date shown is TERMS_VERSION, the version every account accepts, so the
 * page and the acceptance can never name different texts.
 *
 * Static and public: it reads nothing about the visitor (MARKETING_PATHS).
 */

export const metadata = publicPageMetadata({
  path: TERMS_PATH,
  title: "Terms of Service · GainPeak",
  description:
    "The agreement for using GainPeak: who can use it, your content, health and safety, community rules, Pro, and how to delete your account.",
});

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

const LINK =
  "font-medium text-foreground underline underline-offset-4 hover:text-accent-text";

/** **bold** and [text](href) within one line of text. */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      out.push(
        <strong key={`${key}-${i++}`} className="font-semibold text-foreground">
          {m[1]}
        </strong>,
      );
    } else {
      const href = m[3];
      out.push(
        href.startsWith("/") ? (
          <Link key={`${key}-${i++}`} href={href} className={LINK}>
            {m[2]}
          </Link>
        ) : (
          <a key={`${key}-${i++}`} href={href} className={LINK}>
            {m[2]}
          </a>
        ),
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const HEADINGS = [...TERMS_BODY.matchAll(/^## (.+)$/gm)].map((m) =>
  m[1].trim(),
);

/** "## " headings, "- " lists, and paragraphs, with an id per heading. */
function render(body: string): ReactNode[] {
  const blocks = body.split(/\n{2,}/);
  const out: ReactNode[] = [];
  blocks.forEach((block, b) => {
    const lines = block.split("\n").filter((l) => l.trim());
    if (lines.length === 0) return;
    if (lines[0].startsWith("## ")) {
      const title = lines[0].slice(3).trim();
      const id = slug(title);
      out.push(
        <h2
          key={`h${b}`}
          id={id}
          className="scroll-mt-20 pt-6 text-2xl font-semibold tracking-tight"
        >
          {title}
        </h2>,
      );
      const rest = lines.slice(1).join("\n");
      if (rest) out.push(...render(rest));
      return;
    }
    if (lines.every((l) => l.startsWith("- "))) {
      out.push(
        <ul
          key={`l${b}`}
          className="list-disc space-y-2 pl-5 text-base leading-relaxed text-foreground/90 marker:text-muted-foreground"
        >
          {lines.map((l, i) => (
            <li key={i}>{inline(l.slice(2), `l${b}-${i}`)}</li>
          ))}
        </ul>,
      );
      return;
    }
    out.push(
      <p key={`p${b}`} className="text-base leading-relaxed text-foreground/90">
        {inline(lines.join(" "), `p${b}`)}
      </p>,
    );
  });
  return out;
}

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-2xl space-y-4 px-4 py-16 md:py-24">
      <header className="space-y-3 pb-4">
        <h1 className="text-4xl font-semibold tracking-tight">
          Terms of Service
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated{" "}
          <time dateTime={TERMS_VERSION}>{formatDate(TERMS_VERSION)}</time>
        </p>
      </header>
      <nav
        aria-label="Contents"
        className="layered-card rounded-card p-6 text-sm"
      >
        <ol className="space-y-1.5">
          {HEADINGS.map((h) => (
            <li key={h}>
              <a
                href={`#${slug(h)}`}
                className="text-text-secondary underline-offset-4 hover:text-foreground hover:underline"
              >
                {h}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {render(TERMS_BODY)}
    </article>
  );
}
