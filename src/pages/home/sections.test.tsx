// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { COMPETITORS } from "../../../e2e/helpers";
import { FOLLOW_PATHS, FollowOneFile } from "./FollowOneFile";
import { Formats } from "./Formats";
import { Kernkraft } from "./Kernkraft";

const plain = (html: string) => html.replaceAll("<!-- -->", "");

describe("Follow one file", () => {
  const html = plain(renderToString(<FollowOneFile />));

  test("both paths' words are in the HTML", () => {
    for (const path of FOLLOW_PATHS) {
      expect(html).toContain(path.title);
      for (const step of path.steps) expect(html).toContain(step.replaceAll("'", "&#x27;"));
    }
  });

  test("names no competitor", () => {
    for (const name of COMPETITORS) expect(html).not.toContain(name);
  });
});

describe("What Kern opens", () => {
  test("a row per format, with both platforms", () => {
    const html = plain(renderToString(<Formats />));
    expect(html.match(/<tr>/g)?.length).toBe(9);
    expect(html).toContain(".xlsx .xls");
    expect(html).toContain('class="avail avail-coming">Coming');
  });
});

describe("The core underneath", () => {
  const html = plain(renderToString(<Kernkraft />)).replaceAll("&#x27;", "'");

  test("says Kern Android still opens most formats with Apache POI", () => {
    expect(html).toContain("Kern Android uses it for PDFs");
    expect(html).toContain("Apache POI");
    expect(html).not.toContain("does everything");
  });
});
