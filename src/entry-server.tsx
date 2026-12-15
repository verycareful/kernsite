// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { FAQ } from "./data/faq";
import { RELEASES } from "./data/releases";
import { headTags, PAGE_META } from "./lib/head";
import { INTRO_INIT_SOURCE } from "./lib/intro";
import { homeJsonLd } from "./lib/jsonld";
import { DocsRoot } from "./pages/docs/DocsRoot";
import { HomeRoot } from "./pages/home/HomeRoot";
import type { Page } from "./components/Layout";
import type { DocsHtml } from "./data/docs";
import docsJson from "../.content/docs.json?raw";
import { THEME_INIT_SOURCE } from "./theme-init";

export { ABOVE_THE_FOLD_FONTS } from "./styles/fonts";

export type Rendered = { html: string; head: string };

// The page's one inline script, run in <head> before the first paint: the
// theme on every page, and on the home page the hero intro's first step.
export function headScript(page: Page): string {
  return page === "home" ? THEME_INIT_SOURCE + ";" + INTRO_INIT_SOURCE : THEME_INIT_SOURCE;
}

// Every doc's HTML, from the build's rendering (tools/content/render.ts).
export function docsHtml(): DocsHtml {
  const parsed = JSON.parse(docsJson) as { groups: { docs: { slug: string; html: string }[] }[] };
  return Object.fromEntries(parsed.groups.flatMap((g) => g.docs).map((d) => [d.slug, d.html]));
}

export function render(page: Page): Rendered {
  if (page === "home") {
    return {
      html: renderToString(<HomeRoot />),
      head: headTags(PAGE_META.home, homeJsonLd(FAQ, RELEASES)),
    };
  }
  return { html: renderToString(<DocsRoot html={docsHtml()} />), head: headTags(PAGE_META.docs) };
}
