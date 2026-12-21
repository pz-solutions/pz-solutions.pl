# pz-solutions.pl

[Polski](https://pz-solutions.pl/) · [English](https://pz-solutions.pl/en/)

The website of PZ Solutions. One page per language presents four services as the layers of an isometric model. Scrolling lifts the layers apart; the labels around the model jump to a service.

## Build

Use Node.js 24 and npm. The site is static HTML, CSS and JavaScript with locally served fonts.

```sh
npm ci
npm run build                      # writes dist/
npx playwright install chromium    # once, for the tests
npm test
```

Serve `dist/` from the root of a static host. `npm test` rebuilds `dist/` with a test analytics key, so run `npm run build` again before publishing. Set `CHROMIUM` to an existing browser executable to skip the Playwright download.

## How it works

- `src/content/pl.mjs` and `src/content/en.mjs` hold all text. `src/company.mjs` holds the facts both languages and the structured data share, such as the email and tax ID. The address as printed on the page is written per language in the content files.
- `src/page.mjs` renders complete HTML for each language, including metadata, `hreflang` links, structured data, `sitemap.xml` and the 404 page. All content is in the HTML; the page reads and navigates without JavaScript.
- `src/model.mjs` draws the model as inline SVG. `src/main.js` moves its layers with the scroll position, marks the current step in the service links and the footer bar, and keeps the language switch on the same step. It also handles Page Down, Page Up and Space, so that a press moves by the room left for copy between the fixed header and bar in every browser. With reduced motion the layers change per step instead of following the scroll. On screens too small for both, the copy stays and the model steps aside.
- `scripts/build.mjs` bundles and fingerprints CSS, JavaScript and fonts into `dist/static/`, and writes the security and caching headers for Cloudflare Pages from `scripts/headers.txt`.
- `scripts/images.mjs` (`npm run images`) regenerates the committed social previews (one per language) and icons in `public/` from the logo in `src/brand/`. Run it after changing the logo, palette or headline.
- `public/` is copied to the site root as is. It includes two remote-support installers stored in Git LFS; their URLs are in use and must not change.

## Tests

`npm test` validates the HTML, then opens the built pages in Chromium in both languages. It opens them at a range of screen sizes, from a wide desktop to a small phone, including the desktop at 200% and 400% zoom. It checks metadata and structured data, navigation by service links and pager, layout at every step, that no focused control is covered by the fixed header, bar or model, wider text spacing, Page Down on desktop, short and portrait screens, quick presses of the pager and the paging keys, automated WCAG 2.2 AA rules (axe), the page without JavaScript, reduced motion and analytics. It also checks the privacy policy in both languages, including its switch that turns analytics off.

## Analytics

Analytics are optional. With `POSTHOG_KEY` set to the project's public client token at build time (in an ignored `.env.local` or the CI environment), the production domain (with or without `www`) reports page views and clicks on the email, CV and language links to PostHog. `POSTHOG_HOST` overrides the default EU ingestion host. A random identifier lasts for one page load. The site uses no cookies, persistent identifiers or session recordings, and respects Do Not Track and Global Privacy Control. Visitors can also turn analytics off on the privacy policy page (`/prywatnosc/`, `/en/privacy/`), which keeps that choice in `localStorage` and sends no events itself. The policy's text is in `src/content/privacy.mjs`: update it, and its date, whenever the data the site sends or its providers change.

## Deployment

Pushes to `main` are tested and published to Cloudflare Pages by [GitHub Actions](.github/workflows/deploy-pages.yml). See [DEPLOYMENT.md](DEPLOYMENT.md) for credentials and manual publishing.
