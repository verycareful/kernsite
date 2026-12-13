// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The docs tree as the build wrote it (tools/content/render.ts): every doc's
// place, source and table of contents, without its HTML. The HTML is in the
// prerendered page; only the server build reads it from docs.json.
import meta from "../../.content/docs-meta.json";

export type TocEntry = { id: string; text: string; depth: 2 | 3 };

export type DocMeta = {
  slug: string;
  title: string;
  repo: string;
  path: string;
  ref: string;
  isTag: boolean;
  githubUrl: string;
  toc: TocEntry[];
};

export type GroupMeta = { id: string; title: string; docs: DocMeta[] };

export type DocsMeta = { groups: GroupMeta[] };

// slug -> the doc's HTML.
export type DocsHtml = Record<string, string>;

export const DOCS_META = meta as DocsMeta;

export const DEFAULT_DOC = "kern-readme";
