/**
 * GAIN-373: the repo-managed Supabase auth email templates. Each links to the
 * RedirectTo URL the app passes (/auth/confirm/verify or /auth/confirm/recovery)
 * with the token hash and its type, never the prebuilt confirmation URL, and
 * carries the GainPeak name only.
 */
import fs from "node:fs";
import path from "node:path";

const TEMPLATES = path.join(__dirname, "..", "..", "supabase", "templates");
const read = (name: string) =>
  fs.readFileSync(path.join(TEMPLATES, name), "utf8");

describe.each([
  {
    file: "magic-link.html",
    subject: "Confirm your GainPeak email",
    link: 'href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=magiclink"',
  },
  {
    file: "recovery.html",
    subject: "Reset your GainPeak password",
    link: 'href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery"',
  },
])("$file", ({ file, subject, link }) => {
  const html = read(file);

  it("links exactly to the RedirectTo URL with the token hash and type", () => {
    expect(html).toContain(link);
    // Every href in the template is that one link.
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[0]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href).toBe(link);
  });

  it("names GainPeak, never Overload, and never the prebuilt confirmation URL or the Site URL", () => {
    expect(html).toContain("GainPeak");
    expect(html).not.toMatch(/overload/i);
    expect(html).not.toContain("ConfirmationURL");
    expect(html).not.toContain(".SiteURL");
  });

  it("names its dashboard subject and says how long the link lasts", () => {
    expect(html).toContain(`Subject: ${subject}`);
    expect(html).toContain(`<title>${subject}</title>`);
    expect(html).toContain("This link can be used once and expires in 1 hour.");
    expect(html).toContain("you can ignore this email");
  });

  it("is self-contained: inline styles, no external images, stylesheets or scripts", () => {
    expect(html).not.toMatch(/<img\b|<link\b|<script\b|<style\b/i);
    expect(html).not.toMatch(/src="https?:/i);
  });
});

describe("supabase/config.toml points the local stack at both templates", () => {
  const config = fs.readFileSync(
    path.join(__dirname, "..", "..", "supabase", "config.toml"),
    "utf8",
  );

  it.each([
    ["magic_link", "Confirm your GainPeak email", "magic-link.html"],
    ["recovery", "Reset your GainPeak password", "recovery.html"],
  ])("[auth.email.template.%s]", (key, subject, file) => {
    const block = config.split(`[auth.email.template.${key}]`)[1] ?? "";
    expect(block).toContain(`subject = "${subject}"`);
    expect(block).toContain(`content_path = "./supabase/templates/${file}"`);
  });
});
