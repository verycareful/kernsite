// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { BASE, DOCS_PATH, githubUrl } from "../data/repos";
import { Logo } from "./MarkTrail";
import { ThemeToggle } from "./ThemeToggle";
import type { Page } from "./Layout";

export function Nav({ page }: { page: Page }) {
  // On the home page the sections are anchors on the same page; from the
  // docs page they lead back to the home page.
  const home = page === "home" ? "" : BASE;
  return (
    <header className="site-header">
      <nav className="site-nav" aria-label="Main">
        <a className="site-brand" href={BASE}>
          <Logo size={24} />
          <span className="site-wordmark">Kern</span>
        </a>
        <ul className="site-links">
          <li>
            <a href={`${home}#android`}>Android</a>
          </li>
          <li>
            <a href={`${home}#linux`}>Linux</a>
          </li>
          <li>
            <a href={DOCS_PATH} aria-current={page === "docs" ? "page" : undefined}>
              Docs
            </a>
          </li>
          <li>
            <a href={githubUrl("verycareful")}>Source</a>
          </li>
        </ul>
        <ThemeToggle />
      </nav>
    </header>
  );
}
