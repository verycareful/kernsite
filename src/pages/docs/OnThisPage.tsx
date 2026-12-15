// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { useEffect, useState } from "react";
import type { DocMeta } from "../../data/docs";
import { sectionHash } from "../../lib/docsHash";

// How far below the header a heading counts as the one being read.
const READING_LINE = 96;

// The last of the headings whose top has passed the reading line, or the
// first heading when none has.
export function activeHeading(tops: readonly { id: string; top: number }[], line: number) {
  let active = tops[0]?.id ?? null;
  for (const { id, top } of tops) if (top <= line) active = id;
  return active;
}

// Lists the doc's headings and marks the one being read as the page scrolls.
export function OnThisPage({ doc }: { doc: DocMeta | undefined }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!doc || doc.toc.length === 0) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const tops = doc.toc.flatMap((entry) => {
        const el = document.getElementById(entry.id);
        return el ? [{ id: entry.id, top: el.getBoundingClientRect().top }] : [];
      });
      setActive(activeHeading(tops, header + READING_LINE));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [doc]);

  if (!doc || doc.toc.length === 0) return <aside className="docs-toc" aria-hidden="true" />;
  return (
    <aside className="docs-toc">
      <nav aria-label="On this page">
        <h2 className="docs-toc-heading">On this page</h2>
        <ul>
          {doc.toc.map((entry) => (
            <li key={entry.id} className={`docs-toc-depth-${entry.depth}`}>
              <a
                href={sectionHash(doc.slug, entry.id)}
                aria-current={entry.id === active ? "location" : undefined}
              >
                {entry.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
