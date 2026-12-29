// Turns Playwright and Lighthouse JSON into the file the quality dashboard reads.
// Usage: node scripts/quality-report.js <results folder> <output file> [previous quality.json]
const fs = require('fs');
const path = require('path');

const [folder, output, previousFile] = process.argv.slice(2);
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const STATUS = { expected: 'passed', unexpected: 'failed', flaky: 'flaky', skipped: 'skipped' };

const reports = fs.readdirSync(folder).filter((name) => /^playwright.*\.json$/.test(name)).map((name) => read(path.join(folder, name)));
if (!reports.length) throw new Error(`No playwright*.json files in ${folder}`);

const list = [];
function collect(suite) {
  for (const spec of suite.specs || []) {
    for (const test of spec.tests) {
      const last = test.results[test.results.length - 1];
      list.push({ title: spec.title, project: test.projectName, status: STATUS[test.status], ms: last ? last.duration : 0 });
    }
  }
  (suite.suites || []).forEach(collect);
}
reports.forEach((report) => report.suites.forEach(collect));
const order = ['failed', 'flaky', 'passed', 'skipped'];
list.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));

const count = (status) => list.filter((test) => test.status === status).length;
const tests = {
  passed: count('passed'),
  failed: count('failed'),
  flaky: count('flaky'),
  skipped: count('skipped'),
  // Report files from the same run execute side by side, so the longest one is the run time.
  durationMs: Math.round(Math.max(...reports.map((report) => report.stats.duration))),
  list,
};

let lighthouse = null;
const lighthouseFile = path.join(folder, 'lighthouse.json');
if (fs.existsSync(lighthouseFile)) {
  const { categories } = read(lighthouseFile);
  const score = (name) => Math.round(categories[name].score * 100);
  lighthouse = { performance: score('performance'), accessibility: score('accessibility'), bestPractices: score('best-practices'), seo: score('seo') };
}

const { GITHUB_ACTIONS, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
const generatedAt = new Date().toISOString();
const previous = previousFile && fs.existsSync(previousFile) ? read(previousFile).history : [];
const run = {
  date: generatedAt,
  passed: tests.passed,
  failed: tests.failed,
  durationMs: tests.durationMs,
  performance: lighthouse ? lighthouse.performance : null,
};

fs.writeFileSync(output, `${JSON.stringify({
  generatedAt,
  source: GITHUB_ACTIONS ? 'ci' : 'local',
  runUrl: GITHUB_ACTIONS ? `https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : null,
  tests,
  lighthouse,
  history: [...previous, run].slice(-20),
}, null, 2)}\n`);
console.log(`${tests.passed} passed, ${tests.failed} failed, Lighthouse: ${JSON.stringify(lighthouse)}`);
