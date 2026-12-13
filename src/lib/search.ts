// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The docs search index's options. The build makes the index with these and
// the docs page loads it with the same ones, as MiniSearch requires.
import type { Options } from "minisearch";

export type SearchDoc = { id: string; title: string; group: string; text: string };
export type SearchHit = { id: string; title: string; group: string };

export const SEARCH_OPTIONS: Options<SearchDoc> = {
  fields: ["title", "text"],
  storeFields: ["title", "group"],
  searchOptions: { boost: { title: 3 }, prefix: true, fuzzy: 0.15 },
};
