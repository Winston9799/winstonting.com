// ─── COOKIE CONSENT ───────────────────────────────────────────────────────────
// Google Consent Mode v2. Until a visitor chooses, analytics storage is
// "denied": Google Analytics sends cookieless pings only and Microsoft Clarity
// runs without cookies. The choice is kept in localStorage and applied before
// Google Tag Manager loads (see CONSENT_BOOTSTRAP in layout.tsx), so a returning
// visitor's choice holds from the first hit. Ad storage is always denied:
// the site shows no ads.
// ─────────────────────────────────────────────────────────────────────────────

export const CONSENT_KEY = "cookie-consent"; // "granted" | "denied"
export const CONSENT_OPEN_EVENT = "cookie-consent:open";

export type ConsentChoice = "granted" | "denied";

// Runs inline in <head>-time order, before GTM. Plain JS on purpose.
export const CONSENT_BOOTSTRAP = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
window.clarity = window.clarity || function(){(window.clarity.q = window.clarity.q || []).push(arguments);};
var c = null;
try { c = localStorage.getItem('${CONSENT_KEY}'); } catch (e) {}
var a = c === 'granted' ? 'granted' : 'denied';
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: a,
  wait_for_update: 500
});
window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: a });
`;

type Gtag = (...args: unknown[]) => void;

export function readConsent(): ConsentChoice | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {}
  const w = window as unknown as { gtag?: Gtag; clarity?: Gtag; dataLayer?: unknown[] };
  w.gtag?.("consent", "update", { analytics_storage: choice });
  w.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: choice });
  w.dataLayer?.push({ event: "consent_update", analytics_storage: choice });
}

/** Re-opens the cookie banner (footer "Cookie settings" link). */
export function openConsentBanner() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}
