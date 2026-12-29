// Resets the local Supabase database, then runs the database, public site and admin tests against it.
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..');
const cli = (...args) => execFileSync(process.execPath, [path.join(root, 'node_modules/supabase/dist/supabase.js'), ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

cli('db', 'reset', '--yes');
const env = Object.fromEntries(cli('status', '-o', 'env').split(/\r?\n/)
  .map((line) => line.match(/^([A-Z_0-9]+)="?(.*?)"?$/)).filter(Boolean).map(([, key, value]) => [key, value]));
const node = (...args) => spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } }).status;

// The other tests add and change content, so the starting content is checked first.
const database = node('--test', '--test-reporter=spec', 'supabase/tests/database.test.js');
const pages = node('node_modules/@playwright/test/cli.js', 'test', '--config=playwright.admin.config.js');
process.exit(database || pages);
