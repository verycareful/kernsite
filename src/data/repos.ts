// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The three Kern repositories and the site's own address. Shared by the pages
// and the build tools, so this file imports nothing.

export const REPOS = {
  android: "verycareful/kern-android",
  linux: "verycareful/kern-desktop",
  core: "verycareful/kernkraft",
} as const;

export type RepoKey = keyof typeof REPOS;

export const SITE_REPO = "verycareful/kernsite";
export const SITE_URL = "https://verycareful.github.io/kernsite/";
export const BASE = "/kernsite/";
export const DOCS_PATH = `${BASE}docs/`;

export function githubUrl(repo: string, rest = ""): string {
  return `https://github.com/${repo}${rest}`;
}

export function blobUrl(repo: string, ref: string, path: string): string {
  return githubUrl(repo, `/blob/${ref}/${path}`);
}
