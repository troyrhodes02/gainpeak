/**
 * The design-system preview routes' gate: the gallery (`/design-system`) and
 * the landing concept previews under it (GainPeak 2.0 phase F, F2) share this
 * one rule. Shown on a Vercel Preview build and off Vercel (local builds,
 * tests); not-found on a Production build, or on a Vercel build missing its
 * system variables (fails closed). Static: Vercel sets VERCEL_ENV at build
 * time.
 */
export function previewRoutesAllowed(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.VERCEL_ENV) return env.VERCEL_ENV === "preview";
  return !env.VERCEL;
}
