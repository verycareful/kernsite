// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { checkLinks, linksIn } from "./check_links.ts";

const SITE = resolve(import.meta.dirname, "../local/scratchpad-scripts/0.1.0.0/check-links-site");

function write(path: string, body: string): void {
  const full = resolve(SITE, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, body);
}

beforeAll(() => {
  rmSync(SITE, { recursive: true, force: true });
  write(
    "index.html",
    `<a href="/kernsite/docs/#intro">ok</a>
     <a href="docs/#intro--setup">ok</a>
     <a href="#top">ok</a>
     <img src="/kernsite/favicon.svg">
     <a href="https://github.com/verycareful/kern-android">external</a>
     <a href="/kernsite/docs/#missing">bad anchor</a>
     <a href="/kernsite/nope.html">bad file</a>
     <a href="/elsewhere/">outside</a>
     <a href="?a=1&amp;b=2#top">ok with entity</a>
     <p id="top"></p>`
  );
  write("docs/index.html", `<article id="intro"><h2 id="intro--setup">Setup</h2></article>`);
  write("favicon.svg", "<svg/>");
});

afterAll(() => rmSync(SITE, { recursive: true, force: true }));

describe("check_links", () => {
  test("finds href and src values and decodes entities", () => {
    expect(linksIn(`<a href="a?x=1&amp;y=2">x</a><img src="b.png">`)).toEqual([
      "a?x=1&y=2",
      "b.png",
    ]);
  });

  test("reports a missing anchor, a missing file and a path outside the site", () => {
    const broken = checkLinks(SITE);
    expect(broken.map((b) => b.link).sort()).toEqual(
      ["/elsewhere/", "/kernsite/docs/#missing", "/kernsite/nope.html"].sort()
    );
    expect(broken.find((b) => b.link.endsWith("#missing"))!.reason).toMatch(/no id "missing"/);
  });
});
