'use strict';

(function() {
    var h = Site.h;
    var t = Site.t;
    var pick = Site.pick;
    var slug = new URLSearchParams(location.search).get('slug') || '';

    Site.loadPage(document.getElementById('page'), function() {
        return Site.getJson('projects?select=*,project_images(*)&slug=eq.' + encodeURIComponent(slug));
    }, function(rows) {
        var project = rows[0];
        if (!project) {
            document.title = t('Project not found', 'প্রজেক্ট পাওয়া যায়নি');
            return [h('h1', { class: 'lab__title' }, document.title), h('p', { class: 'lab__intro' }, t('It may have been moved or removed.', 'এটি সরানো বা মুছে ফেলা হয়ে থাকতে পারে।')),
                h('a', { href: 'index.html#portfolio', class: 'btn btn-secondary' }, t('All projects', 'সব প্রজেক্ট'))];
        }
        var title = pick(project, 'title');
        var images = project.project_images.sort(function(a, b) { return a.sort_order - b.sort_order; });
        Site.setMeta(title + ' | Amran Muhammad', project.summary.replace(/\*\*/g, '').replace(/\n/g, ' ').slice(0, 300), Site.fileUrl('images', project.thumbnail_path));
        return [
            h('h1', { class: 'lab__title' }, title),
            h('p', { class: 'lab__intro' }, Site.lines(pick(project, 'summary'))),
            h('div', { class: 'qa-actions' },
                project.live_url ? h('a', { href: Site.safeUrl(project.live_url), class: 'btn btn-primary', target: '_blank', rel: 'noopener' }, t('Open the project', 'প্রজেক্ট খুলুন')) : null,
                project.repo_url ? h('a', { href: Site.safeUrl(project.repo_url), class: 'btn btn-secondary', target: '_blank', rel: 'noopener' }, t('Source code', 'সোর্স কোড')) : null),
            project.technologies.length ? h('ul', { class: 'tags page-tags' }, pick(project, 'technologies').map(function(name) { return h('li', {}, name); })) : null,
            project.thumbnail_path ? h('img', { class: 'page-image', src: Site.fileUrl('images', project.thumbnail_path), alt: pick(project, 'thumbnail_alt') || title }) : null,
            h('div', { class: 'prose' }, Site.markdown(pick(project, 'body'))),
            images.length ? [h('h2', {}, t('Gallery', 'গ্যালারি')), h('div', { class: 'page-gallery' }, images.map(function(image) {
                var url = Site.fileUrl('images', image.image_path);
                return h('a', { href: url, target: '_blank', rel: 'noopener' }, h('img', { src: url, alt: pick(image, 'alt'), loading: 'lazy' }));
            }))] : null
        ];
    });
})();
