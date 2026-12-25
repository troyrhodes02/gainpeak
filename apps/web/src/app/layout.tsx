import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { THEME_COLORS } from "@overload/shared/appearance/appearance";
import { PUBLIC_SITE_ORIGIN } from "@overload/shared/site/origin";
import { APPEARANCE_BOOT_SCRIPT } from "@/lib/appearance/boot-script";
import { SITE_DESCRIPTION } from "@/lib/marketing/site";

// Geist, the Overload 2.0 Layered typeface (RD-2), self-hosted by next/font.
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // The canonical public origin (GAIN-373), so a relative og:image always
  // resolves to the public site on every deployment.
  metadataBase: new URL(PUBLIC_SITE_ORIGIN),
  title: "GainPeak",
  description: SITE_DESCRIPTION,
  applicationName: "GainPeak",
  // favicon.ico / icon.svg / apple-icon.png / opengraph-image.png in this
  // directory are picked up automatically by Next's file conventions and
  // wired into the favicon, Apple touch icon, and social preview — no manual
  // <link> config. The icons are derived by `npm run brand:derive`.
  openGraph: {
    title: "GainPeak",
    description: SITE_DESCRIPTION,
    siteName: "GainPeak",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Browser chrome matches the app surface per color scheme (System). An
  // explicit Light or Dark choice overrides both (boot script / applier).
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* First paint in this device's last appearance (no flash); static,
            no account data — the shell re-applies the stored value. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
      </head>
      <body className={`${geist.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
