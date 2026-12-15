// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { expect, test } from "./fixtures";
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

test.describe("where motion is welcome", () => {
  test.use({ reducedMotion: "no-preference" });

  test("the Follow one file dot reaches each step after the one before", async ({ page }) => {
    await page.goto("/kernsite/");
    await page.locator("#follow").scrollIntoViewIfNeeded();
    await expect(page.locator(".follow-paths")).toHaveAttribute("data-live", "");
    for (const path of FOLLOW_PATHS) {
      const timings = await page
        .locator(`.follow-path-${path.id} .follow-step`)
        .evaluateAll((steps) =>
          steps.map((step) => {
            const card = getComputedStyle(step.querySelector(".follow-card")!);
            const hop = step.querySelector(".follow-hop");
            const dot = hop ? getComputedStyle(hop, "::before") : getComputedStyle(step, "::after");
            return {
              card: card.animationName,
              cardAt: parseFloat(card.animationDelay),
              dot: dot.animationName,
              dotAt: parseFloat(dot.animationDelay),
            };
          })
        );
      expect(timings.length, path.id).toBe(path.steps.length);
      timings.forEach((step, index) => {
        expect(step.card, `${path.id} card ${index + 1}`).toBe("follow-here");
        if (index === 0) return;
        const before = timings[index - 1]!;
        expect(step.dot, `${path.id} dot ${index + 1}`).toMatch(/^follow-(out|back|stay)$/);
        expect(step.dotAt, `${path.id} dot ${index + 1}`).toBeGreaterThan(before.cardAt);
        expect(step.cardAt, `${path.id} card ${index + 1}`).toBeGreaterThan(step.dotAt);
      });
    }
  });
});
