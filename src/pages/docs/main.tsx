// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { hydrate } from "../../entry-client";
import type { DocsHtml } from "../../data/docs";
import { DocsRoot } from "./DocsRoot";

// The docs' HTML is not in this script: it is read back from the prerendered
// page, so hydration finds the same markup the server wrote.
function prerenderedHtml(): DocsHtml {
  const html: DocsHtml = {};
  for (const article of document.querySelectorAll<HTMLElement>("article[data-doc]")) {
    const body = article.querySelector(".doc-body");
    if (article.dataset.doc && body) html[article.dataset.doc] = body.innerHTML;
  }
  return html;
}

hydrate(<DocsRoot html={prerenderedHtml()} />);
