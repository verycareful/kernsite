// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Checks the built pages in dist/. They exist only after `npm run build`;
// tools/gates.sh builds first and sets KERNSITE_REQUIRE_DIST=1, so a missing
// build fails there instead of being skipped.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { scriptHash } from "./csp.ts";
import { ogImageTags } from "./prerender.ts";

const DIST = resolve(import.meta.dirname, "../dist");
const PAGES = ["index.html", "docs/index.html"];
const built = PAGES.every((p) => existsSync(resolve(DIST, p)));
const required = process.env.KERNSITE_REQUIRE_DIST === "1";

function read(page: string): string {
  return readFileSync(resolve(DIST, page), "utf8");
}

function inlineScripts(html: string): { attrs: string; body: string }[] {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter((m) => !/\bsrc=/.test(m[1]!))
    .map((m) => ({ attrs: m[1]!, body: m[2]! }));
}

test.runIf(required)("the build exists", () => {
  expect(built, "dist/ is missing: run npm run build").toBe(true);
});

describe.skipIf(!built)("prerendered pages", () => {
  for (const page of PAGES) {
    describe(page, () => {
      test("the CSP meta is the first element in <head>", () => {
        const head = read(page).match(/<head>\s*([\s\S]*?)<\/head>/)![1]!;
        expect(head.replace(/^(<!--[\s\S]*?-->\s*)*/, "")).toMatch(
          /^<meta http-equiv="Content-Security-Policy" content="[^"]+">/
        );
      });

      test("the only executable inline script is the head script, hashed in the CSP", () => {
        const html = read(page);
        const scripts = inlineScripts(html).filter(
          (s) => !s.attrs.includes('type="application/ld+json"')
        );
        expect(scripts).toHaveLength(1);
        expect(scripts[0]!.body).toContain("kernsite-theme");
        // The intro starts only on the home page, where the hero is.
        if (page === "index.html") expect(scripts[0]!.body).toContain("kernsite-intro");
        else expect(scripts[0]!.body).not.toContain("kernsite-intro");
        const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)![1]!;
        expect(csp).toContain(scriptHash(scripts[0]!.body));
      });

      test("the app and its nav are in the raw HTML", () => {
        const html = read(page);
        expect(html).not.toContain("<!--app-->");
        expect(html).not.toContain("<!--head-->");
        expect(html).toMatch(/<h1[^>]*>[^<]+/);
        for (const label of ["Android", "Linux", "Docs", "Source"]) {
          expect(html).toMatch(new RegExp(`<nav[\\s\\S]*>${label}</a>[\\s\\S]*</nav>`));
        }
      });

      test("no style attribute and no other origin in any src or href", () => {
        const html = read(page);
        expect(html).not.toMatch(/\sstyle="/);
        for (const m of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
          const url = m[1]!;
          if (/^https?:/.test(url)) {
            // Links out are anchors, and the canonical URL names the page
            // itself; neither is loaded.
            const tag = html.slice(html.lastIndexOf("<", m.index!), m.index!);
            expect(tag, url).toMatch(/^<a\b|^<link rel="canonical"/);
          }
        }
      });

      test("above-the-fold fonts are preloaded from the site", () => {
        const preloads = [...read(page).matchAll(/<link rel="preload"[^>]*>/g)].map((m) => m[0]);
        expect(preloads.length).toBeGreaterThan(0);
        for (const link of preloads) {
          expect(link).toMatch(/href="\/kernsite\/assets\/[^"]+\.woff2"/);
          expect(link).toContain('as="font"');
          expect(link).toContain("crossorigin");
        }
      });
    });
  }

  test("every image the docs show is in dist/docs/media", () => {
    const html = read("docs/index.html");
    const images = [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]!);
    expect(images.length).toBeGreaterThan(0);
    for (const src of images) {
      expect(src).toMatch(/^\/kernsite\/docs\/media\//);
      expect(existsSync(resolve(DIST, src.replace(/^\/kernsite\//, ""))), src).toBe(true);
    }
  });
});

describe("the Open Graph image", () => {
  test("is named by absolute URL with its size and a large card", () => {
    expect(ogImageTags("https://verycareful.github.io/kernsite/")).toEqual([
      '<meta property="og:image" content="https://verycareful.github.io/kernsite/og.png">',
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      '<meta name="twitter:card" content="summary_large_image">',
    ]);
  });

  test.runIf(built)("the pages name it only when the build has it", () => {
    const has = existsSync(resolve(DIST, "og.png"));
    for (const page of PAGES) expect(read(page).includes('property="og:image"')).toBe(has);
  });
});
