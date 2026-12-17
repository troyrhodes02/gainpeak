/**
 * The landing concept previews' gate (GainPeak 2.0 phase F, F2). The same
 * rule as the design-system gallery they sit under: shown on a Vercel Preview
 * build and off Vercel (local builds, tests), and not-found on a Production
 * build — or on a Vercel build missing its system variables (fails closed).
 * Static: Vercel sets VERCEL_ENV at build time.
 */
export function conceptsAllowed(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.VERCEL_ENV) return env.VERCEL_ENV === "preview";
  return !env.VERCEL;
}
