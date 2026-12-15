// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { expect, test } from "./fixtures";

const HOME = "/kernsite/";
const counter = (page: import("./fixtures").Page) => page.locator(".request-counter");

test("the counter reads 0 after load and counts a later request", async ({ page }) => {
  await page.goto(HOME);
  await expect(counter(page)).toHaveText("requests since this page loaded: 0");
  await page.evaluate(() => {
    const img = document.createElement("img");
    img.src = "/kernsite/favicon.svg?x";
    document.body.append(img);
  });
  await expect(counter(page)).toHaveText("requests since this page loaded: 1");
});

test("a back/forward cache restore keeps the count", async ({ page }) => {
  await page.goto(HOME);
  await expect(counter(page)).toHaveText("requests since this page loaded: 0");
  await page.evaluate(() => {
    const img = document.createElement("img");
    img.src = "/kernsite/favicon.svg?x";
    document.body.append(img);
  });
  await expect(counter(page)).toHaveText("requests since this page loaded: 1");
  await page.evaluate(() => Object.assign(window, { kernBeforeLeaving: true }));
  await page.goto("/kernsite/docs/");
  await page.goBack();
  // The browser decides whether to restore from the back/forward cache. A
  // restored page still holds the flag and must keep its count; a page loaded
  // afresh is a new page and counts from 0.
  const restored = await page.evaluate(() => "kernBeforeLeaving" in window);
  await expect(counter(page)).toHaveText(`requests since this page loaded: ${restored ? 1 : 0}`);
});

test("a pageshow from the back/forward cache does not reset the count", async ({ page }) => {
  await page.goto(HOME);
  await expect(counter(page)).toHaveText("requests since this page loaded: 0");
  await page.evaluate(() => {
    const img = document.createElement("img");
    img.src = "/kernsite/favicon.svg?y";
    document.body.append(img);
  });
  await expect(counter(page)).toHaveText("requests since this page loaded: 1");
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))
  );
  await expect(counter(page)).toHaveText("requests since this page loaded: 1");
});

test("Get Kern leads to the platforms", async ({ page }) => {
  await page.goto(HOME);
  await page.getByRole("link", { name: "Get Kern" }).click();
  await expect(page).toHaveURL(/#get$/);
  await expect(page.getByRole("heading", { name: "Kern for Android" })).toBeInViewport();
});

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });

  test("the headline and trust strip are in the HTML, the counter is not shown", async ({
    page,
  }) => {
    await page.goto(HOME);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your documents stay on your device."
    );
    await expect(
      page.getByRole("list", { name: "What Kern does not do" }).getByRole("link")
    ).toHaveCount(6);
    await expect(counter(page)).toBeHidden();
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  // Every animation still running, by name and target.
  const runningAnimations = (page: import("./fixtures").Page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.playState === "running")
        .map((a) => {
          const target = (a.effect as KeyframeEffect | null)?.target;
          const name = a instanceof CSSAnimation ? a.animationName : a.constructor.name;
          return `${name} on ${target?.getAttribute("class") ?? target?.tagName ?? "?"}`;
        })
    );

  test("nothing moves on the home page, even once it is scrolled through", async ({ page }) => {
    await page.goto(HOME);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await page.locator("#follow").scrollIntoViewIfNeeded();
    await page.locator(".faq summary").first().click();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(await runningAnimations(page)).toEqual([]);
  });

  test("nothing moves on the docs page", async ({ page }) => {
    await page.goto("/kernsite/docs/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    expect(await runningAnimations(page)).toEqual([]);
  });

  test("the trail's marks have no running animation", async ({ page }) => {
    await page.goto(HOME);
    const { reduced, running } = await page.evaluate(() => ({
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      running: document
        .getAnimations()
        .filter((a) => a.playState === "running")
        .map((a) => {
          const target = (a.effect as KeyframeEffect | null)?.target;
          const name = a instanceof CSSAnimation ? a.animationName : a.constructor.name;
          return `${name} on ${target?.getAttribute("class") ?? target?.tagName ?? "?"}`;
        }),
    }));
    // The browser has to report the emulated preference, or the page is not
    // being tested under reduced motion at all.
    expect(reduced, "prefers-reduced-motion: reduce matches").toBe(true);
    expect(running).toEqual([]);
  });
});
