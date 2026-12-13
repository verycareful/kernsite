// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { describe, expect, test } from "vitest";
import { cspFor, scriptHash } from "./csp.ts";

describe("cspFor", () => {
  test("hashes each inline script into script-src", () => {
    const csp = cspFor(["a"]);
    expect(csp).toContain(
      "script-src 'self' 'sha256-ypeBEsobvcr6wjGzmiPcTaeG7/gUfE5yuYB3ha/uSLs='"
    );
    expect(csp).toContain("connect-src 'none'");
  });

  test("with no inline script, script-src is self alone", () => {
    expect(cspFor([])).toContain("script-src 'self';");
    expect(cspFor([])).not.toContain("sha256");
  });

  test("is exactly the site policy", () => {
    expect(cspFor(["a"])).toBe(
      "default-src 'self'; img-src 'self' data:; style-src 'self'; font-src 'self'; " +
        `script-src 'self' ${scriptHash("a")}; connect-src 'none'; frame-src 'none'; ` +
        "form-action 'none'; base-uri 'self'"
    );
  });
});
