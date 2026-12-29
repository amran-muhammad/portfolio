'use strict';

(function() {
    // GitHub Actions publishes each run here. The copy in data/ is the fallback.
    var LIVE = 'https://raw.githubusercontent.com/amran-muhammad/portfolio/quality-data/quality.json';
    var SNAPSHOT = 'data/quality.json';
    var STATUS = { passed: '✓ Passed', failed: '✕ Failed', flaky: '! Flaky', skipped: '– Skipped' };
    var SCORES = [['performance', 'Performance'], ['accessibility', 'Accessibility'], ['bestPractices', 'Best practices'], ['seo', 'SEO']];

    function byId(id) { return document.getElementById(id); }

    function add(parent, tag, text, className) {
        var element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        if (className) element.className = className;
        parent.appendChild(element);
        return element;
    }

    function seconds(ms) { return (ms / 1000).toFixed(1) + ' s'; }

    function date(value) {
        return new Date(value).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
    }

    function load(url) {
        return fetch(url, { cache: 'no-cache' }).then(function(response) {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
        });
    }

    function status(parent, name) {
        add(parent, 'span', STATUS[name], 'status status--' + name);
    }

    function render(data) {
        var tests = data.tests;
        var source = byId('source');
        var ran = tests.passed + tests.failed + tests.flaky;

        source.textContent = 'Last run: ' + date(data.generatedAt) + (data.source === 'ci' ? ', on GitHub Actions. ' : ', on my own computer. ');
        if (/^https:\/\/github\.com\//.test(data.runUrl || '')) {
            add(source, 'a', 'View this run', 'lab__link').href = data.runUrl;
        }

        [
            ['Result', null],
            ['Pass rate', ran ? Math.floor(tests.passed / ran * 100) + '%' : 'No tests ran'],
            ['Passed', tests.passed],
            ['Failed', tests.failed],
            ['Flaky', tests.flaky],
            ['Skipped', tests.skipped],
            ['Run time', seconds(tests.durationMs)]
        ].forEach(function(item) {
            var tile = add(byId('tiles'), 'div', undefined, 'tile');
            add(tile, 'dt', item[0]);
            var value = add(tile, 'dd', item[1] === null ? undefined : item[1]);
            if (item[1] === null) status(value, tests.failed || !ran ? 'failed' : 'passed');
        });

        if (!data.lighthouse) add(byId('scores'), 'p', 'Lighthouse did not finish in this run.');
        SCORES.forEach(function(item) {
            if (!data.lighthouse) return;
            var score = data.lighthouse[item[0]];
            var row = add(byId('scores'), 'div', undefined, 'score');
            add(row, 'span', item[1], 'score__name');
            add(row, 'span', score, 'score__value');
            add(add(row, 'span', undefined, 'score__track'), 'span', undefined, 'score__fill').style.width = score + '%';
        });

        data.history.slice().reverse().forEach(function(run) {
            var row = add(byId('history'), 'tr');
            add(row, 'td', date(run.date));
            status(add(row, 'td'), run.failed || !run.passed ? 'failed' : 'passed');
            [run.passed, run.failed, seconds(run.durationMs), run.performance === null ? 'Not measured' : run.performance].forEach(function(value) {
                add(row, 'td', value);
            });
        });

        tests.list.forEach(function(item) {
            var row = add(byId('tests'), 'tr');
            status(add(row, 'td'), item.status);
            add(row, 'td', item.title);
            add(row, 'td', item.project);
            add(row, 'td', item.status === 'skipped' ? '–' : seconds(item.ms));
        });
        byId('report').hidden = false;
    }

    load(LIVE).catch(function() {
        return load(SNAPSHOT);
    }).then(render).catch(function() {
        byId('report').hidden = true;
        byId('source').textContent = 'The results could not be loaded. Please try again later.';
    });
})();
