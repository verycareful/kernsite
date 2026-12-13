// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// One page for every doc. The prerendered page holds all of them, so with
// scripts off the tree's links scroll to each in turn. With scripts on, the
// address picks one doc (docsHash.ts) and the others are hidden.
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { DEFAULT_DOC, type DocsHtml, type DocsMeta } from "../../data/docs";
import { parseDocsHash, type DocsLocation } from "../../lib/docsHash";
import { DocsTree } from "./DocsTree";
import { DocView } from "./DocView";
import { OnThisPage } from "./OnThisPage";
import { Search } from "./Search";
import "../../styles/code.css";
import "../../../.content/highlight.css";
import "./docs.css";

const TREE_ID = "docs-tree";

// useLayoutEffect warns when rendered on the server, where nothing scrolls.
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function DocsPage({ meta, html }: { meta: DocsMeta; html: DocsHtml }) {
  const docs = useMemo(() => meta.groups.flatMap((g) => g.docs), [meta]);
  const slugs = useMemo(() => new Set(docs.map((d) => d.slug)), [docs]);
  // null until the script runs: the server shows every doc.
  const [location, setLocation] = useState<DocsLocation | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);

  useEffect(() => {
    const read = () => setLocation(parseDocsHash(window.location.hash, slugs, DEFAULT_DOC));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [slugs]);

  // Once the chosen doc is shown, bring the heading or the doc's top into view.
  useClientLayoutEffect(() => {
    if (!location) return;
    const target = location.section ? document.getElementById(location.section) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location]);

  const current = location?.slug ?? DEFAULT_DOC;
  const currentDoc = docs.find((d) => d.slug === current);

  function open(slug: string) {
    window.location.hash = slug;
  }

  return (
    <div className="docs-layout" data-tree-open={treeOpen ? "" : undefined}>
      <div className="docs-side">
        <Search onOpen={open} />
        <button
          type="button"
          className="docs-contents-button"
          aria-expanded={treeOpen}
          aria-controls={TREE_ID}
          onClick={() => setTreeOpen((open) => !open)}
        >
          Contents
        </button>
        <DocsTree
          id={TREE_ID}
          groups={meta.groups}
          current={current}
          onNavigate={() => setTreeOpen(false)}
        />
      </div>
      <div className="docs-reading">
        {docs.map((doc) => (
          <DocView
            key={doc.slug}
            doc={doc}
            html={html[doc.slug] ?? ""}
            hidden={location !== null && doc.slug !== current}
          />
        ))}
      </div>
      <OnThisPage doc={currentDoc} />
    </div>
  );
}
