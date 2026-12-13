// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Fetches what the pages are built from: the latest release of Kern Android
// and Kern Desktop, the newest kernkraft tag, and the Markdown of every doc in
// config.ts at those refs. Writes .content/releases.json and .content/raw/,
// then renders the docs (render.ts) and copies the images they show.
//
// Usage: node tools/content/fetch.ts
//   KERNSITE_CONTENT=fixtures  answers from tools/content/fixtures/, no network
//   GITHUB_TOKEN               sent to the API when set (higher rate limit)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DEFAULT_BRANCH, DOCS, REPOS, type DocSource } from "./config.ts";
import {
  ContentError,
  createClient,
  fixtureTransport,
  networkTransport,
  type Client,
} from "./github.ts";
import { latestVersionTag, parseLatestRelease, type Release } from "./releases.ts";
import { renderAll, writeRendered } from "./render.ts";
import type { Media } from "./markdown.ts";

export const ROOT = resolve(import.meta.dirname, "../..");
export const CONTENT_DIR = resolve(ROOT, ".content");
export const FIXTURES_DIR = resolve(import.meta.dirname, "fixtures");

export type CoreRef = { ref: string; isTag: boolean };
export type Releases = { android: Release; linux: Release | null; core: CoreRef };
export type FetchedDoc = DocSource & {
  repoName: string;
  ref: string;
  isTag: boolean;
  markdown: string;
};
export type Content = { releases: Releases; docs: FetchedDoc[] };

async function latestRelease(client: Client, repo: string): Promise<Release | null> {
  const json = await client.json(repo, "/releases/latest");
  if (json === null) return null;
  try {
    return parseLatestRelease(json);
  } catch (error) {
    throw new ContentError(`latest release does not parse: ${(error as Error).message}`, {
      repo,
      path: "releases/latest",
    });
  }
}

async function coreRef(client: Client, repo: string): Promise<CoreRef> {
  const json = await client.json(repo, "/tags?per_page=100");
  const names = Array.isArray(json)
    ? json
        .map((t) => (t as { name?: unknown }).name)
        .filter((n): n is string => typeof n === "string")
    : [];
  const tag = latestVersionTag(names);
  return tag ? { ref: tag, isTag: true } : { ref: DEFAULT_BRANCH, isTag: false };
}

export async function fetchContent(client: Client): Promise<Content> {
  const android = await latestRelease(client, REPOS.android);
  if (!android) {
    throw new ContentError("Kern Android has no published release", {
      repo: REPOS.android,
      path: "releases/latest",
    });
  }
  if (!android.assets.apk) {
    throw new ContentError("Kern Android's latest release has no .apk asset", {
      repo: REPOS.android,
      ref: android.tag,
    });
  }
  const linux = await latestRelease(client, REPOS.linux);
  const core = await coreRef(client, REPOS.core);
  const releases: Releases = { android, linux, core };

  const refs = {
    android: { ref: android.tag, isTag: true },
    linux: linux ? { ref: linux.tag, isTag: true } : { ref: DEFAULT_BRANCH, isTag: false },
    core,
  };

  const files = new Map<string, string>();
  const docs: FetchedDoc[] = [];
  for (const doc of DOCS) {
    const repoName = REPOS[doc.repo];
    const { ref, isTag } = refs[doc.repo];
    const key = `${repoName}@${ref}:${doc.path}`;
    let markdown = files.get(key);
    if (markdown === undefined) {
      const bytes = await client.raw(repoName, doc.path, ref);
      if (bytes === null) {
        throw new ContentError("a listed doc is missing at the ref", {
          repo: repoName,
          ref,
          path: doc.path,
        });
      }
      markdown = new TextDecoder().decode(bytes);
      files.set(key, markdown);
    }
    docs.push({ ...doc, repoName, ref, isTag, markdown });
  }
  return { releases, docs };
}

export function writeRaw(content: Content, dir = CONTENT_DIR): void {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(resolve(dir, "raw"), { recursive: true });
  writeFileSync(resolve(dir, "releases.json"), JSON.stringify(content.releases, null, 2) + "\n");
  const index = content.docs.map(({ slug, ref, repoName, path }) => ({
    slug,
    ref,
    repo: repoName,
    path,
  }));
  for (const doc of content.docs)
    writeFileSync(resolve(dir, "raw", `${doc.slug}.md`), doc.markdown);
  writeFileSync(resolve(dir, "raw", "index.json"), JSON.stringify(index, null, 2) + "\n");
}

export function clientFromEnv(env = process.env): Client {
  const transport =
    env.KERNSITE_CONTENT === "fixtures" ? fixtureTransport(FIXTURES_DIR) : networkTransport;
  return createClient(transport, { token: env.GITHUB_TOKEN || undefined });
}

// Copies each relative image the docs show to .content/media/<repo name>/.
export async function fetchMedia(client: Client, media: Media[], dir = CONTENT_DIR): Promise<void> {
  for (const item of media) {
    const bytes = await client.raw(item.repo, item.path, item.ref);
    if (bytes === null) {
      throw new ContentError("an image a doc shows is missing", item);
    }
    const out = resolve(dir, "media", item.repo.split("/")[1] ?? item.repo, item.path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, bytes);
  }
}

async function main(): Promise<void> {
  const client = clientFromEnv();
  const content = await fetchContent(client);
  writeRaw(content);
  const rendered = renderAll(content.docs);
  writeRendered(rendered, CONTENT_DIR);
  await fetchMedia(client, rendered.media);
  const { releases } = content;
  console.log(
    `content: android ${releases.android.tag}, linux ${releases.linux?.tag ?? "none (coming soon)"}, ` +
      `kernkraft ${releases.core.ref}; ${content.docs.length} docs, ${rendered.media.length} images`
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    await main();
  } catch (error) {
    console.error(`error: ${(error as Error).message}`);
    process.exit(1);
  }
}
