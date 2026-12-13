// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The <head> tags that differ per page: title, description, canonical URL,
// Open Graph and structured data. The prerender adds the CSP, the theme
// script and the font preloads in front of these.
import { BASE, SITE_URL } from "../data/repos";

export type PageMeta = { title: string; description: string; url: string };

export const PAGE_META = {
  home: {
    title: "Kern: offline documents for Android and Linux",
    description:
      "Kern opens and edits spreadsheets, documents, slides, PDF and Markdown on your device, with no account, no ads and no network access.",
    url: SITE_URL,
  },
  docs: {
    title: "Kern docs",
    description: "Documentation for Kern Android, Kern Desktop and the kernkraft core.",
    url: `${SITE_URL}docs/`,
  },
} as const satisfies Record<string, PageMeta>;

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// JSON inside <script type="application/ld+json">: a "<" could close the
// element early, so it is written as its escape.
export function jsonLdScript(data: object): string {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}

export function headTags(meta: PageMeta, jsonLd: object[] = []): string {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${meta.url}">`,
    `<link rel="icon" href="${BASE}favicon.svg" type="image/svg+xml">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${meta.url}">`,
    ...jsonLd.map(jsonLdScript),
  ].join("\n    ");
}
