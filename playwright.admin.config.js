// These tests need a local Supabase. Run them with: npm run test:database
const base = require('./playwright.config');

module.exports = {
  ...base,
  testDir: './supabase/tests',
  retries: 0,
  reporter: 'list',
  // One after the other, because the admin tests change content that the site tests look at.
  projects: ['site', 'admin'].map((name, index, all) => ({
    name, testMatch: `${name}.spec.js`, dependencies: all.slice(0, index), use: { ...base.projects[0].use },
  })),
};
