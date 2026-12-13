// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { RELEASES, type Release } from "../../data/releases";
import { REPOS } from "../../data/repos";
import "./linux.css";
import { ThemeDemo } from "./ThemeDemo";

export const INSTALL_COMMAND = `curl -fsSL https://raw.githubusercontent.com/${REPOS.linux}/main/install.sh | bash`;

export const BUILD_STEPS = [
  `git clone https://github.com/${REPOS.linux}.git`,
  "cd kern-desktop",
  "npm ci --ignore-scripts",
  "npx tauri build --bundles deb",
];

function Install({ release }: { release: Release }) {
  const { deb, appimage } = release.assets;
  return (
    <>
      <p>Install or update with one command:</p>
      <pre>
        <code>{INSTALL_COMMAND}</code>
      </pre>
      <p>
        The installer checks every file against the release&apos;s checksums before it installs
        anything. Or download a package from <a href={release.url}>the {release.tag} release</a>:
      </p>
      <ul className="linux-downloads">
        {deb ? (
          <li>
            <a href={deb}>Debian and Ubuntu (.deb)</a>
          </li>
        ) : null}
        {appimage ? (
          <li>
            <a href={appimage}>Any distribution (.AppImage)</a>
          </li>
        ) : null}
      </ul>
    </>
  );
}

function ComingSoon() {
  return (
    <>
      <p>First release coming soon</p>
      <p>Until then you can build it from source:</p>
      <pre>
        <code>{BUILD_STEPS.join("\n")}</code>
      </pre>
    </>
  );
}

export function Linux({ release = RELEASES.linux }: { release?: Release | null }) {
  return (
    <section id="linux" className="home-section" aria-labelledby="linux-title">
      <h2 id="linux-title">Kern for Linux</h2>
      <div className="linux-layout">
        <ThemeDemo />
        <div className="linux-get">{release ? <Install release={release} /> : <ComingSoon />}</div>
      </div>
    </section>
  );
}
