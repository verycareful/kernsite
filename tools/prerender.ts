// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Writes the static pages: renders each page with the SSR build in dist-ssr/
// and fills the two placeholders of Vite's built HTML in dist/. <!--app-->
// takes the rendered page; <!--head--> takes the theme script, the font
// preloads and the page's own head tags. The CSP meta goes first in <head>,
// with the hash of every inline script that runs. The docs images are copied
// to dist/docs/media/. When public/og.png exists (recorded by e2e/og.spec.ts),
// both pages name it as their Open Graph image.
// Usage: node tools/prerender.ts (after vite build and the SSR build).
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { cspFor } from "./csp.ts";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = resolve(ROOT, "dist");
const SSR_ENTRY = resolve(ROOT, "dist-ssr", "entry-server.js");
const ASSETS = "assets";
const BASE = "/kernsite/";
const SITE_URL = "https://verycareful.github.io/kernsite/";
const OG_IMAGE = "og.png";
const OG_SIZE = { width: 1200, height: 630 };

type Page = "home" | "docs";
type ServerEntry = {
  render(page: Page): { html: string; head: string };
  THEME_INIT_SOURCE: string;
  ABOVE_THE_FOLD_FONTS: readonly string[];
};

const PAGES: { page: Page; file: string }[] = [
  { page: "home", file: "index.html" },
  { page: "docs", file: "docs/index.html" },
];

export function fontPreloads(assetNames: string[], fonts: readonly string[]): string[] {
  return fonts.map((font) => {
    const file = assetNames.find((name) => name.startsWith(`${font}-`) && name.endsWith(".woff2"));
    if (!file) throw new Error(`prerender: no built woff2 for ${font} in dist/${ASSETS}`);
    return `<link rel="preload" href="${BASE}${ASSETS}/${file}" as="font" type="font/woff2" crossorigin>`;
  });
}

export function ogImageTags(siteUrl: string): string[] {
  return [
    `<meta property="og:image" content="${siteUrl}${OG_IMAGE}">`,
    `<meta property="og:image:width" content="${OG_SIZE.width}">`,
    `<meta property="og:image:height" content="${OG_SIZE.height}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ];
}

export function fillTemplate(
  template: string,
  parts: { csp: string; headTags: string[]; app: string }
): string {
  for (const marker of ["<head>", "<!--head-->", "<!--app-->"]) {
    if (!template.includes(marker)) throw new Error(`prerender: template has no ${marker}`);
  }
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${parts.csp}">`;
  return template
    .replace("<head>", `<head>\n    ${cspMeta}`)
    .replace("<!--head-->", parts.headTags.join("\n    "))
    .replace("<!--app-->", () => parts.app);
}

async function main(): Promise<void> {
  const entry = (await import(pathToFileURL(SSR_ENTRY).href)) as ServerEntry;
  const assetNames = readdirSync(resolve(DIST, ASSETS));
  const preloads = fontPreloads(assetNames, entry.ABOVE_THE_FOLD_FONTS);
  const themeScript = entry.THEME_INIT_SOURCE;
  const og = existsSync(resolve(DIST, OG_IMAGE)) ? ogImageTags(SITE_URL) : [];

  for (const { page, file } of PAGES) {
    const path = resolve(DIST, file);
    const { html, head } = entry.render(page);
    const out = fillTemplate(readFileSync(path, "utf8"), {
      csp: cspFor([themeScript]),
      headTags: [`<script>${themeScript}</script>`, ...preloads, head, ...og],
      app: html,
    });
    writeFileSync(path, out);
    console.log(`prerendered ${file}`);
  }

  // The images the docs show, fetched with them into .content/media/.
  const media = resolve(ROOT, ".content", "media");
  if (existsSync(media)) cpSync(media, resolve(DIST, "docs", "media"), { recursive: true });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
