// ─── COOKIE BANNER ────────────────────────────────────────────────────────────
// Asks once whether analytics cookies may be used (see src/lib/consent.ts).
// Shown until the visitor accepts or declines; the footer's "Cookie settings"
// link brings it back.
"use client";

import { useEffect, useState } from "react";
import { CONSENT_OPEN_EVENT, readConsent, saveConsent, type ConsentChoice } from "@/lib/consent";

export default function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // The saved choice lives in the browser, so it can only be read after the
    // first render (the server can't know it).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!readConsent()) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
  }, []);

  if (!open) return null;

  function choose(choice: ConsentChoice) {
    saveConsent(choice);
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie preferences"
      className="fixed z-[70] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md rounded-2xl border border-white/10 bg-[#121318] shadow-2xl shadow-black/70 p-5"
    >
      <p className="text-sm font-semibold text-white">Cookies on this site</p>
      <p className="mt-2 text-xs leading-relaxed text-neutral-400">
        This site uses analytics cookies to understand how it&rsquo;s used. Nothing is used for
        advertising.{" "}
        <a href="#disclaimer" className="underline underline-offset-2 hover:text-neutral-200">Learn more</a>
      </p>
      <div className="mt-4 flex gap-3 justify-end">
        <button
          type="button"
          onClick={() => choose("denied")}
          className="min-h-[40px] px-5 rounded-full border border-white/15 text-sm text-neutral-200 hover:border-white/40 transition-colors"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => choose("granted")}
          className="min-h-[40px] px-5 rounded-full bg-[#f6be39] text-sm font-medium text-black hover:bg-[#ffd166] transition-colors"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
