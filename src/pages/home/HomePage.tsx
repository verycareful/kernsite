// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { FollowOneFile } from "./FollowOneFile";
import { Formats } from "./Formats";
import { GET_KERN_ID, Hero } from "./Hero";
import "./home.css";

export function HomePage() {
  return (
    <>
      <Hero />
      <Formats />
      <FollowOneFile />
      <div id={GET_KERN_ID} className="platforms">
        <section id="android" className="home-section" aria-labelledby="android-title">
          <h2 id="android-title">Kern for Android</h2>
        </section>
        <section id="linux" className="home-section" aria-labelledby="linux-title">
          <h2 id="linux-title">Kern for Linux</h2>
        </section>
      </div>
    </>
  );
}
