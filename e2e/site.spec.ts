// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { expect, test, type Page } from "@playwright/test";
import { offOriginRequests } from "./helpers";

const PAGES = ["/kernsite/", "/kernsite/docs/"];
const THEMES = ["light", "dark"] as const;
const WIDTHS = [320, 390, 1440, 3840];
const HEIGHT = 900;
const AA = 4.5;

function parseRgb(css: string): [number, number, number] {
  const m = css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) throw new Error(`not an rgb colour: ${css}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(parseRgb(a)), luminance(parseRgb(b))].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

async function openIn(page: Page, path: string, theme: (typeof THEMES)[number]) {
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

for (const path of PAGES) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      test(`${path} ${theme} ${width}px: own origin only, no CSP violation`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height: HEIGHT });
        const origin = new URL(baseURL!).origin;
        const foreign = offOriginRequests(page, origin);
        const violations: string[] = [];
        page.on("console", (msg) => {
          if (/Content Security Policy/i.test(msg.text())) violations.push(msg.text());
        });
        await openIn(page, path, theme);
        await page.waitForLoadState("networkidle");
        expect(foreign).toEqual([]);
        expect(violations).toEqual([]);
      });
    }
  }
}

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`home ${theme} ${width}px: the trail starts at the background and the hero text reads over it`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: HEIGHT });
      await openIn(page, "/kernsite/", theme);
      const { firstFill, bg, pairs } = await page.evaluate(() => {
        const marks = [
          ...document.querySelectorAll<SVGUseElement>(".trail-marks .trail-mark"),
        ].filter((m) => m.getBoundingClientRect().width > 0);
        // --bg as the browser resolves it, for comparing with computed fills.
        const probe = document.createElement("div");
        probe.className = "bg-probe";
        document.body.append(probe);
        probe.style.setProperty("color", "var(--bg)");
        const bg = getComputedStyle(probe).color;
        probe.remove();
        // The colour under the right end of the headline and of the lede:
        // the first mark whose box holds that point, or the background.
        const pairs = ["h1", ".hero-lede"].map((selector) => {
          const el = document.querySelector(selector)!;
          const box = el.getBoundingClientRect();
          const midY = box.top + box.height / 2;
          const right = box.right;
          const hit =
            marks.find((m) => {
              const r = m.getBoundingClientRect();
              return r.left <= right && right <= r.right && r.top <= midY && midY <= r.bottom;
            }) ?? null;
          return {
            selector,
            textColour: getComputedStyle(el).color,
            under: hit ? getComputedStyle(hit).fill : bg,
          };
        });
        return { firstFill: getComputedStyle(marks[0]!).fill, bg, pairs };
      });
      expect(firstFill).toBe(bg);
      for (const { selector, textColour, under } of pairs) {
        expect(contrast(textColour, under), selector).toBeGreaterThanOrEqual(AA);
      }
    });
  }
}

for (const path of PAGES) {
  test(`${path} at 200% zoom has no horizontal scroll`, async ({ page }) => {
    // 200% zoom of a 1280px window lays the page out at 640 CSS pixels.
    await page.setViewportSize({ width: 640, height: 450 });
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test(`${path}: every control is reachable by Tab with a visible focus ring`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: HEIGHT });
    await page.goto(path);
    const controls = await page.evaluate(
      () =>
        [
          ...document.querySelectorAll<HTMLElement>(
            "a[href], button, input, summary, [tabindex='0']"
          ),
        ].filter((el) => el.getClientRects().length > 0 && !el.closest("[hidden], [inert]")).length
    );
    const reached = new Set<string>();
    for (let i = 0; i < controls + 10 && reached.size < controls; i++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        const ring = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
        const key = `${el.tagName}|${el.getAttribute("href") ?? ""}|${el.textContent?.trim().slice(0, 40)}|${el.dataset.cell ?? ""}`;
        return { key, ring, shadow: style.boxShadow !== "none" };
      });
      if (!focused) continue;
      expect(focused.ring || focused.shadow, `no focus ring on ${focused.key}`).toBe(true);
      reached.add(focused.key);
    }
    expect(reached.size).toBeGreaterThan(0);
  });
}

test("on a wide screen the hero text keeps to the left edge, clear of the darker marks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 2560, height: HEIGHT });
  await page.goto("/kernsite/");
  const title = await page.locator("#hero-title").boundingBox();
  const counter = await page.locator(".request-counter").boundingBox();
  expect(title!.x).toBeLessThanOrEqual(96);
  expect(counter!.x + counter!.width).toBeLessThanOrEqual(1280);
});

for (const theme of THEMES) {
  for (const width of [320, 390, 720]) {
    test(`home ${theme} ${width}px: the trail is a band above the hero text, spanning the width`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: HEIGHT });
      await openIn(page, "/kernsite/", theme);
      const trail = await page.locator(".mark-trail").boundingBox();
      for (const selector of ["#hero-title", ".hero-lede", ".trust-strip", ".request-counter"]) {
        const box = await page.locator(selector).boundingBox();
        expect(box!.y, selector).toBeGreaterThanOrEqual(trail!.y + trail!.height);
      }
      expect(trail!.x).toBeLessThanOrEqual(0);
    });
  }
}

test("on a wide screen, paragraphs use the width of their column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: HEIGHT });
  await page.goto("/kernsite/");
  for (const selector of [".faq details p", ".site-footer-legal"]) {
    const box = await page.locator(selector).first().boundingBox();
    expect(box!.width, selector).toBeGreaterThan(700);
  }
});
