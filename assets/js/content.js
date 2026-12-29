'use strict';

// Shared by the public pages: reading published content from Supabase, and showing it safely.
window.Site = (function() {
    var config = window.SUPABASE_CONFIG || {};
    var connected = Boolean(config.url && config.publishableKey);
    var FA_ICONS = { linkedin: 'linkedin-square', facebook: 'facebook-square', youtube: 'youtube-play', website: 'globe' };

    // Text always goes in as text, never as HTML, so stored content cannot run scripts.
    function h(tag, props) {
        var element = document.createElement(tag);
        Object.keys(props || {}).forEach(function(key) {
            var value = props[key];
            if (value !== null && value !== undefined && value !== false) element.setAttribute(key, value === true ? '' : value);
        });
        [].slice.call(arguments, 2).flat(Infinity).forEach(function(child) {
            if (child !== null && child !== undefined && child !== false) element.append(child);
        });
        return element;
    }

    function isBangla() { return document.documentElement.lang === 'bn'; }
    function t(english, bangla) { return isBangla() ? bangla : english; }

    // The Bangla version of a field when there is one, otherwise the English one.
    function pick(row, name) {
        var bangla = row[name + '_bn'];
        return isBangla() && bangla && bangla.length ? bangla : row[name];
    }

    function fileUrl(bucket, path) {
        if (!path) return null;
        if (/^(https:|assets\/)/i.test(path)) return path;
        return config.url + '/storage/v1/object/public/' + bucket + '/' + path.split('/').map(encodeURIComponent).join('/');
    }

    // Only web and email addresses become links, whatever the database holds.
    function safeUrl(url) { return /^(https?:\/\/|mailto:)/i.test(url || '') ? url : null; }

    function request(path, options) {
        if (!connected) return Promise.reject(new Error('Supabase is not connected'));
        options = options || {};
        return fetch(config.url + '/rest/v1/' + path, {
            method: options.body ? 'POST' : 'GET',
            headers: Object.assign({ apikey: config.publishableKey }, options.body ? { 'Content-Type': 'application/json' } : {}, options.headers),
            body: options.body ? JSON.stringify(options.body) : undefined,
            signal: AbortSignal.timeout(10000)
        }).then(function(response) {
            if (response.ok) return response;
            return response.json().catch(function() { return {}; }).then(function(details) {
                throw Object.assign(new Error('HTTP ' + response.status), { details: details });
            });
        });
    }

    function getJson(path) {
        return request(path).then(function(response) { return response.json(); });
    }

    function month(value, style) {
        return new Date(value + 'T00:00').toLocaleDateString(isBangla() ? 'bn-BD' : 'en-US', { month: style || 'long', year: 'numeric' });
    }
    function period(row) {
        return month(row.start_date) + ' - ' + (row.end_date ? month(row.end_date) : t('Present', 'বর্তমান'));
    }
    function day(value) {
        return new Date(value).toLocaleDateString(isBangla() ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    // ------------------------------------------------------------ Markdown
    // A small, safe subset: headings, lists, quotes, code, images, links, bold and italic.

    function inline(text) {
        var pattern = /`([^`]+)`|!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/;
        var nodes = [];
        var match;
        while ((match = pattern.exec(text))) {
            if (match.index) nodes.push(text.slice(0, match.index));
            if (match[1]) nodes.push(h('code', {}, match[1]));
            else if (match[3]) nodes.push(/^(https?:\/\/|assets\/)/i.test(match[3]) ? h('img', { src: match[3], alt: match[2], loading: 'lazy' }) : match[2]);
            else if (match[5]) nodes.push(safeUrl(match[5]) ? h('a', { href: match[5], rel: 'noopener' }, inline(match[4])) : match[4]);
            else if (match[6]) nodes.push(h('strong', {}, inline(match[6])));
            else nodes.push(h('em', {}, inline(match[7])));
            text = text.slice(match.index + match[0].length);
        }
        if (text) nodes.push(text);
        return nodes;
    }

    // Keeps single line breaks, as in the card descriptions.
    function lines(text) {
        return (text || '').split('\n').flatMap(function(line, index) { return index ? [h('br')].concat(inline(line)) : inline(line); });
    }

    function markdown(text) {
        var blocks = [];
        var rows = (text || '').replace(/\r\n/g, '\n').split('\n');
        function take(pattern) {
            var taken = [];
            while (rows.length && pattern.test(rows[0])) taken.push(rows.shift().replace(pattern, ''));
            return taken;
        }
        while (rows.length) {
            var row = rows[0];
            var heading = row.match(/^(#{1,4})\s+(.*)/);
            if (!row.trim()) {
                rows.shift();
            } else if (/^```/.test(row)) {
                rows.shift();
                var code = [];
                while (rows.length && !/^```/.test(rows[0])) code.push(rows.shift());
                rows.shift();
                blocks.push(h('pre', { tabindex: 0 }, h('code', {}, code.join('\n'))));
            } else if (heading) {
                rows.shift();
                // The page title is the only h1.
                blocks.push(h('h' + Math.max(2, heading[1].length), {}, inline(heading[2])));
            } else if (/^[-*]\s+/.test(row)) {
                blocks.push(h('ul', {}, take(/^[-*]\s+/).map(function(item) { return h('li', {}, inline(item)); })));
            } else if (/^\d+\.\s+/.test(row)) {
                blocks.push(h('ol', {}, take(/^\d+\.\s+/).map(function(item) { return h('li', {}, inline(item)); })));
            } else if (/^>\s?/.test(row)) {
                blocks.push(h('blockquote', {}, h('p', {}, inline(take(/^>\s?/).join(' ')))));
            } else {
                var paragraph = [rows.shift()];
                while (rows.length && rows[0].trim() && !/^(#{1,4}\s|[-*]\s|\d+\.\s|>|```)/.test(rows[0])) paragraph.push(rows.shift());
                blocks.push(h('p', {}, inline(paragraph.join(' '))));
            }
        }
        return blocks;
    }

    function paragraphs(text, className) {
        return (text || '').split(/\n\s*\n/).filter(function(part) { return part.trim(); }).map(function(part) {
            return h('p', { class: className }, lines(part.trim()));
        });
    }

    function icon(name) { return h('i', { class: 'fa fa-' + (FA_ICONS[name] || name), 'aria-hidden': 'true' }); }

    function setMeta(title, description, image) {
        document.title = title;
        [['meta[name="description"]', description], ['meta[property="og:title"]', title], ['meta[property="og:description"]', description],
            ['meta[property="og:image"]', image && new URL(image, location.href).href]].forEach(function(item) {
            var element = document.querySelector(item[0]);
            if (element && item[1]) element.setAttribute('content', item[1]);
        });
    }

    // Loads a page that needs Supabase, with a loading, an error and a "try again" state.
    function loadPage(target, load, render) {
        var data = null;
        function show() { if (data) target.replaceChildren.apply(target, [render(data)].flat(Infinity).filter(Boolean)); }
        function start() {
            target.setAttribute('aria-busy', 'true');
            target.replaceChildren(h('p', { class: 'visually-hidden', role: 'status' }, t('Loading...', 'লোড হচ্ছে...')),
                h('div', { class: 'skeleton-line skeleton-line--title' }), h('div', { class: 'skeleton-line' }), h('div', { class: 'skeleton-line' }));
            load().then(function(result) {
                data = result;
                show();
            }).catch(function() {
                var again = h('button', { type: 'button', class: 'btn btn-secondary' }, t('Try again', 'আবার চেষ্টা করুন'));
                again.addEventListener('click', start);
                target.replaceChildren(h('h1', { class: 'lab__title' }, t('This page could not be loaded', 'পেজটি লোড করা যায়নি')),
                    h('p', { class: 'lab__intro' }, t('Please check your connection and try again.', 'সংযোগ দেখে আবার চেষ্টা করুন।')), again);
            }).then(function() { target.removeAttribute('aria-busy'); });
        }
        document.addEventListener('site:language', show);
        start();
    }

    return {
        connected: connected, h: h, t: t, pick: pick, isBangla: isBangla, fileUrl: fileUrl, safeUrl: safeUrl, request: request, getJson: getJson,
        month: month, period: period, day: day, inline: inline, lines: lines, markdown: markdown, paragraphs: paragraphs, icon: icon, setMeta: setMeta, loadPage: loadPage
    };
})();
