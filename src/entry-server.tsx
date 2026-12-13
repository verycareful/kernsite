// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { headTags, PAGE_META } from "./lib/head";
import { DocsRoot } from "./pages/docs/DocsRoot";
import { HomeRoot } from "./pages/home/HomeRoot";
import type { Page } from "./components/Layout";

export { THEME_INIT_SOURCE } from "./theme-init";
export { ABOVE_THE_FOLD_FONTS } from "./styles/fonts";

export type Rendered = { html: string; head: string };

export function render(page: Page): Rendered {
  const app = page === "home" ? <HomeRoot /> : <DocsRoot />;
  return { html: renderToString(app), head: headTags(PAGE_META[page]) };
}
