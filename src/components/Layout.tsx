// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Nav } from "./Nav";
import "../styles/fonts";
import "../styles/tokens.css";
import "../styles/base.css";
import "./Layout.css";

export type Page = "home" | "docs";

export function Layout({ page, children }: { page: Page; children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav page={page} />
      <main id="main" className={`site-main site-main-${page}`}>
        {children}
      </main>
      <Footer />
    </>
  );
}
