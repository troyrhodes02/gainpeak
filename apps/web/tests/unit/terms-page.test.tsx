import { renderToStaticMarkup } from "react-dom/server";
import TermsPage from "@/app/(marketing)/terms/page";
import { TERMS_BODY } from "@/app/(marketing)/terms/terms-content";
import { TERMS_VERSION } from "@overload/shared/legal/versions";
import { MARKETING_PATHS } from "@/lib/auth-routes";
import { INDEXABLE_PUBLIC_PATHS } from "@/lib/marketing/site";

jest.mock("next/link", () => {
  return function Link({ href, children, ...rest }: Record<string, unknown>) {
    return (
      <a href={href as string} {...rest}>
        {children as React.ReactNode}
      </a>
    );
  };
});

/** GAIN-104: the published Terms page. */
describe("/terms", () => {
  const html = renderToStaticMarkup(<TermsPage />);

  it("is public and indexable", () => {
    expect(MARKETING_PATHS).toContain("/terms");
    expect(INDEXABLE_PUBLIC_PATHS).toContain("/terms");
  });

  it("shows the version every account accepts as its date", () => {
    expect(html).toContain(`dateTime="${TERMS_VERSION}"`);
  });

  it("renders every section, the Privacy link, and no drafting marks", () => {
    expect((html.match(/<h2 /g) ?? []).length).toBe(
      (TERMS_BODY.match(/^## /gm) ?? []).length,
    );
    expect(html).toContain('href="/privacy"');
    for (const mark of ["†", "{PUBLICATION_DATE}", "**", "Fact basis", "## "]) {
      expect(html).not.toContain(mark);
    }
  });

  it("states the safety and eligibility terms the app enforces", () => {
    expect(TERMS_BODY).toMatch(/at least 13/);
    expect(TERMS_BODY).toMatch(/not medical advice/);
    expect(TERMS_BODY).toMatch(/Report/);
  });
});
