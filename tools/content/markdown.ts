// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// Turns one repository Markdown file into the HTML the docs page shows.
// The output makes no request of its own: a remote image becomes a link to
// it, a relative image is served from the site, and a link to a file the site
// carries points into the docs page. Everything else links to GitHub at the
// ref the doc was taken from.
import type { Element, ElementContent, Root as HastRoot } from "hast";
import { toString as hastText } from "hast-util-to-string";
import type { Heading, Root as MdastRoot, RootContent } from "mdast";
import { posix } from "node:path";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import type { TocEntry } from "../../src/data/docs.ts";
import { DOCS_PATH } from "../../src/data/repos.ts";
import { highlight } from "./highlight.ts";

export type { TocEntry };

// A relative image the doc shows, to be copied under media/.
export type Media = { repo: string; ref: string; path: string };

export type RenderedDoc = {
  title: string;
  html: string;
  toc: TocEntry[];
  // Plain text, for search.
  text: string;
  // Every heading id, as rehype-slug gives it, before the slug prefix.
  anchors: string[];
  media: Media[];
};

export type RenderContext = {
  // owner/name of the repository the file comes from.
  repo: string;
  ref: string;
  // The file's path in the repository.
  path: string;
  // The docs slug this rendering is shown under. Heading ids become
  // <slug>--<id>, so the page's own ids never clash with a doc's.
  slug: string;
  // Files the site carries: "<repo>:<path>" -> slug, and, for a file cut into
  // several docs, "<repo>:<path>#<heading id>" -> the slug holding the heading.
  onSite: Map<string, string>;
  // Lift every heading one level, for a doc made of one H2 section.
  promote?: boolean;
};

export const MEDIA_PATH = `${DOCS_PATH}media/`;
const GITHUB = "https://github.com/";

// --- Markdown source helpers ---------------------------------------------

const BADGE = /^\s*\[!\[[^\]]*\]\([^)\s]*\)\]\([^)\s]*\)\s*$/;
const FENCE = /^\s*(```|~~~)/;

// Drops the badge block that follows a README's H1: the run of linked
// shields, blank lines between them, and an HTML comment right after them.
export function stripBadgeBlock(md: string): string {
  const lines = md.split("\n");
  let inFence = false;
  let h1 = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (FENCE.test(line)) inFence = !inFence;
    if (!inFence && /^#\s/.test(line)) {
      h1 = i;
      break;
    }
  }
  if (h1 < 0) return md;

  let end = h1 + 1;
  let badges = 0;
  while (end < lines.length) {
    const line = lines[end] ?? "";
    if (BADGE.test(line)) badges++;
    else if (line.trim() !== "") break;
    end++;
  }
  if (badges === 0) return md;

  if ((lines[end] ?? "").trimStart().startsWith("<!--")) {
    while (end < lines.length && !(lines[end] ?? "").includes("-->")) end++;
    end++;
    while (end < lines.length && (lines[end] ?? "").trim() === "") end++;
  }
  return [...lines.slice(0, h1 + 1), "", ...lines.slice(end)].join("\n");
}

function parseMarkdown(md: string): MdastRoot {
  return unified().use(remarkParse).use(remarkGfm).parse(md);
}

function mdText(node: RootContent | Heading): string {
  if ("value" in node && typeof node.value === "string") return node.value;
  if ("children" in node) return (node.children as RootContent[]).map(mdText).join("");
  return "";
}

// Cuts Markdown at its H2 headings. The first section, when there is text
// before the first H2, has the heading "".
export function splitAtH2(md: string): { heading: string; body: string }[] {
  const tree = parseMarkdown(md);
  const starts: { heading: string; offset: number }[] = [];
  for (const node of tree.children) {
    if (node.type === "heading" && node.depth === 2 && node.position) {
      starts.push({ heading: mdText(node).trim(), offset: node.position.start.offset ?? 0 });
    }
  }
  const sections: { heading: string; body: string }[] = [];
  const first = md.slice(0, starts[0]?.offset ?? md.length);
  if (first.trim() !== "") sections.push({ heading: "", body: first });
  starts.forEach((start, i) => {
    sections.push({ heading: start.heading, body: md.slice(start.offset, starts[i + 1]?.offset) });
  });
  return sections;
}

// The chosen sections of a file, in the file's order.
export function pickSections(md: string, headings: string[]): string {
  const sections = splitAtH2(md).filter((s) => headings.includes(s.heading));
  const found = new Set(sections.map((s) => s.heading));
  const missing = headings.filter((h) => !found.has(h));
  if (missing.length) throw new Error(`no section ${missing.map((h) => `"${h}"`).join(", ")}`);
  return sections.map((s) => s.body.trimEnd()).join("\n\n") + "\n";
}

// --- Links and images ----------------------------------------------------

function isExternal(url: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//");
}

function splitFragment(url: string): [string, string] {
  const hash = url.indexOf("#");
  return hash < 0 ? [url, ""] : [url.slice(0, hash), url.slice(hash + 1)];
}

// A path in the repository for a link written in the file at ctx.path, or
// null when it leaves the repository.
function repoPath(target: string, from: string): string | null {
  const joined = target.startsWith("/")
    ? posix.normalize(target.slice(1))
    : posix.normalize(posix.join(posix.dirname(from), target));
  if (joined === ".." || joined.startsWith("../")) return null;
  return joined === "." ? "" : joined.replace(/\/$/, "");
}

function docsHref(slug: string, fragment: string): string {
  return `${DOCS_PATH}#${slug}${fragment ? `--${fragment}` : ""}`;
}

