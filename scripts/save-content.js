// Saves the published content from Supabase into the site, for search engines, for a fast
// first view, and as a backup if Supabase cannot be reached. It updates index.html,
// data/content.json and sitemap.xml. Run it with: npm run save-content
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const httpServer = require('http-server');
const { chromium } = require('@playwright/test');

const root = path.join(__dirname, '..');
const file = (name) => path.join(root, name);
const SITE = 'https://amran-muhammad.github.io/portfolio/';

function settings() {
  // The two variables let the tests use a local Supabase.
  if (process.env.SUPABASE_URL) return { url: process.env.SUPABASE_URL, publishableKey: process.env.SUPABASE_KEY };
  const context = { window: {} };
  vm.runInNewContext(fs.readFileSync(file('assets/js/supabase-config.js'), 'utf8'), context);
  return context.window.SUPABASE_CONFIG;
}

const escape = (text) => String(text ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function headFor({ profile, settings: site, social_links: links }, imageUrl) {
  const person = {
    '@context': 'https://schema.org', '@type': 'Person', name: profile.name, jobTitle: profile.title, url: SITE, sameAs: links.map((link) => link.url),
  };
  return `
  <title>${escape(site.site_title)}</title>
  <meta name="description" content="${escape(site.meta_description)}">
  <meta name="author" content="${escape(profile.name)}">
  <link rel="canonical" href="${SITE}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${SITE}">
  <meta property="og:title" content="${escape(site.site_title)}">
  <meta property="og:description" content="${escape(site.meta_description)}">
  <meta property="og:image" content="${escape(imageUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>
  `;
}

async function main() {
  const { url, publishableKey } = settings();
  if (!url || !publishableKey) {
    console.log('Supabase is not connected yet, so there is nothing to save.');
    return;
  }
  const get = async (query) => {
    const response = await fetch(`${url}/rest/v1/${query}`, { headers: { apikey: publishableKey } });
    if (!response.ok) throw new Error(`Supabase answered ${response.status}: ${await response.text()}`);
    return response.json();
  };
  const [content, posts] = await Promise.all([get('rpc/get_site_content'), get('blog_posts?select=slug&order=published_at.desc&limit=1000')]);
  // An empty answer means something is wrong. Keep the last good copy.
  if (!content.profile || !content.settings || !content.projects.length) throw new Error('The content is incomplete, so the saved copy was not changed.');
  fs.writeFileSync(file('data/content.json'), `${JSON.stringify(content, null, 1)}\n`);

  // The page fills itself from data/content.json, and the result is copied into its HTML.
  const server = httpServer.createServer({ root, cache: -1 });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.server.address().port}`;
  const browser = await chromium.launch();
  let slots;
  try {
    const page = await browser.newPage();
    await page.route((address) => address.origin !== origin, (route) => route.abort());
    await page.route('**/supabase-config.js', (route) => route.fulfill({ contentType: 'text/javascript', body: `window.SUPABASE_CONFIG = ${JSON.stringify({ url })};` }));
    await page.route('**/section.js', (route) => route.abort()); // Leaves out the typing effect.
    await page.goto(`${origin}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('html[data-content="saved"]');
    slots = await page.locator('[data-slot]').evaluateAll((all) => all.map((slot) => [slot.dataset.slot, slot.innerHTML.replace(/<!--.*?-->/g, '').trim()]));
  } finally {
    await browser.close();
    server.close();
  }

  const share = content.settings.share_image_path || 'assets/img/social-preview.jpg';
  const imageUrl = /^https:/.test(share) ? share : share.startsWith('assets/') ? SITE + share : `${url}/storage/v1/object/public/images/${share}`;
  let html = fs.readFileSync(file('index.html'), 'utf8');
  for (const [name, value] of [['head', headFor(content, imageUrl)], ...slots]) {
    const pattern = new RegExp(`(<!--content:${name}-->)[\\s\\S]*?(<!--/content:${name}-->)`);
    if (!pattern.test(html)) throw new Error(`index.html has no place for "${name}".`);
    html = html.replace(pattern, (match, start, end) => start + value + end);
  }
  fs.writeFileSync(file('index.html'), html);

  const pages = ['', 'quality.html', 'break.html', ...(posts.length ? ['blog.html'] : []),
    ...content.projects.filter((project) => project.has_details).map((project) => `project.html?slug=${project.slug}`), ...posts.map((post) => `post.html?slug=${post.slug}`)];
  fs.writeFileSync(file('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((page) => `  <url><loc>${escape(SITE + page)}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log(`Saved ${content.projects.length} projects, ${content.experiences.length} jobs and ${posts.length} blog posts.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
