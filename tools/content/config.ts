// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// What the build takes from the Kern repositories: the docs page's documents,
// in the order the docs tree lists them, and the groups they sit in.
import { REPOS, type RepoKey } from "../../src/data/repos.ts";

export { REPOS };

export type DocGroup = "android" | "linux" | "core" | "changelogs";

export type DocSource = {
  group: DocGroup;
  repo: RepoKey;
  path: string;
  slug: string;
  title: string;
  // For a README cut into one document per H2 section: the headings of the
  // sections this document holds. "" stands for the text before the first H2.
  sections?: string[];
};

export const GROUPS: { id: DocGroup; title: string }[] = [
  { id: "android", title: "Kern Android" },
  { id: "linux", title: "Kern Desktop" },
  { id: "core", title: "kernkraft" },
  { id: "changelogs", title: "Changelogs" },
];

export const DOCS: DocSource[] = [
  { group: "android", repo: "android", path: "README.md", slug: "kern-readme", title: "Overview" },
  {
    group: "android",
    repo: "android",
    path: "docs/architecture.md",
    slug: "kern-architecture",
    title: "Architecture",
  },
  { group: "android", repo: "android", path: "docs/fonts.md", slug: "kern-fonts", title: "Fonts" },
  {
    group: "android",
    repo: "android",
    path: "CONTRIBUTING.md",
    slug: "kern-contributing",
    title: "Contributing",
  },
  {
    group: "android",
    repo: "android",
    path: "SECURITY.md",
    slug: "kern-security",
    title: "Security",
  },
  {
    group: "linux",
    repo: "linux",
    path: "README.md",
    slug: "desktop-overview",
    title: "Overview",
    sections: ["", "What it does"],
  },
  {
    group: "linux",
    repo: "linux",
    path: "README.md",
    slug: "desktop-installing",
    title: "Installing",
    sections: ["Installing"],
  },
  {
    group: "linux",
    repo: "linux",
    path: "README.md",
    slug: "desktop-building",
    title: "Building",
    sections: ["Building"],
  },
  {
    group: "linux",
    repo: "linux",
    path: "README.md",
    slug: "desktop-testing",
    title: "Testing",
    sections: ["Testing"],
  },
  {
    group: "linux",
    repo: "linux",
    path: "CONTRIBUTING.md",
    slug: "desktop-contributing",
    title: "Contributing",
  },
  {
    group: "linux",
    repo: "linux",
    path: "SECURITY.md",
    slug: "desktop-security",
    title: "Security",
  },
  { group: "core", repo: "core", path: "README.md", slug: "kernkraft-readme", title: "Overview" },
  {
    group: "core",
    repo: "core",
    path: "CONTRIBUTING.md",
    slug: "kernkraft-contributing",
    title: "Contributing",
  },
  {
    group: "core",
    repo: "core",
    path: "SECURITY.md",
    slug: "kernkraft-security",
    title: "Security",
  },
  {
    group: "changelogs",
    repo: "android",
    path: "CHANGELOG.md",
    slug: "kern-changelog",
    title: "Kern Android",
  },
  {
    group: "changelogs",
    repo: "linux",
    path: "CHANGELOG.md",
    slug: "desktop-changelog",
    title: "Kern Desktop",
  },
  {
    group: "changelogs",
    repo: "core",
    path: "CHANGELOG.md",
    slug: "kernkraft-changelog",
    title: "kernkraft",
  },
];

// The branch a repository's docs come from when it has no version tag.
export const DEFAULT_BRANCH = "main";
export const API = "https://api.github.com";
