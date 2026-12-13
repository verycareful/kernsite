// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// The docs page's address: #<slug> opens a doc, #<slug>--<heading id> a
// section of it. The section part is the heading element's own id.
export type DocsLocation = { slug: string; section: string | null };

export const SECTION_SEPARATOR = "--";

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function parseDocsHash(
  hash: string,
  slugs: ReadonlySet<string>,
  fallback: string
): DocsLocation {
  const value = decode(hash.replace(/^#/, ""));
  if (slugs.has(value)) return { slug: value, section: null };
  const cut = value.indexOf(SECTION_SEPARATOR);
  if (cut > 0) {
    const slug = value.slice(0, cut);
    if (slugs.has(slug) && value.length > cut + SECTION_SEPARATOR.length) {
      return { slug, section: value };
    }
  }
  return { slug: fallback, section: null };
}

export function sectionHash(slug: string, headingId: string): string {
  return `#${slug}${SECTION_SEPARATOR}${headingId}`;
}
