// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

// Records public/og.png, the image link previews show: the hero in the dark
// theme at 1200 by 630. Runs only when asked:
//   KERNSITE_RECORD_OG=1 npx playwright test e2e/og.spec.ts
// then rebuild so the pages name it.
const OUT = resolve(import.meta.dirname, "..", "public", "og.png");

test.use({ viewport: { width: 1200, height: 630 }, colorScheme: "dark" });

test("record the Open Graph image", async ({ page }) => {
  test.skip(!process.env.KERNSITE_RECORD_OG, "set KERNSITE_RECORD_OG=1 to record og.png");
  await page.goto("/kernsite/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".request-counter").evaluate((el) => el.remove());
  await page.screenshot({ path: OUT, clip: { x: 0, y: 0, width: 1200, height: 630 } });
});
