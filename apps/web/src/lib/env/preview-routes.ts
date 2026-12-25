/**
 * The design-system preview routes' gate: the gallery (`/design-system`).
 * The F2 landing concept previews shared it until F3 retired them
 * (RD-F-40). Shown on a Vercel Preview build and off Vercel (local builds,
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