function onSiteHref(
  ctx: RenderContext,
  repo: string,
  path: string,
  fragment: string
): string | null {
  const bySection = fragment ? ctx.onSite.get(`${repo}:${path}#${fragment}`) : undefined;
  const slug = bySection ?? ctx.onSite.get(`${repo}:${path}`);
  return slug ? docsHref(slug, fragment) : null;
}

function githubHref(repo: string, ref: string, path: string, isDir: boolean, fragment: string) {
  const kind = isDir || path === "" ? "tree" : "blob";
  return `${GITHUB}${repo}/${kind}/${ref}/${path}${fragment ? `#${fragment}` : ""}`;
}

// The href a link in the doc gets, or null to drop the link and keep its text.
export function rewriteHref(href: string, ctx: RenderContext): string | null {
  if (href === "#" || href === "") return null;

  if (isExternal(href)) {
    // A GitHub link to a file the site carries points at the site.
    const match = href.match(
      /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/[^/]+\/([^#?]+)(?:#(.*))?$/
    );
    if (match) {
      const [, repo, path, fragment] = match as unknown as [string, string, string, string?];
      return onSiteHref(ctx, repo, decodeURIComponent(path), fragment ?? "") ?? href;
    }
    return href;
  }

  const [target, fragment] = splitFragment(href);
  if (target === "") return onSiteHref(ctx, ctx.repo, ctx.path, fragment) ?? `#${fragment}`;
  const path = repoPath(decodeURIComponent(target.split("?")[0] ?? ""), ctx.path);
  if (path === null) return `${GITHUB}${ctx.repo}`;
  return (
    onSiteHref(ctx, ctx.repo, path, fragment) ??
    githubHref(ctx.repo, ctx.ref, path, target.endsWith("/") || target === ".", fragment)
  );
}

function textNode(value: string): ElementContent {
  return { type: "text", value };
}

function imageAlt(img: Element): string {
  const alt = img.properties.alt;
  return typeof alt === "string" && alt.trim() ? alt : "image";
}

// Links and images: see the module comment.
function rehypeKernLinks(ctx: RenderContext, media: Media[]) {
  return (tree: HastRoot) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName === "img") {
        const src = String(node.properties.src ?? "");
        if (src && !isExternal(src)) {
          const path = repoPath(src.split(/[?#]/)[0] ?? "", ctx.path);
          if (path) {
            media.push({ repo: ctx.repo, ref: ctx.ref, path });
            node.properties.src = `${MEDIA_PATH}${ctx.repo.split("/")[1]}/${path}`;
            delete node.properties.loading;
            return;
          }
        }
        if (!parent || index === undefined) return;
        const insideLink = parent.type === "element" && parent.tagName === "a";
        const replacement: ElementContent = insideLink
          ? textNode(imageAlt(node))
          : src
            ? {
                type: "element",
                tagName: "a",
                properties: { href: src },
                children: [textNode(imageAlt(node))],
              }
            : textNode(imageAlt(node));
        parent.children.splice(index, 1, replacement);
        return [SKIP, index];
      }
      if (node.tagName === "a" && typeof node.properties.href === "string") {
        const href = rewriteHref(node.properties.href, ctx);
        if (href === null && parent && index !== undefined) {
          parent.children.splice(index, 1, ...node.children);
          return [SKIP, index];
        }
        if (href !== null) node.properties.href = href;
      }
      return undefined;
    });
  };
}

// --- Headings, code, sanitising ------------------------------------------

function remarkPromote(options: { on: boolean }) {
  return (tree: MdastRoot) => {
    if (!options.on) return;
    visit(tree, "heading", (node) => {
      if (node.depth > 1) node.depth = (node.depth - 1) as Heading["depth"];
    });
  };
}

function headingDepth(tag: string): number {
  const match = tag.match(/^h([1-6])$/);
  return match ? Number(match[1]) : 0;
}

// Collects the title, the anchors and the table of contents, and prefixes
// every heading id with the slug.
function rehypeHeadings(ctx: RenderContext, out: Pick<RenderedDoc, "title" | "toc" | "anchors">) {
  return (tree: HastRoot) => {
    visit(tree, "element", (node) => {
      const depth = headingDepth(node.tagName);
      if (!depth) return;
      const text = hastText(node).trim();
      if (depth === 1 && !out.title) out.title = text;
      const id = node.properties.id;
      if (typeof id !== "string") return;
      out.anchors.push(id);
      if (depth === 2 || depth === 3) out.toc.push({ id, text, depth });
      node.properties.id = `${ctx.slug}--${id}`;
    });
  };
}

function rehypeHighlight() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "pre" || !parent || index === undefined) return;
      const code = node.children.find(
        (c): c is Element => c.type === "element" && c.tagName === "code"
      );
      if (!code) return;
      const classes = code.properties.className;
      const lang = (Array.isArray(classes) ? classes : [])
        .map(String)
        .find((c) => c.startsWith("language-"))
        ?.slice("language-".length);
      const pre = lang ? highlight(hastText(code).replace(/\n$/, ""), lang.toLowerCase()) : null;
      if (pre) parent.children.splice(index, 1, pre);
      return SKIP;
    });
  };
}

// GitHub's own rules for what HTML a README may carry, with images limited
// to the attributes the site uses.
const SCHEMA: SanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    img: ["alt", "src", "width", "height", "title"],
  },
};

export function renderDoc(md: string, ctx: RenderContext): RenderedDoc {
  const out: RenderedDoc = { title: "", html: "", toc: [], text: "", anchors: [], media: [] };
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkPromote, { on: Boolean(ctx.promote) })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize, SCHEMA)
    .use(rehypeSlug)
    .use(rehypeHeadings, ctx, out)
    .use(rehypeKernLinks, ctx, out.media)
    .use(rehypeHighlight)
    .use(rehypeStringify);
  const tree = processor.runSync(processor.parse(md)) as HastRoot;
  out.html = processor.stringify(tree);
  out.text = hastText(tree).replace(/\s+/g, " ").trim();
  return out;
}
