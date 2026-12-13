// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { headTags, PAGE_META } from "./lib/head";
import { DocsRoot } from "./pages/docs/DocsRoot";
import { HomeRoot } from "./pages/home/HomeRoot";
import type { Page } from "./components/Layout";
import type { DocsHtml } from "./data/docs";
import docsJson from "../.content/docs.json?raw";

export { THEME_INIT_SOURCE } from "./theme-init";
export { ABOVE_THE_FOLD_FONTS } from "./styles/fonts";

export type Rendered = { html: string; head: string };

// Every doc's HTML, from the build's rendering (tools/content/render.ts).
export function docsHtml(): DocsHtml {
  const parsed = JSON.parse(docsJson) as { groups: { docs: { slug: string; html: string }[] }[] };
  return Object.fromEntries(parsed.groups.flatMap((g) => g.docs).map((d) => [d.slug, d.html]));
}

export function render(page: Page): Rendered {
  const app = page === "home" ? <HomeRoot /> : <DocsRoot html={docsHtml()} />;
  return { html: renderToString(app), head: headTags(PAGE_META[page]) };
}
