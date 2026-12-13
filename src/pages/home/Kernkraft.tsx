// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { RELEASES, type CoreRef } from "../../data/releases";
import { DOCS_PATH, githubUrl, REPOS } from "../../data/repos";

export const CORE_DOC = "kernkraft-readme";

export function Kernkraft({ core = RELEASES.core }: { core?: CoreRef }) {
  const source = githubUrl(REPOS.core, `/tree/${core.ref}`);
  return (
    <section id="kernkraft" className="home-section" aria-labelledby="kernkraft-title">
      <h2 id="kernkraft-title">The core underneath</h2>
      <p>
        kernkraft is Kern&apos;s core, a Rust library with no interface and no network access. It
        has its own PDF engine and handles saving, trash, copy and move. Kern Desktop is built on
        it. Kern Android uses it for PDFs and, for now, opens the other formats with Apache POI.
      </p>
      <p>
        <a href={`${DOCS_PATH}#${CORE_DOC}`}>Read about kernkraft</a> or{" "}
        <a href={source}>
          browse its source at {core.ref}
          {core.isTag ? "" : " (no release tag yet)"}
        </a>
        .
      </p>
    </section>
  );
}
