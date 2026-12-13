// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { Android } from "./Android";
import { Faq } from "./Faq";
import { FollowOneFile } from "./FollowOneFile";
import { Formats } from "./Formats";
import { GET_KERN_ID, Hero } from "./Hero";
import "./home.css";
import { Kernkraft } from "./Kernkraft";
import { Linux } from "./Linux";

export function HomePage() {
  return (
    <>
      <Hero />
      <Formats />
      <FollowOneFile />
      <div id={GET_KERN_ID} className="platforms">
        <Android />
        <Linux />
      </div>
      <Kernkraft />
      <Faq />
    </>
  );
}
