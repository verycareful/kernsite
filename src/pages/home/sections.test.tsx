// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { renderToString } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { COMPETITORS } from "../../../e2e/helpers";
import { FOLLOW_PATHS, FollowOneFile, hopAt, LANES } from "./FollowOneFile";
import { Formats } from "./Formats";
import { Kernkraft } from "./Kernkraft";

const plain = (html: string) => html.replaceAll("<!-- -->", "");

describe("Follow one file", () => {
  const html = plain(renderToString(<FollowOneFile />));

  test("both paths' words are in the HTML", () => {
    for (const path of FOLLOW_PATHS) {
      expect(html).toContain(path.title);
      for (const step of path.steps) expect(html).toContain(step.text.replaceAll("'", "&#x27;"));
    }
    for (const lane of Object.values(LANES)) expect(html).toContain(lane.replaceAll("'", "&#x27;"));
  });

  test("the cloud path leaves the device and comes back; Kern never leaves", () => {
    const [cloud, kern] = FOLLOW_PATHS;
    expect(cloud?.steps.map((s) => s.lane)).toEqual(["device", "remote", "remote", "device"]);
    expect(kern?.steps.every((s) => s.lane === "device")).toBe(true);
    expect(kern?.emptyRemote).toBe("Nothing is sent");
    expect(html).toContain("Nothing is sent");
  });

  test("an arrow marks each step that crosses the line, and only those", () => {
    const [cloud, kern] = FOLLOW_PATHS;
    expect(cloud?.steps.map((_, i) => hopAt(cloud.steps, i))).toEqual([null, "out", null, "back"]);
    expect(kern?.steps.map((_, i) => hopAt(kern.steps, i))).toEqual([null, null, null]);
    expect(html.match(/follow-hop-out/g)?.length).toBe(1);
    expect(html.match(/follow-hop-back/g)?.length).toBe(1);
  });

  test("a line joins each step that stays in its lane to the one before", () => {
    expect(html.match(/follow-stay/g)?.length).toBe(3);
  });

  test("each step's card sits in its lane", () => {
    expect(html.match(/follow-on-remote/g)?.length).toBe(2);
    expect(html.match(/follow-on-device/g)?.length).toBe(5);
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
