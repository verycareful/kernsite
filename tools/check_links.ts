// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Checks every internal link in the built site: each href and src that stays
// on the site must name a file in the build, and its #fragment, if any, must
// be an id on that page. Links to other sites are left alone.
// Usage: node tools/check_links.ts dist
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BASE = "/kernsite/";
const SITE_ORIGIN = "https://check.invalid";

export type BrokenLink = { page: string; link: string; reason: string };

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

export function linksIn(html: string): string[] {
  return [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => decodeEntities(m[1]!));
}

export function idsIn(html: string): Set<string> {
  return new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((m) => decodeEntities(m[1]!)));
}

// The site path of a built file: dist/docs/index.html is /kernsite/docs/.
function sitePath(dist: string, file: string): string {
  const rel = relative(dist, file).split("\\").join("/");
  return BASE + rel.replace(/(^|\/)index\.html$/, "$1");
}

// The built file a site path names, or null when the path is outside the site.
function fileFor(dist: string, pathname: string): string | null {
  if (!pathname.startsWith(BASE)) return null;
  const rest = decodeURIComponent(pathname.slice(BASE.length));
  const target = resolve(dist, rest);
  if (pathname.endsWith("/")) return join(target, "index.html");
  return target;
}

export function checkLinks(dist: string): BrokenLink[] {
  const root = resolve(dist);
  const pages = htmlFiles(root);
  const ids = new Map(pages.map((p) => [p, idsIn(readFileSync(p, "utf8"))]));
  const broken: BrokenLink[] = [];

  for (const page of pages) {
    const here = new URL(sitePath(root, page), SITE_ORIGIN);
    const shown = relative(root, page);
    for (const link of linksIn(readFileSync(page, "utf8"))) {
      if (link === "") {
        broken.push({ page: shown, link, reason: "empty link" });
        continue;
      }
      const url = new URL(link, here);
      if (url.origin !== SITE_ORIGIN) continue;
      const file = fileFor(root, url.pathname);
      if (file === null) {
        broken.push({ page: shown, link, reason: `outside ${BASE}` });
        continue;
      }
      if (!existsSync(file)) {
        broken.push({ page: shown, link, reason: "no such file in the build" });
        continue;
      }
      const fragment = decodeURIComponent(url.hash.slice(1));
      if (fragment === "") continue;
      const targetIds = ids.get(file);
      if (!targetIds) {
        broken.push({ page: shown, link, reason: "fragment on a file that is not a page" });
      } else if (!targetIds.has(fragment)) {
        broken.push({ page: shown, link, reason: `no id "${fragment}" on that page` });
      }
    }
  }
  return broken;
}

function main(): void {
  const dist = process.argv[2] ?? "dist";
  const broken = checkLinks(dist);
  for (const b of broken) console.error(`${b.page}: ${b.link}: ${b.reason}`);
  if (broken.length > 0) {
    console.error(`${broken.length} broken internal link(s)`);
    process.exit(1);
  }
  console.log(`ok: every internal link in ${dist} resolves`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
