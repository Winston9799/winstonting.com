// ─── CONTACT FORM ENDPOINT ────────────────────────────────────────────────────
// The contact form POSTs here; this sends the message to the site owner's inbox
// through Resend (https://resend.com). The owner's address lives only in a
// Vercel environment variable, so it never appears in the page or this repo.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   RESEND_API_KEY      required  API key from resend.com
//   CONTACT_TO_EMAIL    required  where messages are delivered (private)
//   CONTACT_FROM_EMAIL  optional  sender shown in your inbox; defaults to
//                                 Resend's test sender, which can only deliver
//                                 to the email your Resend account signed up with
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse } from "next/server";

const MIN_MESSAGE_LENGTH = 20;
const LIMITS = { name: 100, email: 200, subject: 200, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: a hidden field people never see. Bots fill it; pretend success.
  if (clean(body.company, 200)) return NextResponse.json({ ok: true });

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const subject = clean(body.subject, LIMITS.subject);
  const message = clean(body.message, LIMITS.message);

  if (!name || !subject || message.length < MIN_MESSAGE_LENGTH || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Please check the form and try again." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !to) {
    console.error("Contact form: RESEND_API_KEY or CONTACT_TO_EMAIL is not set");
    return NextResponse.json({ error: "Messages can't be sent right now. Please try again later." }, { status: 503 });
  }

  const from = process.env.CONTACT_FROM_EMAIL || "Winston Ting Website <onboarding@resend.dev>";
  const html = `
    <p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
    <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
    <hr>
    <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
    <hr>
    <p style="color:#888;font-size:12px">Sent from the contact form on winstonting.com. Reply to this email to answer ${escapeHtml(name)} directly.</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject: `[winstonting.com] ${subject} — ${name}`,
      text: `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}\n\n— Sent from the contact form on winstonting.com`,
      html,
    }),
  });

  if (!res.ok) {
    console.error("Contact form: Resend returned", res.status, await res.text());
    return NextResponse.json({ error: "Your message couldn't be sent. Please try again later." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
