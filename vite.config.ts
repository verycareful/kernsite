// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site is served from https://verycareful.github.io/kernsite/, so every
// asset URL carries this prefix.
export const BASE = "/kernsite/";

export default defineConfig({
  base: BASE,
  plugins: [react()],
  build: {
    // Fonts and icons stay separate files: an inlined data: URL would need
    // font-src data:, which the CSP does not allow.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, "index.html"),
        docs: resolve(import.meta.dirname, "docs/index.html"),
      },
    },
  },
});
