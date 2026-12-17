import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./concepts.css";

/**
 * The landing concept previews (GainPeak 2.0 phase F, F2; concepts.md): three
 * full landing pages for the owner's selection, beside the design-system
 * gallery and gated like it (each page answers not-found on a Production
 * build). Never indexed. The live landing page is unchanged; the concepts'
 * motion stylesheet loads only on these routes.
 */
export const metadata: Metadata = {
  title: "Landing concepts · GainPeak",
  robots: { index: false, follow: false },
};

export default function LandingConceptsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
