// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The GitHub REST API, as the content build uses it. Requests go through a
// Transport, so tests and fixture builds answer them without the network.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { API } from "./config.ts";

export type Response = { status: number; headers: Record<string, string>; body: Uint8Array };
export type Transport = (url: string, headers: Record<string, string>) => Promise<Response>;

// A failure the build stops on. Its message names the repository, the ref and
// the path, so the fix is clear from the build log alone.
export class ContentError extends Error {
  readonly repo: string;
  readonly ref: string;
  readonly path: string;

  constructor(problem: string, where: { repo: string; ref?: string; path?: string }) {
    const ref = where.ref ?? "";
    const path = where.path ?? "";
    super(
      `${problem} (repo ${where.repo}${ref ? `, ref ${ref}` : ""}${path ? `, path ${path}` : ""})`
    );
    this.name = "ContentError";
    this.repo = where.repo;
    this.ref = ref;
    this.path = path;
  }
}

// Server errors are retried this many times before the build fails.
const RETRIES = 2;
const RAW = "application/vnd.github.raw";
const JSON_TYPE = "application/vnd.github+json";

export type Client = {
  // Parsed JSON, or null on a 404.
  json(repo: string, apiPath: string): Promise<unknown | null>;
  // The file's bytes at the ref, or null on a 404.
  raw(repo: string, path: string, ref: string): Promise<Uint8Array | null>;
};

export function createClient(
  transport: Transport,
  options: { token?: string; retryDelayMs?: number } = {}
): Client {
  const delay = options.retryDelayMs ?? 1000;

  async function get(
    url: string,
    accept: string,
    where: { repo: string; ref?: string; path?: string }
  ): Promise<Uint8Array | null> {
    const headers: Record<string, string> = {
      accept,
      "x-github-api-version": "2022-11-28",
      "user-agent": "kernsite-build",
    };
    if (options.token) headers.authorization = `Bearer ${options.token}`;

    let last = "";
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      if (attempt > 0 && delay > 0) await new Promise((r) => setTimeout(r, delay * attempt));
      let response: Response;
      try {
        response = await transport(url, headers);
      } catch (error) {
        last = `request failed: ${(error as Error).message}`;
        continue;
      }
      const { status } = response;
      if (status === 200) return response.body;
      if (status === 404) return null;
      const remaining = response.headers["x-ratelimit-remaining"];
      if ((status === 403 || status === 429) && remaining === "0") {
        throw new ContentError(
          `GitHub API rate limit reached; set GITHUB_TOKEN or wait until the limit resets`,
          where
        );
      }
      if (status >= 500) {
        last = `HTTP ${status}`;
        continue;
      }
      throw new ContentError(`GitHub answered HTTP ${status} for ${url}`, where);
    }
    throw new ContentError(`GitHub failed ${RETRIES + 1} times (${last}) for ${url}`, where);
  }

  return {
    async json(repo, apiPath) {
      const body = await get(`${API}/repos/${repo}${apiPath}`, JSON_TYPE, { repo, path: apiPath });
      if (body === null) return null;
      try {
        return JSON.parse(new TextDecoder().decode(body));
      } catch {
        throw new ContentError(`GitHub sent JSON that does not parse`, { repo, path: apiPath });
      }
    },
    async raw(repo, path, ref) {
      const url = `${API}/repos/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(ref)}`;
      return get(url, RAW, { repo, ref, path });
    },
  };
}

// The live API, through Node's own fetch.
export const networkTransport: Transport = async (url, headers) => {
  const response = await fetch(url, { headers });
  const out: Record<string, string> = {};
  response.headers.forEach((value, key) => (out[key] = value));
  return {
    status: response.status,
    headers: out,
    body: new Uint8Array(await response.arrayBuffer()),
  };
};

// The fixture file (layout in fixtures/README.md) that answers an API URL, or
// null for a URL the fixtures do not hold.
export function fixturePath(url: string): string | null {
  const { pathname, searchParams } = new URL(url);
  const match = pathname.match(/^\/repos\/([^/]+\/[^/]+)\/(.+)$/);
  if (!match) return null;
  const [, repo, rest] = match as unknown as [string, string, string];
  if (rest === "releases/latest") return `api/repos/${repo}/releases-latest.json`;
  if (rest === "tags") return `api/repos/${repo}/tags.json`;
  if (rest.startsWith("contents/")) {
    const path = decodeURIComponent(rest.slice("contents/".length));
    return `raw/${repo}/${searchParams.get("ref")}/${path}`;
  }
  return null;
}

// Answers from tools/content/fixtures/; a missing file is a 404.
export function fixtureTransport(dir: string): Transport {
  return async (url) => {
    const file = fixturePath(url);
    const full = file ? resolve(dir, file) : "";
    if (!file || !full.startsWith(resolve(dir)) || !existsSync(full)) {
      return { status: 404, headers: {}, body: new Uint8Array() };
    }
    return { status: 200, headers: {}, body: new Uint8Array(readFileSync(full)) };
  };
}
