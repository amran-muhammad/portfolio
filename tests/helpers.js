// Keeps the tests independent of other sites, such as font and script CDNs.
exports.blockOtherSites = (page, baseURL) =>
  page.route((url) => url.origin !== baseURL, (route) => route.abort());

// Mobile browsers zoom out to fit wide pages, which also raises innerWidth, so compare with the real viewport.
exports.sidewaysOverflow = async (page) =>
  (await page.evaluate(() => document.documentElement.scrollWidth)) - page.viewportSize().width;
