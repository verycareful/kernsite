// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)

// schema.org structured data for the home page: the FAQ and one
// SoftwareApplication per released app.
import type { FaqEntry } from "../data/faq";
import type { Release } from "../data/releases";
import { SITE_URL } from "../data/repos";

const CONTEXT = "https://schema.org";

export type Platform = "android" | "linux";

const PLATFORM: Record<
  Platform,
  { name: string; operatingSystem: string; download: (r: Release) => string | undefined }
> = {
  android: {
    name: "Kern for Android",
    operatingSystem: "Android 8.0+",
    download: (r) => r.assets.apk,
  },
  linux: {
    name: "Kern for Linux",
    operatingSystem: "Linux",
    download: (r) => r.assets.appimage ?? r.assets.deb,
  },
};

export function faqJsonLd(faq: FaqEntry[]): object {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export function appJsonLd(release: Release, platform: Platform): object {
  const p = PLATFORM[platform];
  return {
    "@context": CONTEXT,
    "@type": "SoftwareApplication",
    name: p.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: p.operatingSystem,
    softwareVersion: release.tag,
    datePublished: release.publishedAt,
    downloadUrl: p.download(release) ?? release.url,
    url: SITE_URL,
    license: "https://www.gnu.org/licenses/agpl-3.0.html",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

// The home page's blocks: the FAQ, Android, and Linux once it has a release.
export function homeJsonLd(
  faq: FaqEntry[],
  releases: { android: Release; linux: Release | null }
): object[] {
  const blocks = [faqJsonLd(faq), appJsonLd(releases.android, "android")];
  if (releases.linux) blocks.push(appJsonLd(releases.linux, "linux"));
  return blocks;
}
