// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import type { GroupMeta } from "../../data/docs";

export function DocsTree({
  id,
  groups,
  current,
  onNavigate,
}: {
  id: string;
  groups: GroupMeta[];
  current: string;
  onNavigate: () => void;
}) {
  return (
    <nav id={id} className="docs-tree" aria-label="Docs">
      {groups.map((group) => (
        <section key={group.id} className="docs-tree-group">
          <h2 className="docs-tree-heading">{group.title}</h2>
          <ul>
            {group.docs.map((doc) => (
              <li key={doc.slug}>
                <a
                  href={`#${doc.slug}`}
                  aria-current={doc.slug === current ? "page" : undefined}
                  onClick={onNavigate}
                >
                  {doc.slug === current && <span className="docs-tree-marker" aria-hidden="true" />}
                  {doc.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}
