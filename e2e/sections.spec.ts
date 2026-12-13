// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { expect, test } from "@playwright/test";
import { FOLLOW_PATHS } from "../src/pages/home/FollowOneFile";
import { COMPETITORS } from "./helpers";

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });

  test("the Follow one file diagram's words are on the page", async ({ page }) => {
    await page.goto("/kernsite/");
    const section = page.locator("#follow");
    for (const path of FOLLOW_PATHS) {
      const figure = section.locator(`.follow-path-${path.id}`);
      await expect(figure.getByText(path.title)).toBeVisible();
      for (const step of path.steps) await expect(figure.getByText(step.text)).toBeVisible();
    }
  });
});

test("the Follow one file section names no competitor", async ({ page }) => {
  await page.goto("/kernsite/");
  const text = await page.locator("#follow").innerText();
  for (const name of COMPETITORS) expect(text).not.toContain(name);
});
