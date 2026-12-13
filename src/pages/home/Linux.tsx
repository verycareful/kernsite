// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { RELEASES, type Release } from "../../data/releases";
import { CopyButton } from "../../components/CopyButton";
import { blobUrl, REPOS } from "../../data/repos";
import "./linux.css";
import { ThemeDemo } from "./ThemeDemo";

export const INSTALL_COMMAND = `curl -fsSL https://raw.githubusercontent.com/${REPOS.linux}/main/install.sh | bash`;

export const INSTALL_SCRIPT_URL = blobUrl(REPOS.linux, "main", "install.sh");

export const BUILD_STEPS = [
  `git clone https://github.com/${REPOS.linux}.git`,
  "cd kern-desktop",
  "npm ci --ignore-scripts",
  "npx tauri build --bundles deb",
];

// Packages first; the one-command install follows with a link to read the
// script before running it, and the command shows whole, wrapped, with a Copy
// button.
function Install({ release }: { release: Release }) {
  const { deb, appimage } = release.assets;
  return (
    <>
      <p>
        Download a package from <a href={release.url}>the {release.tag} release</a>:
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
      <p>
        Or install and update with one command. You can{" "}
        <a href={INSTALL_SCRIPT_URL}>read install.sh</a> before you run it; it checks every file
        against the release&apos;s checksums before it installs anything.
      </p>
      <div className="install-command">
        <pre>
          <code>{INSTALL_COMMAND}</code>
        </pre>
        <CopyButton text={INSTALL_COMMAND} label="Copy the install command" />
      </div>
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
