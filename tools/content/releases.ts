// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Release records as the pages use them.

export type Assets = { apk?: string; deb?: string; appimage?: string };
export type Release = { tag: string; publishedAt: string; url: string; assets: Assets };

const SUFFIXES: [keyof Assets, string][] = [
  ["apk", ".apk"],
  ["deb", ".deb"],
  ["appimage", ".AppImage"],
];

// Download URL of the first asset with each suffix.
export function pickAssets(names: string[], urls: string[]): Assets {
  const assets: Assets = {};
  for (const [key, suffix] of SUFFIXES) {
    const index = names.findIndex((name) => name.endsWith(suffix));
    if (index >= 0 && urls[index]) assets[key] = urls[index];
  }
  return assets;
}

function field(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string") throw new Error(`release has no string ${key}`);
  return value;
}

// GET /repos/{r}/releases/latest, reduced to what the site shows.
export function parseLatestRelease(json: unknown): Release {
  if (typeof json !== "object" || json === null) throw new Error("release is not an object");
  const record = json as Record<string, unknown>;
  const assets = record.assets;
  if (!Array.isArray(assets)) throw new Error("release has no asset list");
  const names: string[] = [];
  const urls: string[] = [];
  for (const asset of assets as Record<string, unknown>[]) {
    names.push(field(asset, "name"));
    urls.push(field(asset, "browser_download_url"));
  }
  return {
    tag: field(record, "tag_name"),
    publishedAt: field(record, "published_at"),
    url: field(record, "html_url"),
    assets: pickAssets(names, urls),
  };
}

const VERSION_TAG = /^\d+(\.\d+){3}$/;

// The highest four-part version tag, compared part by part as numbers.
export function latestVersionTag(names: string[]): string | null {
  const versions = names.filter((name) => VERSION_TAG.test(name));
  if (versions.length === 0) return null;
  const key = (tag: string) => tag.split(".").map(Number);
  return versions.reduce((best, tag) => {
    const [a, b] = [key(tag), key(best)];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! > b[i]! ? tag : best;
    return best;
  });
}
