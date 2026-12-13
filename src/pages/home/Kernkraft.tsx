// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { RELEASES, type CoreRef } from "../../data/releases";
import { DOCS_PATH, githubUrl, REPOS } from "../../data/repos";

export const CORE_DOC = "kernkraft-readme";

export function Kernkraft({ core = RELEASES.core }: { core?: CoreRef }) {
  const source = githubUrl(REPOS.core, `/tree/${core.ref}`);
  return (
    <section id="kernkraft" className="home-section" aria-labelledby="kernkraft-title">
      <h2 id="kernkraft-title">One core underneath</h2>
      <p>
        Both apps are built on kernkraft, a Rust library that does everything that touches your
        files: reading and writing the formats, its own PDF engine, and saving, trash, copy and
        move. It has no interface and no network access.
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
