// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";
import { fetchContent } from "./fetch.ts";
import { ContentError, createClient, fixtureTransport, type Transport } from "./github.ts";

const FIXTURES = resolve(import.meta.dirname, "fixtures");
const fixtures = fixtureTransport(FIXTURES);

function text(status: number, body = "", headers: Record<string, string> = {}) {
  return { status, headers, body: new TextEncoder().encode(body) };
}

// The fixtures, with some URLs answered differently.
function withOverrides(overrides: [RegExp, () => ReturnType<Transport>][]): Transport {
  return (url, headers) => {
    for (const [pattern, answer] of overrides) if (pattern.test(url)) return answer();
    return fixtures(url, headers);
  };
}

async function run(transport: Transport) {
  return fetchContent(createClient(transport, { retryDelayMs: 0 }));
}

describe("fetchContent", () => {
  test("the fixtures give all three repos and every listed doc", async () => {
    const content = await run(fixtures);
    expect(content.releases.android.tag).toBe("0.2.0.2");
    expect(content.releases.linux?.tag).toBe("0.2.3.0");
    expect(content.releases.core).toEqual({ ref: "0.2.7.4", isTag: true });
    const readme = content.docs.find((d) => d.slug === "kern-readme")!;
    expect(readme.ref).toBe("0.2.0.2");
    expect(readme.markdown).toContain("# Kern Android");
    expect(content.docs.find((d) => d.slug === "desktop-installing")!.ref).toBe("0.2.3.0");
  });

  test("a Linux 404 on releases/latest means coming soon", async () => {
    const content = await run(
      withOverrides([
        [/kern-desktop\/releases\/latest/, async () => text(404)],
        [/kern-desktop\/contents\/.*ref=main/, async () => text(200, "# Kern Desktop\n")],
      ])
    );
    expect(content.releases.linux).toBeNull();
    // With no release, the Linux docs come from the default branch.
    expect(content.docs.find((d) => d.slug === "desktop-overview")!.ref).toBe("main");
  });

  test("an Android 404 is a fault", async () => {
    await expect(
      run(withOverrides([[/kern-android\/releases\/latest/, async () => text(404)]]))
    ).rejects.toThrow(ContentError);
  });

  test("an Android release with no APK names repo and tag", async () => {
    const release = JSON.stringify({
      tag_name: "0.2.0.2",
      published_at: "2026-12-08T16:53:53Z",
      html_url: "https://github.com/verycareful/kern-android/releases/tag/0.2.0.2",
      assets: [],
    });
    const error = await run(
      withOverrides([[/kern-android\/releases\/latest/, async () => text(200, release)]])
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContentError);
    expect(String((error as Error).message)).toContain("verycareful/kern-android");
    expect(String((error as Error).message)).toContain("0.2.0.2");
  });

  test("kernkraft with no tags uses main", async () => {
    const content = await run(
      withOverrides([
        [/kernkraft\/tags/, async () => text(200, "[]")],
        [/kernkraft\/contents\/.*ref=main/, async () => text(200, "# kernkraft\n")],
      ])
    );
    expect(content.releases.core).toEqual({ ref: "main", isTag: false });
  });

  test("a listed doc missing at the ref names repo, ref and path", async () => {
    const error = await run(
      withOverrides([[/kern-android\/contents\/docs\/fonts\.md/, async () => text(404)]])
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContentError);
    const message = (error as Error).message;
    expect(message).toContain("verycareful/kern-android");
    expect(message).toContain("0.2.0.2");
    expect(message).toContain("docs/fonts.md");
  });

  test("a rate limit says so", async () => {
    const error = await run(
      withOverrides([
        [/releases\/latest/, async () => text(403, "", { "x-ratelimit-remaining": "0" })],
      ])
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContentError);
    expect((error as Error).message).toMatch(/rate limit/);
  });

  test("a 5xx is retried twice, then fails", async () => {
    let calls = 0;
    const flaky: Transport = async (url, headers) => {
      if (/kern-android\/releases\/latest/.test(url)) {
        calls++;
        return text(502);
      }
      return fixtures(url, headers);
    };
    await expect(run(flaky)).rejects.toThrow(ContentError);
    expect(calls).toBe(3);
  });

  test("a 5xx that recovers on a retry succeeds", async () => {
    let calls = 0;
    const flaky: Transport = async (url, headers) => {
      if (/kern-android\/releases\/latest/.test(url) && calls++ < 2) return text(503);
      return fixtures(url, headers);
    };
    const content = await run(flaky);
    expect(content.releases.android.tag).toBe("0.2.0.2");
  });

  test("a token is sent when given", async () => {
    const seen: string[] = [];
    const spy: Transport = (url, headers) => {
      seen.push(headers.authorization ?? "");
      return fixtures(url, headers);
    };
    await fetchContent(createClient(spy, { token: "t0k", retryDelayMs: 0 }));
    expect(seen.every((h) => h === "Bearer t0k")).toBe(true);
  });
});
