// Admin tests need a local Supabase. Run them with: npm run test:database
const base = require('./playwright.config');

module.exports = {
  ...base,
  testDir: './supabase/tests',
  testMatch: '*.spec.js',
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'admin', use: { ...base.projects[0].use } }],
};
