// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { MarkTrail } from "../../components/MarkTrail";
import { RequestCounter } from "../../components/RequestCounter";
import { TrustStrip } from "./TrustStrip";

export const GET_KERN_ID = "get";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <MarkTrail />
      <div className="hero-inner">
        <div className="hero-copy">
          <h1 id="hero-title">Your documents stay on your device.</h1>
          <p className="hero-lede">
            Kern is a free, open-source document toolkit for Android and Linux. It opens no network
            connection, so nothing you read or edit leaves your device.
          </p>
          <a className="button button-primary" href={`#${GET_KERN_ID}`}>
            Get Kern
          </a>
        </div>
        <div className="hero-foot">
          <TrustStrip />
          <RequestCounter />
        </div>
      </div>
    </section>
  );
}
