# Amran Muhammad's portfolio

The source of [my portfolio](https://amran-muhammad.github.io/portfolio/): a site in HTML, CSS and plain JavaScript with content from Supabase, available in English and Bangla.

## Run it

```
npm install
npm start
```

Then open http://127.0.0.1:4173.

## Test it

```
npx playwright install chromium
npm test
```

The [Playwright tests](tests/portfolio.spec.js) run on desktop and mobile. They cover project filters, language and theme switching, the contact form, accessibility and broken files. The contact form tests replace the email service, so they never send real email.

GitHub Actions runs the tests on every push and saves the HTML report with each run.

## Content

The content lives in Supabase and is edited at `admin/`. The home page is published with a saved copy, then loads the latest version. `project.html`, `blog.html` and `post.html` read from Supabase directly. The [setup guide](docs/supabase-setup.md) covers the database, deployment and a testing checklist.

- `supabase/`: tables, security rules, starting content and tests
- `assets/js/content.js`: reads and safely displays content on the public pages
- `scripts/save-content.js`: refreshes the saved copy, run daily by GitHub Actions

With Docker running, `npm run db:start` and `npm run test:database` test all of it on a local database.

## Quality dashboard

After a push to `master`, GitHub Actions also runs Lighthouse and publishes the results to the `quality-data` branch. `quality.html` reads them from there. If that branch can't be reached, the page shows the saved copy in `data/quality.json`.

## Break this page

`break.html` is a small shop with six bugs planted on purpose, and `break.html?fixed=1` is the correct version. The [same checks](tests/break.spec.js) must pass on the fixed shop and fail on the broken one.
