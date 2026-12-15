// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { expect, skipIntro, test } from "./fixtures";

const HOME = "/kernsite/";
const releases = JSON.parse(readFileSync(".content/releases.json", "utf8"));

test("the phone demo, by keyboard only, saves B3 and changes nothing else", async ({ page }) => {
  await page.goto(HOME);
  const counter = page.locator(".request-counter");
  await expect(counter).toHaveText("requests since this page loaded: 0");

  const grid = page.getByRole("grid");
  const cells = grid.locator("[data-cell]");
  const before = await cells.allTextContents();

  const save = page.getByRole("button", { name: "Save" });
  await save.focus();
  await page.keyboard.press("Tab");
  await expect(grid.locator('[data-cell="B2"]')).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(grid.locator('[data-cell="B3"]')).toBeFocused();
  await page.keyboard.type("120");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Shift+Tab");
  await expect(save).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toHaveText(
    "Saved to /Download/budget.xlsx"
  );
  const after = await cells.allTextContents();
  const names = await cells.evaluateAll((els) => els.map((e) => e.getAttribute("data-cell")));
  names.forEach((name, i) => {
    if (name === "B3") expect(after[i]).toBe("120");
    else expect(after[i]).toBe(before[i]);
  });
  await expect(counter).toHaveText("requests since this page loaded: 0");
});

test("on a touch phone, a tap opens a cell and the typed number replaces it", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await skipIntro(context);
  const page = await context.newPage();
  await page.goto(HOME);
  const grid = page.getByRole("grid");
  await grid.locator('[data-cell="B4"]').tap();
  const editor = page.getByRole("textbox", { name: "Edit B4" });
  await expect(editor).toBeFocused();
  await page.keyboard.type("55");
  await page.keyboard.press("Enter");
  await expect(grid.locator('[data-cell="B4"]')).toHaveText("55");
  await page.getByRole("button", { name: "Save" }).tap();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toHaveText(
    "Saved to /Download/budget.xlsx"
  );
  await context.close();
});

test("the download link is the release APK with its label", async ({ page }) => {
  await page.goto(HOME);
  const link = page.locator("#android a.button");
  await expect(link).toHaveAttribute("href", releases.android.assets.apk);
  await expect(link).toContainText("alpha, debug build");
  await expect(link).toContainText("Android 8.0 or later");
});
