// Works out when each page in the sitemap last really changed, and writes it
// to src/lib/lastmod.json for src/app/sitemap.ts. Runs before every build
// (npm "prebuild"). A page's date is the newest commit touching the files that
// make up its content, listed in ROUTES below.
//
// Where it looks: the local git history first; if the build has none (Vercel
// builds have no .git folder) it asks the GitHub API; if that fails too, it
// keeps the dates already in lastmod.json.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

// Page path → files whose changes count as a change to that page.
// Add a line here when you add a page.
const ROUTES = {
  "/": [
    "src/app/page.tsx",
    "src/app/HomeClient.tsx",
    "src/components/GlobeVideos.tsx",
    "src/lib/destinations.ts",
    "public/videos",
  ],
  "/contact": ["src/app/contact", "src/lib/socials.ts"],
  "/trip/chengdu-sep-2026": ["src/app/trip/chengdu-sep-2026"],
};

const OUT = "src/lib/lastmod.json";
const OWNER = process.env.VERCEL_GIT_REPO_OWNER || "Winston9799";
const REPO = process.env.VERCEL_GIT_REPO_SLUG || "winstonting.com";
const REF = process.env.VERCEL_GIT_COMMIT_SHA || "main";

function fromGit(files) {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...files], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

async function fromGitHub(files) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "sitemap-lastmod" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  let newest = null;
  for (const path of files) {
    const url = `https://api.github.com/repos/${OWNER}/${REPO}/commits?sha=${REF}&path=${encodeURIComponent(path)}&per_page=1`;
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`GitHub API ${res.status}`);
    const date = (await res.json())[0]?.commit?.committer?.date;
    if (date && (!newest || date > newest)) newest = date;
  }
  return newest;
}

let saved = {};
try {
  saved = JSON.parse(readFileSync(OUT, "utf8"));
} catch {}

const hasGit = fromGit(["package.json"]) !== null;
const result = {};
for (const [route, files] of Object.entries(ROUTES)) {
  let date = null;
  try {
    date = hasGit ? fromGit(files) : await fromGitHub(files);
  } catch (e) {
    console.warn(`lastmod: ${route}: ${e.message}; keeping the saved date`);
  }
  // Store as UTC so dates compare the same whichever source they came from.
  result[route] = date ? new Date(date).toISOString() : saved[route] ?? null;
}

writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");
console.log(`lastmod (${hasGit ? "git" : "GitHub API"}):`, result);
