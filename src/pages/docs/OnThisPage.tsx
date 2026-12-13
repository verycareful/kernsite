// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import type { DocMeta } from "../../data/docs";
import { sectionHash } from "../../lib/docsHash";

export function OnThisPage({ doc }: { doc: DocMeta | undefined }) {
  if (!doc || doc.toc.length === 0) return <aside className="docs-toc" aria-hidden="true" />;
  return (
    <aside className="docs-toc">
      <nav aria-label="On this page">
        <h2 className="docs-toc-heading">On this page</h2>
        <ul>
          {doc.toc.map((entry) => (
            <li key={entry.id} className={`docs-toc-depth-${entry.depth}`}>
              <a href={sectionHash(doc.slug, entry.id)}>{entry.text}</a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
