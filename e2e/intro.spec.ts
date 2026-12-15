// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The hero intro, on a first visit. Every other spec starts after it (see
// e2e/fixtures.ts), so this file uses Playwright's own test.
import { expect, test, type Page } from "@playwright/test";

const HOME = "/kernsite/";
const intro = (page: Page) => page.evaluate(() => document.documentElement.dataset.intro ?? null);

// Waits for the page's script to take the intro over. A script that starts
// too late shows the hero at once ("done") instead of playing.
async function started(page: Page): Promise<string | null> {
  await expect.poll(() => intro(page)).not.toBe("pending");
  return intro(page);
}

test("plays once, then leaves the hero at rest", async ({ page }) => {
  await page.goto(HOME);
  expect(["running", "done"]).toContain(await started(page));
  await expect.poll(() => intro(page), { timeout: 6000 }).toBe("done");
  await expect(page.locator(".hero h1")).toBeVisible();
  await expect(page.locator(".trail-logo").first()).toBeHidden();
  // Nothing in the hero is still moving on the clock. Scroll-driven
  // animations elsewhere on the page count as running whenever they exist.
  const running = await page.evaluate(
    () =>
      document.getAnimations().filter((a) => {
        const target = (a.effect as KeyframeEffect | null)?.target;
        return (
          a.playState === "running" &&
          a.timeline === document.timeline &&
          target instanceof Element &&
          target.closest(".hero") !== null
        );
      }).length
  );
  expect(running).toBe(0);
});

test("does not play again in the same tab session", async ({ page }) => {
  await page.goto(HOME);
  await expect.poll(() => intro(page)).not.toBeNull();
  await page.reload();
  expect(await intro(page)).toBeNull();
});

test("a key press skips to the end", async ({ page }) => {
  await page.goto(HOME);
  test.skip((await started(page)) !== "running", "the page's script started too late to play");
  await page.keyboard.press("Shift");
  await expect.poll(() => intro(page), { timeout: 1000 }).toBe("done");
  await expect(page.getByRole("link", { name: "Get Kern" })).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("does not play", async ({ page }) => {
    await page.goto(HOME);
    expect(await intro(page)).toBeNull();
    await expect(page.locator(".hero h1")).toBeVisible();
  });
});

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });

  test("the hero shows straight away", async ({ page }) => {
    await page.goto(HOME);
    await expect(page.locator(".hero h1")).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-intro", /.*/);
  });
});

test("the hero still shows when the page's script never loads", async ({ page }) => {
  await page.route("**/assets/*.js", (route) => route.abort());
  await page.goto(HOME);
  expect(await intro(page)).toBe("pending");
  await expect(page.locator(".hero h1")).toBeVisible({ timeout: 4000 });
  await expect(page.getByRole("link", { name: "Get Kern" })).toBeVisible();
});
