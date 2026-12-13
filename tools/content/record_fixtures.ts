// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Records tools/content/fixtures/ from the live GitHub API: runs the content
// fetch through a transport that saves every answer it gets in the fixture
// layout (see fixtures/README.md). Release records keep only the fields the
// site reads. Extra paths, such as images a doc shows, can be listed as
// arguments in the form <repo key>:<path>, for example android:brand/kern-lockup.png.
//
// Usage: GITHUB_TOKEN=... node tools/content/record_fixtures.ts [key:path ...]
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { REPOS } from "./config.ts";
import { FIXTURES_DIR, fetchContent } from "./fetch.ts";
import { createClient, fixturePath, networkTransport, type Transport } from "./github.ts";

const RELEASE_FIELDS = ["tag_name", "published_at", "html_url"] as const;
const ASSET_FIELDS = ["name", "browser_download_url"] as const;

function pick<T extends string>(record: Record<string, unknown>, keys: readonly T[]) {
  return Object.fromEntries(keys.map((k) => [k, record[k]]));
}

function trimRelease(body: Uint8Array): string {
  const record = JSON.parse(new TextDecoder().decode(body)) as Record<string, unknown>;
  const assets = (record.assets as Record<string, unknown>[]).map((a) => pick(a, ASSET_FIELDS));
  return JSON.stringify({ ...pick(record, RELEASE_FIELDS), assets }, null, 2) + "\n";
}

function trimTags(body: Uint8Array): string {
  const tags = JSON.parse(new TextDecoder().decode(body)) as Record<string, unknown>[];
  return (
    JSON.stringify(
      tags.map((t) => ({ name: t.name })),
      null,
      2
    ) + "\n"
  );
}

function recording(transport: Transport, dir: string): Transport {
  return async (url, headers) => {
    const response = await transport(url, headers);
    const file = fixturePath(url);
    if (response.status === 200 && file) {
      const full = resolve(dir, file);
      mkdirSync(dirname(full), { recursive: true });
      if (file.endsWith("releases-latest.json")) writeFileSync(full, trimRelease(response.body));
      else if (file.endsWith("tags.json")) writeFileSync(full, trimTags(response.body));
      else writeFileSync(full, response.body);
    }
    return response;
  };
}

async function main(extra: string[]): Promise<void> {
  for (const sub of ["api", "raw"])
    rmSync(resolve(FIXTURES_DIR, sub), { recursive: true, force: true });
  const client = createClient(recording(networkTransport, FIXTURES_DIR), {
    token: process.env.GITHUB_TOKEN || undefined,
  });
  const content = await fetchContent(client);
  const refs: Record<keyof typeof REPOS, string> = {
    android: content.releases.android.tag,
    linux: content.releases.linux?.tag ?? "main",
    core: content.releases.core.ref,
  };
  for (const item of extra) {
    const [key, path] = item.split(/:(.*)/) as [keyof typeof REPOS, string];
    if (!(key in REPOS) || !path) throw new Error(`not <repo key>:<path>: ${item}`);
    if ((await client.raw(REPOS[key], path, refs[key])) === null) {
      throw new Error(`missing: ${REPOS[key]}@${refs[key]}:${path}`);
    }
  }
  console.log(
    `recorded: ${Object.entries(refs)
      .map(([k, r]) => `${k} ${r}`)
      .join(", ")}`
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(`error: ${(error as Error).message}`);
    process.exit(1);
  }
}
