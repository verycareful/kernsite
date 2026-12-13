// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { highlightCss } from "./highlight.ts";
import {
  pickSections,
  renderDoc,
  rewriteHref,
  splitAtH2,
  stripBadgeBlock,
  type RenderContext,
} from "./markdown.ts";

const RAW = resolve(import.meta.dirname, "fixtures/raw/verycareful");
const fixture = (path: string) => readFileSync(resolve(RAW, path), "utf8");

const ANDROID = "verycareful/kern-android";
const ctx = (over: Partial<RenderContext> = {}): RenderContext => ({
  repo: ANDROID,
  ref: "0.2.0.2",
  path: "README.md",
  slug: "kern-readme",
  onSite: new Map([
    [`${ANDROID}:README.md`, "kern-readme"],
    [`${ANDROID}:docs/architecture.md`, "kern-architecture"],
    [`${ANDROID}:CONTRIBUTING.md`, "kern-contributing"],
  ]),
  ...over,
});

describe("stripBadgeBlock", () => {
  const md = [
    "# Kern",
    "[![Kotlin](https://img.shields.io/a)](https://kotlinlang.org/)",
    "[![Java](https://img.shields.io/b)](https://openjdk.org/)",
    "",
    "<!-- plain badges,",
    "swap later -->",
    "",
    "Kern opens documents.",
    "",
    "[![Later](https://img.shields.io/c)](https://example.org/)",
  ].join("\n");

  test("drops the badges after the H1 and the comment after them", () => {
    const out = stripBadgeBlock(md);
    expect(out).not.toContain("Kotlin");
    expect(out).not.toContain("swap later");
    expect(out).toContain("# Kern");
    expect(out).toContain("Kern opens documents.");
  });

  test("keeps a badge-like line later in the body", () => {
    expect(stripBadgeBlock(md)).toContain("[![Later]");
  });

  test("on the real READMEs, the text after the badges comes straight after the H1", () => {
    const android = stripBadgeBlock(fixture("kern-android/0.2.0.2/README.md"));
    expect(android).toMatch(/# Kern Android\n\nA privacy-first/);
    const desktop = stripBadgeBlock(fixture("kern-desktop/0.2.3.0/README.md"));
    expect(desktop).toMatch(/# Kern Desktop\n\nKern Desktop is Kern for Linux/);
  });

  test("leaves a file with no badges as it is", () => {
    expect(stripBadgeBlock("# Title\n\nText\n")).toBe("# Title\n\nText\n");
  });
});

describe("links", () => {
  test("a relative link to a doc the site carries points into the docs page", () => {
    expect(rewriteHref("docs/architecture.md", ctx())).toBe("/kernsite/docs/#kern-architecture");
  });

  test("an anchor on such a link becomes a section anchor", () => {
    expect(rewriteHref("CONTRIBUTING.md#pull-requests", ctx())).toBe(
      "/kernsite/docs/#kern-contributing--pull-requests"
    );
  });

  test("a file the site does not carry links to GitHub at the ref", () => {
    expect(rewriteHref("scripts/mermaid/build.mjs", ctx())).toBe(
      "https://github.com/verycareful/kern-android/blob/0.2.0.2/scripts/mermaid/build.mjs"
    );
    expect(rewriteHref("../LICENSE", ctx({ path: "docs/architecture.md" }))).toBe(
      "https://github.com/verycareful/kern-android/blob/0.2.0.2/LICENSE"
    );
  });

  test("a directory links to the tree", () => {
    expect(rewriteHref(".", ctx())).toBe(
      "https://github.com/verycareful/kern-android/tree/0.2.0.2/"
    );
    expect(rewriteHref("docs/", ctx())).toBe(
      "https://github.com/verycareful/kern-android/tree/0.2.0.2/docs"
    );
  });

  test("an in-page anchor stays in the doc", () => {
    expect(rewriteHref("#building", ctx())).toBe("/kernsite/docs/#kern-readme--building");
  });

  test("an anchor into a file cut into sections finds the section's doc", () => {
    const desktop = "verycareful/kern-desktop";
    const split = ctx({
      repo: desktop,
      ref: "0.2.3.0",
      onSite: new Map([
        [`${desktop}:README.md`, "desktop-overview"],
        [`${desktop}:README.md#testing`, "desktop-testing"],
      ]),
    });
    expect(rewriteHref("#testing", split)).toBe("/kernsite/docs/#desktop-testing--testing");
    expect(rewriteHref("README.md", split)).toBe("/kernsite/docs/#desktop-overview");
  });

  test("a GitHub URL of a doc the site carries points into the docs page", () => {
    expect(
      rewriteHref(
        "https://github.com/verycareful/kern-android/blob/main/docs/architecture.md",
        ctx()
      )
    ).toBe("/kernsite/docs/#kern-architecture");
    expect(rewriteHref("https://kotlinlang.org/", ctx())).toBe("https://kotlinlang.org/");
  });

  test("a bare # link keeps only its text", () => {
    const { html } = renderDoc("[Status](#) here", ctx());
    expect(html).toContain("<p>Status here</p>");
  });
});

describe("images", () => {
  test("a remote image becomes a link, with no img", () => {
    const { html } = renderDoc("![build status](https://img.shields.io/badge/x)", ctx());
    expect(html).not.toContain("<img");
    expect(html).toContain('<a href="https://img.shields.io/badge/x">build status</a>');
  });

  test("a remote image inside a link leaves the link with the image's alt text", () => {
    const { html } = renderDoc(
      "[![Kotlin](https://img.shields.io/k)](https://kotlinlang.org/)",
      ctx()
    );
    expect(html).toContain('<a href="https://kotlinlang.org/">Kotlin</a>');
    expect(html).not.toContain("<img");
  });

  test("a relative image is served from the site and recorded for copying", () => {
    const doc = renderDoc(
      '<p align="center"><img src="brand/kern-lockup.png" alt="Kern Android" width="400" loading="lazy"></p>',
      ctx()
    );
    expect(doc.html).toContain('src="/kernsite/docs/media/kern-android/brand/kern-lockup.png"');
    expect(doc.html).not.toContain("loading");
    expect(doc.media).toEqual([{ repo: ANDROID, ref: "0.2.0.2", path: "brand/kern-lockup.png" }]);
  });
});

describe("sanitising", () => {
  test("scripts and event handlers do not survive", () => {
    const { html } = renderDoc(
      '<script>alert(1)</script>\n\n<a href="javascript:alert(1)" onclick="x()">go</a>\n\n<p style="color:red">red</p>',
      ctx()
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("style=");
  });

  test("details and summary survive", () => {
    const { html } = renderDoc(
      "<details><summary>More</summary>\n\nHidden text\n\n</details>",
      ctx()
    );
    expect(html).toContain("<details>");
    expect(html).toContain("<summary>More</summary>");
  });
});

describe("code", () => {
  test("a known language is highlighted with classes, never styles", () => {
    const { html } = renderDoc("```bash\nnpm run build # comment\n```", ctx());
    expect(html).toContain('class="shiki');
    expect(html).toMatch(/class="k-[a-z0-9]+"/);
    expect(html).not.toContain("style=");
    expect(highlightCss()).toMatch(/\.k-[a-z0-9]+\{[^}]*--shiki-dark:/);
  });

  test("fish and an unknown language render as pre with no error", () => {
    for (const lang of ["fish", "no-such-language"]) {
      const { html } = renderDoc(`\`\`\`${lang}\necho hi\n\`\`\``, ctx());
      expect(html).toContain("<pre");
      expect(html).toContain("echo");
      expect(html).not.toContain("style=");
    }
  });
});

describe("headings", () => {
  test("ids come from rehype-slug, prefixed with the doc's slug; H2 and H3 make the TOC", () => {
    const doc = renderDoc("# Title\n\n## Tests & gates\n\n### One\n\n#### Deep\n", ctx());
    expect(doc.title).toBe("Title");
    expect(doc.html).toContain('<h2 id="kern-readme--tests--gates">');
    expect(doc.toc).toEqual([
      { id: "tests--gates", text: "Tests & gates", depth: 2 },
      { id: "one", text: "One", depth: 3 },
    ]);
    expect(doc.anchors).toEqual(["title", "tests--gates", "one", "deep"]);
  });

  test("promote lifts a one-section doc's H2 to its title", () => {
    const doc = renderDoc("## Installing\n\n### From a release\n", ctx({ promote: true }));
    expect(doc.title).toBe("Installing");
    expect(doc.toc).toEqual([{ id: "from-a-release", text: "From a release", depth: 2 }]);
  });

  test("plain text for search", () => {
    expect(renderDoc("# A\n\nSome *words* here.", ctx()).text).toBe("A Some words here.");
  });
});

describe("splitAtH2", () => {
  const readme = fixture("kern-desktop/0.2.3.0/README.md");

  test("kern-desktop's README has the sections the Linux docs use", () => {
    const headings = splitAtH2(readme).map((s) => s.heading);
    expect(headings[0]).toBe("");
    expect(headings).toEqual(
      expect.arrayContaining(["What it does", "Installing", "Building", "Testing"])
    );
  });

  test("a ## line inside a fence does not cut", () => {
    const sections = splitAtH2("intro\n\n## A\n\n```\n## not a heading\n```\n\n## B\n");
    expect(sections.map((s) => s.heading)).toEqual(["", "A", "B"]);
  });

  test("pickSections keeps the chosen sections in order and fails on a missing one", () => {
    const out = pickSections(readme, ["", "What it does"]);
    expect(out).toContain("## What it does");
    expect(out).not.toContain("## Installing");
    expect(() => pickSections(readme, ["Nope"])).toThrow(/Nope/);
  });
});
