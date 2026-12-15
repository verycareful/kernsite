// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// One page for every doc. The prerendered page holds all of them, so with
// scripts off the tree's links scroll to each in turn. With scripts on, the
// address picks one doc (docsHash.ts) and the others are hidden.
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DEFAULT_DOC, type DocsHtml, type DocsMeta } from "../../data/docs";
import { useClientLayoutEffect } from "../../lib/clientLayoutEffect";
import { parseDocsHash, type DocsLocation } from "../../lib/docsHash";
import { DocsTree } from "./DocsTree";
import { DocView } from "./DocView";
import { OnThisPage } from "./OnThisPage";
import { Search } from "./Search";
import "../../styles/code.css";
import "../../../.content/highlight.css";
import "./docs.css";

const TREE_ID = "docs-tree";

// True under reduced motion, and where the browser cannot say.
function stillMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
}

export function DocsPage({ meta, html }: { meta: DocsMeta; html: DocsHtml }) {
  const docs = useMemo(() => meta.groups.flatMap((g) => g.docs), [meta]);
  const slugs = useMemo(() => new Set(docs.map((d) => d.slug)), [docs]);
  // null until the script runs: the server shows every doc.
  const [location, setLocation] = useState<DocsLocation | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);

  // The slug on screen, for telling a move to another doc from a move
  // within one.
  const shown = useRef<string | null>(null);

  // A move to another doc slides the tree's marker to it, where the browser
  // can draw a view transition and motion is welcome (docs.css).
  useEffect(() => {
    const read = () => {
      const next = parseDocsHash(window.location.hash, slugs, DEFAULT_DOC);
      const moving = shown.current !== null && shown.current !== next.slug;
      if (moving && typeof document.startViewTransition === "function" && !stillMotion()) {
        document.startViewTransition(() => flushSync(() => setLocation(next)));
      } else {
        setLocation(next);
      }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [slugs]);

  // Once the chosen doc is shown, bring the heading or the doc's top into view.
  // A newly opened doc fades in.
  useClientLayoutEffect(() => {
    if (!location) return;
    const target = location.section ? document.getElementById(location.section) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    const before = shown.current;
    shown.current = location.slug;
    if (before === null || before === location.slug || stillMotion()) return;
    const doc = document.getElementById(location.slug);
    doc?.animate?.(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 280, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
    );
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
