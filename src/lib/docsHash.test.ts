// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { describe, expect, test } from "vitest";
import { parseDocsHash, sectionHash } from "./docsHash";

const SLUGS = new Set(["kern-readme", "desktop-testing"]);
const parse = (hash: string) => parseDocsHash(hash, SLUGS, "kern-readme");

describe("parseDocsHash", () => {
  test("a doc's slug opens it", () => {
    expect(parse("#desktop-testing")).toEqual({ slug: "desktop-testing", section: null });
  });

  test("slug--heading opens the doc at that heading", () => {
    expect(parse("#desktop-testing--tests--gates")).toEqual({
      slug: "desktop-testing",
      section: "desktop-testing--tests--gates",
    });
  });

  test("no hash, an unknown slug or a bare separator falls back", () => {
    for (const hash of ["", "#", "#nope", "#nope--x", "#desktop-testing--", "#main", "#%E0%A4%A"]) {
      expect(parse(hash)).toEqual({ slug: "kern-readme", section: null });
    }
  });

  test("an encoded hash is read", () => {
    expect(parse("#desktop%2Dtesting")).toEqual({ slug: "desktop-testing", section: null });
  });

  test("sectionHash builds what parseDocsHash reads", () => {
    expect(parse(sectionHash("kern-readme", "license")).section).toBe("kern-readme--license");
  });
});
