// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import type { DocMeta } from "../../data/docs";

// repo · path · ref · view on GitHub. A doc taken from a branch says so, since
// it may describe work that no release has yet.
export function SourceLine({ doc }: { doc: DocMeta }) {
  const repo = doc.repo.split("/")[1] ?? doc.repo;
  return (
    <p className="doc-source">
      {repo} · {doc.path} · {doc.isTag ? doc.ref : `${doc.ref} (no release tag yet)`} ·{" "}
      <a href={doc.githubUrl}>view on GitHub</a>
    </p>
  );
}

// One doc. Its HTML is the build's sanitised rendering of the repository's
// Markdown; on the page it arrives prerendered and is read back from there.
export function DocView({ doc, html, hidden }: { doc: DocMeta; html: string; hidden: boolean }) {
  return (
    <article id={doc.slug} className="doc" data-doc={doc.slug} hidden={hidden}>
      <SourceLine doc={doc} />
      <div className="doc-body" dangerouslySetInnerHTML={{ __html: html }} />
    </article>
  );
}
