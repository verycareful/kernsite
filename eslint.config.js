// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";

// The served pages make no request of their own: these globals are errors in
// page code. tools/ runs at build time and is exempt.
const NO_NETWORK = "The Kern site makes no network requests.";
const bannedGlobals = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"].map((name) => ({
  name,
  message: NO_NETWORK,
}));

export default tseslint.config(
  {
    ignores: [
      "dist",
      "dist-ssr",
      ".content",
      "node_modules",
      "test-results",
      "playwright-report",
      "local",
      "tools",
    ],
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["src/**/*.{ts,tsx}", "e2e/**/*.ts", "*.ts", "*.js"],
    languageOptions: { ecmaVersion: 2023, sourceType: "module" },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-hooks/set-state-in-effect": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
      "no-restricted-globals": ["error", ...bannedGlobals],
      "no-restricted-properties": [
        "error",
        ...["window", "globalThis", "self"].flatMap((object) =>
          bannedGlobals.map(({ name, message }) => ({ object, property: name, message }))
        ),
        { object: "navigator", property: "sendBeacon", message: NO_NETWORK },
      ],
    },
  },
  {
    // Page code loads everything up front: no code split off for later, no
    // image held back for later, and no style attribute (the CSP's style-src
    // 'self' blocks every one).
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "ImportExpression", message: "No dynamic import() in page code." },
        {
          selector: "JSXAttribute[name.name='loading'][value.value='lazy']",
          message: "No loading=lazy: every image loads with the page.",
        },
        {
          selector: "JSXAttribute[name.name='style']",
          message: "No style attribute: the CSP allows styles from files only.",
        },
      ],
    },
  },
  {
    // Playwright fixtures call a parameter named "use", which is not a hook.
    files: ["e2e/**/*.ts"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  }
);
