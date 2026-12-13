// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { resolve } from "node:path";
import MiniSearch from "minisearch";
import { beforeAll, describe, expect, test } from "vitest";
import { SEARCH_OPTIONS, type SearchDoc, type SearchHit } from "../../src/lib/search.ts";
import { DOCS, GROUPS } from "./config.ts";
import { fetchContent } from "./fetch.ts";
import { createClient, fixtureTransport } from "./github.ts";
import { renderAll, type DocEntry, type Rendered } from "./render.ts";

let rendered: Rendered;
const doc = (slug: string): DocEntry =>
  rendered.docs.groups.flatMap((g) => g.docs).find((d) => d.slug === slug)!;

beforeAll(async () => {
  const client = createClient(fixtureTransport(resolve(import.meta.dirname, "fixtures")), {
    retryDelayMs: 0,
  });
  rendered = renderAll((await fetchContent(client)).docs);
});

describe("renderAll on the fixtures", () => {
  test("groups and docs come in config order", () => {
    expect(rendered.docs.groups.map((g) => g.id)).toEqual(GROUPS.map((g) => g.id));
    for (const group of rendered.docs.groups) {
      expect(group.docs.map((d) => d.slug)).toEqual(
        DOCS.filter((d) => d.group === group.id).map((d) => d.slug)
      );
    }
  });

  test("each doc knows where it came from", () => {
    expect(doc("kern-architecture")).toMatchObject({
      repo: "verycareful/kern-android",
      path: "docs/architecture.md",
      ref: "0.2.0.2",
      isTag: true,
      githubUrl: "https://github.com/verycareful/kern-android/blob/0.2.0.2/docs/architecture.md",
    });
    expect(doc("desktop-installing").githubUrl).toBe(
      "https://github.com/verycareful/kern-desktop/blob/0.2.3.0/README.md#installing"
    );
  });

  test("the Linux README is cut into its sections", () => {
    expect(doc("desktop-overview").html).toContain("What it does");
    expect(doc("desktop-overview").html).not.toContain('id="desktop-overview--installing"');
    expect(doc("desktop-installing").html).toMatch(
      /^<h1 id="desktop-installing--installing">Installing<\/h1>/
    );
    expect(doc("desktop-testing").html).not.toContain("Building");
  });

  test("the README badges are gone and links into the site work", () => {
    const readme = doc("kern-readme").html;
    expect(readme).not.toContain("img.shields.io");
    expect(readme).toContain('href="/kernsite/docs/#kern-architecture"');
    expect(readme).toContain('href="/kernsite/docs/#kern-contributing"');
  });

  test("no doc carries a style attribute or a remote image", () => {
    for (const group of rendered.docs.groups) {
      for (const d of group.docs) {
        expect(d.html, d.slug).not.toContain("style=");
        expect(d.html, d.slug).not.toMatch(/<img[^>]+src="(https?:)?\/\//);
        expect(d.html, d.slug).not.toContain("<script");
      }
    }
  });

  test("the lockup image is served from the site and listed for copying", () => {
    expect(doc("kern-readme").html).toContain(
      'src="/kernsite/docs/media/kern-android/brand/kern-lockup.png"'
    );
    expect(rendered.media).toEqual([
      { repo: "verycareful/kern-android", ref: "0.2.0.2", path: "brand/kern-lockup.png" },
    ]);
  });

  test("the code colour classes are all in the CSS", () => {
    const used = new Set(
      rendered.docs.groups
        .flatMap((g) => g.docs)
        .flatMap((d) => [...d.html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1]!.split(" ")))
        .filter((name) => name.startsWith("k-"))
    );
    expect(used.size).toBeGreaterThan(0);
    for (const name of used) expect(rendered.css).toContain(`.${name}{`);
  });

  test("search finds a doc by a word from its text", () => {
    const index = MiniSearch.loadJSON<SearchDoc>(JSON.stringify(rendered.search), SEARCH_OPTIONS);
    const hits = index.search("WebKitWebDriver") as unknown as SearchHit[];
    expect(hits[0]?.id).toBe("desktop-testing");
    expect(hits[0]?.group).toBe("Kern Desktop");
  });
});
