// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
/** @vitest-environment jsdom */
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { DOCS_META, type DocMeta, type DocsHtml } from "../../data/docs";
import { RELEASES } from "../../data/releases";
import { docsHtml } from "../../entry-server";
import { DocsPage } from "./DocsPage";
import { SourceLine } from "./DocView";
import { searchDocs } from "./Search";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}

let html: DocsHtml;
const allDocs = () => DOCS_META.groups.flatMap((g) => g.docs);
const docMeta = (slug: string): DocMeta => allDocs().find((d) => d.slug === slug)!;
// renderToString marks text boundaries with empty comments.
const plain = (markup: string) => markup.replaceAll("<!-- -->", "");

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  html = docsHtml();
  Element.prototype.scrollIntoView = function () {};
  window.scrollTo = () => {};
});

describe("the prerendered docs page", () => {
  test("holds every doc, none hidden, with the tree in config order", () => {
    const out = renderToString(<DocsPage meta={DOCS_META} html={html} />);
    for (const doc of allDocs())
      expect(out).toContain(`<article id="${doc.slug}" class="doc" data-doc="${doc.slug}">`);
    expect(out).not.toMatch(/<article[^>]* hidden/);
    const order = [...out.matchAll(/<h2 class="docs-tree-heading">([^<]+)<\/h2>/g)].map(
      (m) => m[1]
    );
    expect(order).toEqual(["Kern Android", "Kern Desktop", "kernkraft", "Changelogs"]);
  });

  test("a doc's source line names repo, path and tag, and links to the blob at the tag", () => {
    // The tag is Kern Android's latest release as the build fetched it, so the
    // test holds for whichever release the content came from.
    const tag = RELEASES.android.tag;
    const doc = docMeta("kern-architecture");
    expect(doc.ref).toBe(tag);
    const out = plain(renderToString(<SourceLine doc={doc} />));
    expect(out).toContain(`kern-android · docs/architecture.md · ${tag} ·`);
    expect(out).toContain(
      `href="https://github.com/verycareful/kern-android/blob/${tag}/docs/architecture.md">view on GitHub</a>`
    );
  });

  test("a doc from a branch says it has no release tag", () => {
    const doc = { ...docMeta("kernkraft-readme"), ref: "main", isTag: false };
    expect(plain(renderToString(<SourceLine doc={doc} />))).toContain(
      "kernkraft · README.md · main (no release tag yet) ·"
    );
  });
});

describe("the docs page in the browser", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(async () => {
    window.location.hash = "";
    container = document.createElement("div");
    container.innerHTML = renderToString(<DocsPage meta={DOCS_META} html={html} />);
    document.body.append(container);
    await act(async () => {
      root = hydrateRoot(container, <DocsPage meta={DOCS_META} html={html} />);
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const visible = () =>
    [...container.querySelectorAll<HTMLElement>("article[data-doc]")]
      .filter((a) => !a.hidden)
      .map((a) => a.id);

  async function go(hash: string) {
    await act(async () => {
      window.location.hash = hash;
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
  }

  test("with no address it shows the Kern Android overview alone", () => {
    expect(visible()).toEqual(["kern-readme"]);
    expect(container.querySelector('.docs-tree a[aria-current="page"]')?.textContent).toBe(
      "Overview"
    );
  });

  test("#kern-architecture shows that doc, its tree entry and its contents", async () => {
    await go("#kern-architecture");
    expect(visible()).toEqual(["kern-architecture"]);
    expect(container.querySelector("#kern-architecture h1")?.textContent).toBeTruthy();
    expect(container.querySelector('.docs-tree a[aria-current="page"]')?.getAttribute("href")).toBe(
      "#kern-architecture"
    );
    const toc = [...container.querySelectorAll(".docs-toc a")].map((a) => a.getAttribute("href"));
    expect(toc.length).toBe(docMeta("kern-architecture").toc.length);
    expect(toc.every((href) => href?.startsWith("#kern-architecture--"))).toBe(true);
  });

  test("a section address opens its doc", async () => {
    await go("#desktop-testing--testing");
    expect(visible()).toEqual(["desktop-testing"]);
  });

  test("Contents opens and closes the tree", async () => {
    const button = container.querySelector<HTMLButtonElement>(".docs-contents-button")!;
    const layout = container.querySelector(".docs-layout")!;
    expect(button.getAttribute("aria-expanded")).toBe("false");
    await act(async () => button.click());
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(layout.hasAttribute("data-tree-open")).toBe(true);
    await act(async () => container.querySelector<HTMLAnchorElement>(".docs-tree a")!.click());
    expect(layout.hasAttribute("data-tree-open")).toBe(false);
  });
});

describe("search", () => {
  test("a word only kern-desktop's Testing section has finds that doc first", () => {
    expect(searchDocs("WebKitWebDriver")[0]?.id).toBe("desktop-testing");
  });

  test("too short a query finds nothing", () => {
    expect(searchDocs("k")).toEqual([]);
  });
});
