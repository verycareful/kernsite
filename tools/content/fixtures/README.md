# Content fixtures

Release data and Markdown of the three Kern repositories, in the shape the
GitHub REST API returns, for builds and tests with `KERNSITE_CONTENT=fixtures`.

- `api/repos/<owner>/<repo>/releases-latest.json`: `GET /repos/{r}/releases/latest`
  (a missing file is a 404).
- `api/repos/<owner>/<repo>/tags.json`: `GET /repos/{r}/tags`.
- `raw/<owner>/<repo>/<ref>/<path>`: `GET /repos/{r}/contents/{path}?ref={ref}` with
  the raw media type.

Taken on 2026-12-13 at kern-android 0.2.0.2, kern-desktop 0.2.3.0 and kernkraft
0.2.7.4. The Markdown and the tag lists are the repositories' own; the release
records hold only the fields the site reads (tag, date, page, asset names and
download URLs), with the asset names each repository's release workflow gives.
`node tools/content/record_fixtures.ts` records them again from the live API.
