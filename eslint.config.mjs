// ESLint flat config (Next.js 16 dropped `next lint`; run `npm run lint`).
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  {
    // Stated outright: eslint-plugin-react's auto-detect breaks on ESLint 10.
    settings: { react: { version: "19.0" } },
  },
  {
    ignores: [".next/**", "node_modules/**", "out/**", "next-env.d.ts", "scripts/**"],
  },
];

export default config;
