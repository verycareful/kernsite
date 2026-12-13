// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { RELEASES, type Release } from "../../data/releases";
import { PermissionSheet } from "./PermissionSheet";
import { PhoneDemo } from "./PhoneDemo";

// Kern Android's minSdk is 26, which is Android 8.0.
export const ANDROID_MIN = "Android 8.0 or later";

export function apkLabel(release: Release): string {
  return `Download Kern ${release.tag} (alpha, debug build, ${ANDROID_MIN})`;
}

export function Android({ release = RELEASES.android }: { release?: Release }) {
  const apk = release.assets.apk;
  return (
    <section id="android" className="home-section" aria-labelledby="android-title">
      <h2 id="android-title">Kern for Android</h2>
      <div className="android-layout">
        <PhoneDemo />
        <div className="android-get">
          {apk ? (
            <a className="button button-primary" href={apk}>
              {apkLabel(release)}
            </a>
          ) : (
            <p>First release coming soon</p>
          )}
          <p className="android-notes">
            An APK from <a href={release.url}>the {release.tag} release on GitHub</a>. Your phone
            will ask you to allow installs from your browser.
          </p>
        </div>
      </div>
      <PermissionSheet />
    </section>
  );
}
