// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The docs page against the build. Release tags come from .content/, the
// content that build was made from, fixtures or live.
import { expect, test } from "@playwright/test";
import meta from "../.content/docs-meta.json" with { type: "json" };
import releases from "../.content/releases.json" with { type: "json" };
import { offOriginRequests } from "./helpers";

const DOCS = "/kernsite/docs/";
const ORIGIN = "http://localhost:4173";

test("every doc is in the tree under its group, in config order", async ({ page }) => {
  await page.goto(DOCS);
  const tree = page.getByRole("navigation", { name: "Docs" });
  for (const group of meta.groups) {
    const section = tree.locator("section", {
      has: page.getByRole("heading", { name: group.title }),
    });
    await expect(section.getByRole("link")).toHaveText(group.docs.map((d) => d.title));
  }
});

test("#kern-architecture shows the doc, its source line and its contents", async ({ page }) => {
  await page.goto(`${DOCS}#kern-architecture`);
  const article = page.locator("article#kern-architecture");
  await expect(article).toBeVisible();
  await expect(page.locator("article#kern-readme")).toBeHidden();
  await expect(article.locator("h1")).toBeVisible();
  const tag = releases.android.tag;
  await expect(article.locator(".doc-source")).toHaveText(
    `kern-android · docs/architecture.md · ${tag} · view on GitHub`
  );
  await expect(article.getByRole("link", { name: "view on GitHub" })).toHaveAttribute(
    "href",
    `https://github.com/verycareful/kern-android/blob/${tag}/docs/architecture.md`
  );
  const doc = meta.groups.flatMap((g) => g.docs).find((d) => d.slug === "kern-architecture")!;
  const toc = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
  await expect(toc).toHaveText(doc.toc.map((t) => t.text));
});

test("kernkraft's source line names its ref", async ({ page }) => {
  await page.goto(`${DOCS}#kernkraft-readme`);
  await expect(page.locator("article#kernkraft-readme .doc-source")).toContainText(
    `kernkraft · README.md · ${releases.core.ref}`
  );
});

test("search lists kern-desktop's Testing section first, and Enter opens it", async ({ page }) => {
  await page.goto(DOCS);
  const box = page.getByRole("searchbox", { name: "Search the docs" });
  await box.fill("WebKitWebDriver");
  await expect(
    page.getByRole("list", { name: "Search results" }).getByRole("link").first()
  ).toContainText("Testing");
  await box.press("Enter");
  await expect(page).toHaveURL(/#desktop-testing$/);
  await expect(page.locator("article#desktop-testing")).toBeVisible();
});

test("a section anchor opens its doc at the heading", async ({ page }) => {
  await page.goto(`${DOCS}#desktop-installing--installing`);
  await expect(page.locator("article#desktop-installing")).toBeVisible();
});

test("at 390 px the tree is behind a Contents button", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(DOCS);
  const tree = page.getByRole("navigation", { name: "Docs" });
  await expect(tree).toBeHidden();
  await page.getByRole("button", { name: "Contents" }).click();
  await expect(tree).toBeVisible();
});

test("the docs page makes no request off its origin", async ({ page }) => {
  const off = offOriginRequests(page, ORIGIN);
  await page.goto(`${DOCS}#kern-readme`);
  await page.getByRole("searchbox", { name: "Search the docs" }).fill("pdf");
  await page.goto(`${DOCS}#desktop-testing`);
  await page.waitForLoadState("networkidle");
  expect(off).toEqual([]);
});
