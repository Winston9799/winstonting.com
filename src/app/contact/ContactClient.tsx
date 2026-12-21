// ─── CONTACT PAGE ─────────────────────────────────────────────────────────────
// No form: visitors reach Winston on Instagram. The handle lives in
// src/lib/socials.ts (INSTAGRAM_HANDLE), shared with the footer.
// ─────────────────────────────────────────────────────────────────────────────
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/socials";

const CONTACT_HEADING = "Get in Touch";
const CONTACT_SUBTEXT = "The best way to reach me is on Instagram. Send me a DM, or just say hi.";

export default function ContactClient() {
  return (
    <div className="relative bg-[#0c0d10] min-h-screen overflow-hidden">
      <div
        className="absolute pointer-events-none"
        style={{
          top: "10%", right: "15%", width: 500, height: 500,
          background: "radial-gradient(circle, rgba(212,160,23,0.045) 0%, rgba(12,13,16,0) 70%)",
        }}
      />
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: "20%", left: "5%", width: 450, height: 450,
          background: "radial-gradient(circle, rgba(255,255,255,0.02) 0%, rgba(12,13,16,0) 70%)",
        }}
      />

      <main className="relative z-10 max-w-3xl mx-auto px-6 md:px-12 py-24 md:py-32 text-center">
        <h1 className="text-4xl md:text-5xl font-semibold text-white tracking-tight mb-4">
          {CONTACT_HEADING}
        </h1>
        <p className="text-base md:text-lg text-zinc-400 font-light mb-12">{CONTACT_SUBTEXT}</p>

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-4 rounded-2xl border border-zinc-800 bg-[#16171d] px-7 py-5 text-left transition-all duration-300 hover:border-[#d4a017] hover:shadow-[0_0_32px_rgba(212,160,23,0.25)]"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0c0d10] text-[#d4a017] transition-transform duration-300 group-hover:scale-110">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
            </svg>
          </span>
          <span>
            <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Instagram</span>
            <span className="block text-lg font-medium text-white group-hover:text-[#d4a017] transition-colors">
              @{INSTAGRAM_HANDLE}
            </span>
          </span>
          <svg className="ml-2 h-5 w-5 text-zinc-500 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#d4a017]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M17 8l4 4m0 0l-4 4m4-4H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
          </svg>
        </a>
      </main>
    </div>
  );
}
