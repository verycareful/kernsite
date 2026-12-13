// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { MarkTrail } from "../../components/MarkTrail";

export function HomePage() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <MarkTrail />
      <h1 id="hero-title">Your documents stay on your device.</h1>
    </section>
  );
}
