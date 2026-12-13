// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { RELEASES } from "../../data/releases";
import { blobUrl, REPOS } from "../../data/repos";

export type TrustItem = { label: string; href: string };

export const AGPL_URL = "https://www.gnu.org/licenses/agpl-3.0.html";

// Each claim links to where it can be checked: Kern Android's manifest at the
// release (it declares no network permission), kern-desktop's CI (it runs
// the app in a network namespace with no interfaces and fails on any
// connection), and the licence (free software, no paid tier).
export function trustItems(androidTag: string, linuxRef: string): TrustItem[] {
  const manifest = blobUrl(REPOS.android, androidTag, "AndroidManifest.xml");
  const ci = blobUrl(REPOS.linux, linuxRef, ".github/workflows/ci.yml");
  return [
    { label: "no account", href: manifest },
    { label: "no ads", href: AGPL_URL },
    { label: "no telemetry", href: ci },
    { label: "no cloud", href: manifest },
    { label: "no subscription", href: AGPL_URL },
    { label: "no network", href: ci },
  ];
}

export const TRUST_ITEMS = trustItems(RELEASES.android.tag, RELEASES.linux?.tag ?? "main");

export function TrustStrip() {
  return (
    <ul className="trust-strip" aria-label="What Kern does not do">
      {TRUST_ITEMS.map((item) => (
        <li key={item.label}>
          <a href={item.href}>{item.label}</a>
        </li>
      ))}
    </ul>
  );
}
