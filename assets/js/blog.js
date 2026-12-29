'use strict';

(function() {
    var h = Site.h;
    var t = Site.t;
    var pick = Site.pick;
    var PAGE_SIZE = 9;
    var page = Math.max(1, parseInt(new URLSearchParams(location.search).get('page'), 10) || 1);

    Site.loadPage(document.getElementById('page'), function() {
        // One extra row shows whether there is a next page.
        return Site.getJson('blog_posts?select=slug,title,title_bn,summary,summary_bn,cover_path,cover_alt,published_at&order=published_at.desc,slug&limit=' + (PAGE_SIZE + 1) + '&offset=' + (page - 1) * PAGE_SIZE);
    }, function(rows) {
        var turn = function(target, text) { return h('a', { href: 'blog.html?page=' + target, class: 'btn btn-secondary' }, text); };
        document.title = t('Blog', 'ব্লগ') + ' | Amran Muhammad';
        return [
            h('h1', { class: 'lab__title' }, t('Blog', 'ব্লগ')),
            rows.length ? h('div', { class: 'highlights-grid highlights-grid--three' }, rows.slice(0, PAGE_SIZE).map(function(post) {
                return h('article', { class: 'highlight-card' }, post.cover_path ? h('img', { class: 'card-image', src: Site.fileUrl('images', post.cover_path), alt: post.cover_alt || '', loading: 'lazy' }) : null,
                    h('p', { class: 'card-date' }, Site.day(post.published_at)), h('h2', {}, h('a', { href: 'post.html?slug=' + post.slug }, pick(post, 'title'))), h('p', {}, pick(post, 'summary')));
            })) : h('p', { class: 'lab__intro' }, page > 1 ? t('There are no more posts.', 'আর কোনো পোস্ট নেই।') : t('No posts yet. Please come back soon.', 'এখনো কোনো পোস্ট নেই। শিগগিরই আবার আসুন।')),
            h('div', { class: 'qa-actions' }, page > 1 ? turn(page - 1, t('Newer posts', 'নতুন পোস্ট')) : null, rows.length > PAGE_SIZE ? turn(page + 1, t('Older posts', 'পুরোনো পোস্ট')) : null)
        ];
    });
})();
