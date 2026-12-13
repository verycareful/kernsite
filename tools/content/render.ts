// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Renders every fetched doc for the docs page: .content/docs.json (the tree
// and each doc's HTML), .content/search.json (the search index) and
// .content/highlight.css (the code colour classes the HTML uses), with
// .content/docs-meta.json holding the tree alone for the page's script.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import MiniSearch from "minisearch";
import type { DocMeta, DocsMeta, GroupMeta } from "../../src/data/docs.ts";
import { SEARCH_OPTIONS, type SearchDoc } from "../../src/lib/search.ts";
import { GROUPS } from "./config.ts";
import type { FetchedDoc } from "./fetch.ts";
import { highlightCss } from "./highlight.ts";
import {
  pickSections,
  renderDoc,
  stripBadgeBlock,
  type Media,
  type RenderContext,
} from "./markdown.ts";

export type DocEntry = DocMeta & { html: string };

export type DocsJson = { groups: (Omit<GroupMeta, "docs"> & { docs: DocEntry[] })[] };

export type Rendered = { docs: DocsJson; search: object; css: string; media: Media[] };

function sourceOf(doc: FetchedDoc): { md: string; promote: boolean } {
  const md = doc.sections ? pickSections(doc.markdown, doc.sections) : doc.markdown;
  return { md: stripBadgeBlock(md), promote: Boolean(doc.sections && !doc.sections.includes("")) };
}

// "<repo>:<path>" for every file the site carries, and, for a file cut into
// several docs, "<repo>:<path>#<anchor>" for each heading, so links find the
// doc holding the section they point at.
export function onSiteMap(docs: FetchedDoc[], anchors: Map<string, string[]>): Map<string, string> {
  const map = new Map<string, string>();
  for (const doc of docs) {
    const key = `${doc.repoName}:${doc.path}`;
    if (!map.has(key)) map.set(key, doc.slug);
    if (doc.sections) {
      for (const anchor of anchors.get(doc.slug) ?? []) map.set(`${key}#${anchor}`, doc.slug);
    }
  }
  return map;
}

function githubUrl(doc: FetchedDoc, firstAnchor: string | undefined): string {
  const anchor = doc.sections && !doc.sections.includes("") && firstAnchor ? `#${firstAnchor}` : "";
  return `https://github.com/${doc.repoName}/blob/${doc.ref}/${doc.path}${anchor}`;
}

export function renderAll(docs: FetchedDoc[]): Rendered {
  const sources = new Map(docs.map((doc) => [doc.slug, sourceOf(doc)]));
  const context = (doc: FetchedDoc, onSite: Map<string, string>): RenderContext => ({
    repo: doc.repoName,
    ref: doc.ref,
    path: doc.path,
    slug: doc.slug,
    onSite,
    promote: sources.get(doc.slug)!.promote,
  });

  // The first pass only learns each doc's heading ids.
  const anchors = new Map<string, string[]>();
  for (const doc of docs) {
    anchors.set(doc.slug, renderDoc(sources.get(doc.slug)!.md, context(doc, new Map())).anchors);
  }
  const onSite = onSiteMap(docs, anchors);

  const groups: DocsJson["groups"] = GROUPS.map((g) => ({ id: g.id, title: g.title, docs: [] }));
  const searchDocs: SearchDoc[] = [];
  const media = new Map<string, Media>();
  for (const doc of docs) {
    const rendered = renderDoc(sources.get(doc.slug)!.md, context(doc, onSite));
    const group = groups.find((g) => g.id === doc.group)!;
    group.docs.push({
      slug: doc.slug,
      title: doc.title,
      repo: doc.repoName,
      path: doc.path,
      ref: doc.ref,
      isTag: doc.isTag,
      githubUrl: githubUrl(doc, rendered.anchors[0]),
      html: rendered.html,
      toc: rendered.toc,
    });
    searchDocs.push({
      id: doc.slug,
      title: rendered.title || doc.title,
      group: group.title,
      text: rendered.text,
    });
    for (const item of rendered.media) media.set(`${item.repo}@${item.ref}:${item.path}`, item);
  }

  const index = new MiniSearch<SearchDoc>(SEARCH_OPTIONS);
  index.addAll(searchDocs);
  return {
    docs: { groups },
    search: index.toJSON(),
    css: highlightCss(),
    media: [...media.values()],
  };
}

// The tree without the HTML, for the docs page's script.
export function docsMeta(docs: DocsJson): DocsMeta {
  return {
    groups: docs.groups.map((g) => ({
      ...g,
      docs: g.docs.map(({ html: _html, ...meta }) => meta),
    })),
  };
}

export function writeRendered(rendered: Rendered, dir: string): void {
  writeFileSync(resolve(dir, "docs.json"), JSON.stringify(rendered.docs) + "\n");
  writeFileSync(resolve(dir, "docs-meta.json"), JSON.stringify(docsMeta(rendered.docs)) + "\n");
  writeFileSync(resolve(dir, "search.json"), JSON.stringify(rendered.search) + "\n");
  writeFileSync(resolve(dir, "highlight.css"), rendered.css + "\n");
}
