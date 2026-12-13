// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 Sricharan Suresh (github.com/verycareful)
import { Layout } from "../../components/Layout";
import { DOCS_META, type DocsHtml } from "../../data/docs";
import { DocsPage } from "./DocsPage";

export function DocsRoot({ html }: { html: DocsHtml }) {
  return (
    <Layout page="docs">
      <DocsPage meta={DOCS_META} html={html} />
    </Layout>
  );
}
