// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { REPOS, SITE_REPO, githubUrl } from "../data/repos";

const LINKS = [
  { label: "Kern Android", href: githubUrl(REPOS.android) },
  { label: "Kern Desktop", href: githubUrl(REPOS.linux) },
  { label: "kernkraft", href: githubUrl(REPOS.core) },
  { label: "This site", href: githubUrl(SITE_REPO) },
];

export function Footer() {
  return (
    <footer className="site-footer">
      <ul className="site-footer-links">
        {LINKS.map((link) => (
          <li key={link.href}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
      <p className="site-footer-legal">
        Kern and this site are free software under the{" "}
        <a href="https://www.gnu.org/licenses/agpl-3.0.html">GNU AGPL, version 3 or later</a>.
        Copyright (c) 2026 Sricharan Suresh.
      </p>
    </footer>
  );
}
