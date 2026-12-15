// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The start of every page's one inline script (headScript() in
// src/entry-server.tsx): it sets <html data-theme> before the first paint, so
// a page never flashes the wrong theme. The prerender inlines that script in
// <head> and puts its SHA-256 in the CSP, so any change to it is picked up by
// both. It mirrors resolveTheme() in src/lib/theme.ts.
import { DARK_QUERY, THEME_KEY } from "./lib/theme";

export const THEME_INIT_SOURCE =
  `(function(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}` +
  `if(t!=="dark"&&t!=="light")t=matchMedia("${DARK_QUERY}").matches?"dark":"light";` +
  `document.documentElement.dataset.theme=t})()`;
