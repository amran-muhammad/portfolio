'use strict';

(function() {
    var h = Site.h;
    var t = Site.t;
    var pick = Site.pick;
    var slug = new URLSearchParams(location.search).get('slug') || '';

    Site.loadPage(document.getElementById('page'), function() {
        return Site.getJson('blog_posts?select=*&slug=eq.' + encodeURIComponent(slug));
    }, function(rows) {
        var post = rows[0];
        if (!post) {
            document.title = t('Post not found', 'পোস্ট পাওয়া যায়নি');
            return [h('h1', { class: 'lab__title' }, document.title), h('p', { class: 'lab__intro' }, t('It may have been moved or removed.', 'এটি সরানো বা মুছে ফেলা হয়ে থাকতে পারে।')),
                h('a', { href: 'blog.html', class: 'btn btn-secondary' }, t('All posts', 'সব পোস্ট'))];
        }
        Site.setMeta(pick(post, 'title') + ' | Amran Muhammad', pick(post, 'summary'), Site.fileUrl('images', post.cover_path));
        return h('article', {},
            h('h1', { class: 'lab__title' }, pick(post, 'title')),
            h('p', { class: 'card-date' }, h('time', { datetime: post.published_at }, Site.day(post.published_at))),
            post.cover_path ? h('img', { class: 'page-image', src: Site.fileUrl('images', post.cover_path), alt: post.cover_alt || '' }) : null,
            h('div', { class: 'prose' }, Site.markdown(pick(post, 'body'))),
            post.tags.length ? h('ul', { class: 'tags page-tags' }, post.tags.map(function(tag) { return h('li', {}, tag); })) : null);
    });
})();
