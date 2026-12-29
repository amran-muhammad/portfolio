// Resets the local Supabase database, then runs supabase/tests against it.
const { execFileSync, spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..');
const cli = (...args) => execFileSync(process.execPath, [path.join(root, 'node_modules/supabase/dist/supabase.js'), ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

cli('db', 'reset', '--yes');
const env = Object.fromEntries(cli('status', '-o', 'env').split(/\r?\n/)
  .map((line) => line.match(/^([A-Z_0-9]+)="?(.*?)"?$/)).filter(Boolean).map(([, key, value]) => [key, value]));
const { status } = spawnSync(process.execPath, ['--test', '--test-reporter=spec', 'supabase/tests/database.test.js'], { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });
process.exit(status);
