// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { latestVersionTag, parseLatestRelease, pickAssets } from "./releases.ts";

const API = resolve(import.meta.dirname, "fixtures/api/repos/verycareful");

function fixture(repo: string, file: string): unknown {
  return JSON.parse(readFileSync(resolve(API, repo, file), "utf8"));
}

describe("parseLatestRelease", () => {
  test("kern-android 0.2.0.2 has its debug APK and no deb", () => {
    const release = parseLatestRelease(fixture("kern-android", "releases-latest.json"));
    expect(release.tag).toBe("0.2.0.2");
    expect(release.assets.apk).toMatch(/\/kern-0\.2\.0\.2-debug\.apk$/);
    expect(release.assets.deb).toBeUndefined();
    expect(release.publishedAt).toMatch(/^2026-12-08T/);
    expect(release.url).toBe("https://github.com/verycareful/kern-android/releases/tag/0.2.0.2");
  });

  test("kern-desktop 0.2.3.0 has a deb and an AppImage", () => {
    const release = parseLatestRelease(fixture("kern-desktop", "releases-latest.json"));
    expect(release.tag).toBe("0.2.3.0");
    expect(release.assets.deb).toMatch(/_0\.2\.3\.0_amd64\.deb$/);
    expect(release.assets.appimage).toMatch(/_0\.2\.3\.0_amd64\.AppImage$/);
    expect(release.assets.apk).toBeUndefined();
  });

  test("malformed JSON throws", () => {
    expect(() => parseLatestRelease(null)).toThrow();
    expect(() => parseLatestRelease({ tag_name: 3 })).toThrow();
    expect(() => parseLatestRelease({ tag_name: "1", assets: "x" })).toThrow();
  });
});

describe("pickAssets", () => {
  test("matches by suffix, ignoring other files", () => {
    expect(
      pickAssets(["a.apk", "b.deb", "c.AppImage", "SHA256SUMS"], ["u1", "u2", "u3", "u4"])
    ).toEqual({ apk: "u1", deb: "u2", appimage: "u3" });
  });

  test("no matching file gives no key", () => {
    expect(pickAssets(["notes.txt"], ["u"])).toEqual({});
  });
});

describe("latestVersionTag", () => {
  test("picks the highest four-part version, not the first listed", () => {
    expect(latestVersionTag(["0.2.10.0", "0.2.9.1", "v-old", "0.2.7.4"])).toBe("0.2.10.0");
    expect(latestVersionTag(["0.2.7.3", "0.2.7.4"])).toBe("0.2.7.4");
  });

  test("no version tag gives null", () => {
    expect(latestVersionTag([])).toBeNull();
    expect(latestVersionTag(["nightly"])).toBeNull();
  });
});
