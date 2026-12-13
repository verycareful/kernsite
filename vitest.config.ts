// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Unit tests run in Node; a test that needs the DOM asks for jsdom with a
// "@vitest-environment jsdom" docblock. The Playwright specs in e2e/ are not
// Vitest files.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "tools/**/*.test.ts"],
    css: false,
  },
});
