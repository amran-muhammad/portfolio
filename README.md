# Amran Muhammad's portfolio

The source of [my portfolio](https://amran-muhammad.github.io/portfolio/): a static site in HTML, CSS and JavaScript, available in English and Bangla.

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

## Quality dashboard

After a push to `master`, GitHub Actions also runs Lighthouse and publishes the results to the `quality-data` branch. `quality.html` reads them from there. If that branch can't be reached, the page shows the saved copy in `data/quality.json`.

## Break this page

`break.html` is a small shop with six bugs planted on purpose, and `break.html?fixed=1` is the correct version. The [same checks](tests/break.spec.js) must pass on the fixed shop and fail on the broken one.
