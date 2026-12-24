/**
 * GAIN-373: the client-bundle check (`npm run verify:client-bundle`, run after
 * `next build`) forbids the Stripe secret and webhook signing keys and the
 * language-model key, by name and by value, beside the database secrets.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const checker = readFileSync(
  path.join(__dirname, "..", "..", "scripts", "check-client-bundle.mjs"),
  "utf8",
);

describe("client-bundle check forbids every server secret", () => {
  it.each([
    "DATABASE_URL",
    "DIRECT_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "TURNSTILE_SECRET_KEY",
    "ANTHROPIC_API_KEY",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
  ])("lists %s as a forbidden token and checks its value", (name) => {
    expect(checker).toContain(`"${name}"`);
    expect(checker).toContain(`process.env.${name},`);
  });
});
