// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { HomeRoot } from "./HomeRoot";
import { AGPL_URL, TRUST_ITEMS, trustItems } from "./TrustStrip";

describe("trust strip", () => {
  test("six claims, each linking to where it can be checked", () => {
    expect(TRUST_ITEMS.map((i) => i.label)).toEqual([
      "no account",
      "no ads",
      "no telemetry",
      "no cloud",
      "no subscription",
      "no network",
    ]);
    const hrefs = new Set(trustItems("0.2.0.2", "0.2.3.0").map((i) => i.href));
    expect(hrefs).toEqual(
      new Set([
        "https://github.com/verycareful/kern-android/blob/0.2.0.2/AndroidManifest.xml",
        "https://github.com/verycareful/kern-desktop/blob/0.2.3.0/.github/workflows/ci.yml",
        AGPL_URL,
      ])
    );
  });
});

describe("prerendered home page", () => {
  const html = renderToString(<HomeRoot />);

  test("has the headline, Get Kern and the platforms it scrolls to", () => {
    expect(html).toContain('<h1 id="hero-title">Your documents stay on your device.</h1>');
    expect(html).toContain('href="#get"');
    expect(html).toContain('id="get"');
    expect(html).toContain('id="android"');
    expect(html).toContain('id="linux"');
  });

  test("the counter is hidden until a script has counted", () => {
    expect(html).toMatch(/<p class="request-counter"[^>]* hidden=""/);
  });
});
