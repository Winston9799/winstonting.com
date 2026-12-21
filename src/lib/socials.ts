// ─── EDIT YOUR SOCIAL LINKS HERE ─────────────────────────────────────────────
// These appear in the footer. The Contact page links to Instagram.
// Set href to "#" to leave a placeholder, or paste your full profile URL.
// To hide a platform, delete its entry from the array.
// ─────────────────────────────────────────────────────────────────────────────

export interface Social {
  name: string;
  href: string;
  icon: "instagram" | "facebook" | "linkedin" | "youtube" | "tiktok" | "x";
}

// Your Instagram username, without the @. The Contact page and footer use it.
export const INSTAGRAM_HANDLE = "winstonting_1104";
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;

export const SOCIALS: Social[] = [
  { name: "Instagram", href: INSTAGRAM_URL, icon: "instagram" },
];
