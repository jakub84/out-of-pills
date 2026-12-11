import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Shared components reach data changes only through the workspace context, so the demo
    // can never call a server action through a dialog.
    files: ["src/components/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/*/actions"],
              message: "Use useWorkspaceActions() from the workspace context instead.",
            },
          ],
        },
      ],
    },
  },
  {
    // Demo mode never writes to Supabase (AGENTS.md): demo code cannot import a Supabase client,
    // the data access layer or the server actions. Overrides the rule above for src/components/demo.
    // Brackets are escaped: unescaped, `[locale]` would be a glob character class.
    files: ["src/lib/demo/**", "src/components/demo/**", "src/app/\\[locale\\]/demo/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/supabase/*", "@supabase/*"],
              message: "Demo mode never talks to Supabase; keep demo data in the demo store.",
            },
            {
              group: ["@/lib/*/actions", "@/lib/*/dal"],
              message: "Demo mode uses the demo mutations and state, not the server actions or the DAL.",
            },
          ],
        },
      ],
    },
  },
  {
    // User-facing text lives in src/lib/i18n/messages/{en,pl}.ts (AGENTS.md): flags bare JSX
    // text, so new English can't slip into a component. Only punctuation and symbols may stay.
    files: ["src/components/**/*.tsx", "src/app/**/*.tsx"],
    rules: {
      "react/jsx-no-literals": [
        "error",
        { noStrings: false, allowedStrings: ["·", "+", ":", ".", "(", ")", "–", "—", "…"] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
