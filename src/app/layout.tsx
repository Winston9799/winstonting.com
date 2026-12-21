// ─── ROOT LAYOUT ──────────────────────────────────────────────────────────────
// Wraps every route: loads fonts, applies global CSS, and renders the shared
// header/footer chrome around whatever page is active.
// ─────────────────────────────────────────────────────────────────────────────
import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ButtonClickTracker from "@/components/ButtonClickTracker";
import CookieBanner from "@/components/CookieBanner";
import { CONSENT_BOOTSTRAP } from "@/lib/consent";

// ─── EDIT ANALYTICS ID ────────────────────────────────────────────────────────
// Everything (GA4 G-ZJ0TTRNBV4, its events, Microsoft Clarity) is configured
// inside this Google Tag Manager container — don't add gtag.js here as well,
// or GA4 counts every page view twice.
const GTM_ID = "GTM-W8Z7X4HG";
// ─────────────────────────────────────────────────────────────────────────────

// Self-hosted Open Sans: one variable WOFF2 (weights 300–700, normal width,
// Latin characters only — 48 KB instead of two 500 KB TTFs). Italic is never
// used on the site; the browser slants this face if it ever is.
const openSans = localFont({
  src: [{ path: "./fonts/OpenSans-Variable-latin.woff2", style: "normal", weight: "300 700" }],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: "Travel films and notes from the road.",
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE] },
  // Renders: index, follow, max-video-preview:-1, max-image-preview:large, max-snippet:-1
  robots: {
    index: true,
    follow: true,
    "max-video-preview": -1,
    "max-image-preview": "large",
    "max-snippet": -1,
  },
  // Google Search Console ownership check (HTML tag method)
  verification: {
    google: "0lKuAcuLj5OKWgwOl5YwHMgItdjAW56xG9Axw8qw0QE",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={openSans.variable}>
      <head />
      <body className="min-h-screen flex flex-col bg-[var(--background)]">
        {/* Consent defaults first, then GTM — same script, so the order is guaranteed.
            Loaded once the page has finished loading, so analytics never slows it down. */}
        <Script id="gtm-init" strategy="lazyOnload">
          {`${CONSENT_BOOTSTRAP}
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');
          `}
        </Script>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <ButtonClickTracker />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <CookieBanner />
      </body>
    </html>
  );
}
