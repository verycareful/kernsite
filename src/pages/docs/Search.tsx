// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Search over every doc, from an index built into this script: typing never
// sends a request. Enter opens the first result.
import MiniSearch from "minisearch";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { SEARCH_OPTIONS, type SearchDoc, type SearchHit } from "../../lib/search";
import serialised from "../../../.content/search.json?raw";

const MAX_RESULTS = 8;

let index: MiniSearch<SearchDoc> | null = null;

// The index is parsed on the first search, not when the page loads.
function searchIndex(): MiniSearch<SearchDoc> {
  index ??= MiniSearch.loadJSON<SearchDoc>(serialised, SEARCH_OPTIONS);
  return index;
}

export function searchDocs(query: string): SearchHit[] {
  if (query.trim().length < 2) return [];
  return (searchIndex().search(query) as unknown as SearchHit[]).slice(0, MAX_RESULTS);
}

export function Search({ onOpen }: { onOpen: (slug: string) => void }) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const listId = useId();
  const hits = useMemo(() => searchDocs(query), [query]);

  function open(slug: string) {
    setQuery("");
    onOpen(slug);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && hits[0]) {
      event.preventDefault();
      open(hits[0].id);
    } else if (event.key === "Escape") {
      setQuery("");
    }
  }

  return (
    <div className="docs-search" role="search">
      <label className="visually-hidden" htmlFor={inputId}>
        Search the docs
      </label>
      <input
        id={inputId}
        type="search"
        placeholder="Search the docs"
        autoComplete="off"
        spellCheck={false}
        value={query}
        aria-controls={listId}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <ul
        id={listId}
        className="docs-search-results"
        aria-label="Search results"
        hidden={hits.length === 0}
      >
        {hits.map((hit) => (
          <li key={hit.id}>
            <a href={`#${hit.id}`} onClick={() => setQuery("")}>
              <span className="docs-search-title">{hit.title}</span>
              <span className="docs-search-group">{hit.group}</span>
            </a>
          </li>
        ))}
      </ul>
      {query.trim().length >= 2 && hits.length === 0 ? (
        <p className="docs-search-empty">No doc mentions that.</p>
      ) : null}
    </div>
  );
}
