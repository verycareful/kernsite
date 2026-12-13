// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The releases the build found (tools/content/fetch.ts): Kern Android's and
// Kern Desktop's latest, and the kernkraft ref the docs come from. Linux is
// null while kern-desktop has no release.
import releases from "../../.content/releases.json";

export type Assets = { apk?: string; deb?: string; appimage?: string };
export type Release = { tag: string; publishedAt: string; url: string; assets: Assets };
export type CoreRef = { ref: string; isTag: boolean };
export type Releases = { android: Release; linux: Release | null; core: CoreRef };

export const RELEASES = releases as Releases;
