# kernsite
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-1.66-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev/)
[![ESLint](https://img.shields.io/badge/ESLint-10-4B32C3?style=flat-square&logo=eslint&logoColor=white)](https://eslint.org/)
[![Prettier](https://img.shields.io/badge/Prettier-3-F7B93E?style=flat-square&logo=prettier&logoColor=black)](https://prettier.io/)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/License-AGPL--3.0--or--later-A42E2B?style=flat-square)](LICENSE)
[![Status: Early Development](https://img.shields.io/badge/Status-Early%20Development-orange?style=flat-square)](.)

The website for Kern, the offline document toolkit for Android and Linux. It
has two pages: a home page that introduces Kern Android, Kern Desktop and the
kernkraft core, and a docs page that renders the Markdown of the three
repositories at their latest release. The pages are prerendered to static
HTML at build time and served from GitHub Pages. A served page requests
nothing from any other origin, and nothing at all once it has loaded; a
Content Security Policy enforces both.

## Building

```bash
npm ci
npm run build
npx vite preview
```

You need Node.js 22.18 or later. The build fetches release data and Markdown
from GitHub, so it needs the network; set `GITHUB_TOKEN` to raise the API
rate limit, or set `KERNSITE_CONTENT=fixtures` to build from the recorded
content in `tools/content/fixtures/` with no network.

## Testing

```bash
tools/gates.sh
```

This runs every check in order: the tool tests, licence headers, prose,
types, lint, formatting, the unit tests, the build and the browser tests.
The browser tests need Playwright's Chromium (`npx playwright install
chromium`); `tools/gates.sh --no-e2e` runs everything else.

## License

Copyright (c) 2026 Sricharan Suresh. kernsite is licensed under the GNU
Affero General Public License, version 3 or later (see [LICENSE](LICENSE)).
You may use, study, change and share it. If you run a changed version where
others use it over a network, you must offer them its source under the same
licence.
