// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { describe, expect, test } from "vitest";
import { FAQ } from "../data/faq";
import { RELEASES } from "../data/releases";
import { appJsonLd, faqJsonLd, homeJsonLd } from "./jsonld";

type Json = Record<string, unknown>;

describe("structured data", () => {
  test("the FAQ is an FAQPage with one Question per entry", () => {
    const data = faqJsonLd(FAQ) as Json;
    expect(data["@type"]).toBe("FAQPage");
    const questions = data.mainEntity as Json[];
    expect(questions).toHaveLength(FAQ.length);
    expect(questions.every((q) => q["@type"] === "Question")).toBe(true);
    expect(questions[0]!.name).toBe(FAQ[0]!.q);
    expect((questions[0]!.acceptedAnswer as Json).text).toBe(FAQ[0]!.a);
  });

  test("Android: Android 8.0+ and the APK as the download", () => {
    const data = appJsonLd(RELEASES.android, "android") as Json;
    expect(data["@type"]).toBe("SoftwareApplication");
    expect(data.operatingSystem).toBe("Android 8.0+");
    expect(data.downloadUrl).toBe(RELEASES.android.assets.apk);
    expect(data.softwareVersion).toBe(RELEASES.android.tag);
  });

  test("Linux is left out while it has no release", () => {
    const withLinux = homeJsonLd(FAQ, RELEASES);
    expect(withLinux).toHaveLength(RELEASES.linux ? 3 : 2);
    const without = homeJsonLd(FAQ, { android: RELEASES.android, linux: null });
    expect(without).toHaveLength(2);
    expect(without.map((b) => (b as Json).operatingSystem)).not.toContain("Linux");
  });
});

describe("the FAQ", () => {
  test("has five entries, and the upload answer names GitHub Pages' logs", () => {
    expect(FAQ).toHaveLength(5);
    const upload = FAQ.find((e) => /upload/i.test(e.q))!;
    expect(upload.a).toMatch(/GitHub Pages/);
    expect(upload.a).toMatch(/server logs/);
  });
});
