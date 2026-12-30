'use strict';

// Fills the [data-slot] parts of the home page. The page already holds a saved copy of the
// content, data/content.json has the same copy with the Bangla text, and Supabase has the latest.
(function() {
    var h = Site.h;
    var t = Site.t;
    var pick = Site.pick;
    var LEVELS = { basic: ['Basic', 'প্রাথমিক'], working: ['Working', 'কার্যকর'], advanced: ['Advanced', 'উন্নত'], expert: ['Expert', 'বিশেষজ্ঞ'] };
    var NAMES = { github: 'GitHub', linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', twitter: 'X', youtube: 'YouTube', medium: 'Medium', 'stack-overflow': 'Stack Overflow', website: 'Website' };
    var content = null;

    function image(bucketPath, alt, props) {
        return h('img', Object.assign({ src: Site.fileUrl('images', bucketPath), alt: alt || '', loading: 'lazy' }, props));
    }
    function external(url, className, text) {
        return Site.safeUrl(url) ? h('a', { href: url, class: className, target: '_blank', rel: 'noopener' }, text) : null;
    }
    // Headings end in a full stop, unless they already end in something else.
    function heading(text) { return text.replace(/_$/, '').replace(/([^.?!।])$/, '$1' + t('.', '')); }
    function section(id, title, children, className) {
        return h('section', { id: id, class: 'block ' + (className || '') }, h('div', { class: 'container' }, h('h2', { class: 'section__title' }, heading(title)), children));
    }
    function phoneHref(phone) { return 'tel:' + phone.replace(/[^+\d]/g, ''); }

    function timeline(rows, title, body) {
        return h('div', {}, rows.map(function(row) {
            return h('div', { class: 'timeline__item' }, h('h4', { class: 'timeline__title' }, pick(row, title)), h('p', { class: 'timeline__date' }, Site.period(row)), body(row));
        }));
    }

    function projectCard(project, index) {
        var title = pick(project, 'title');
        return h('div', {
            class: 'project-card' + (project.is_featured ? ' project-card--featured' : ''), 'data-portfolio-tag': project.category,
            'data-position': index, 'data-featured': project.is_featured ? 1 : 0, 'data-created': project.created_on, 'data-title': title
        },
        h('div', { class: 'project-card__img' }, project.thumbnail_path ? image(project.thumbnail_path, pick(project, 'thumbnail_alt') || title) : null),
        h('div', { class: 'project-card__info' },
            project.label ? h('span', { class: 'project-card__meta' }, pick(project, 'label')) : null,
            h('h3', { class: 'project-card__title' }, title),
            h('p', { class: 'project-card__description' }, Site.lines(pick(project, 'summary'))),
            project.technologies.length ? h('ul', { class: 'tags', 'aria-label': t('Technologies', 'ব্যবহৃত প্রযুক্তি') }, pick(project, 'technologies').map(function(name) { return h('li', {}, name); })) : null,
            h('p', { class: 'project-card__links' },
                project.live_url ? external(project.live_url, 'project-card__link', [t('Live demo', 'লাইভ ডেমো') + ' ↗', h('span', { class: 'visually-hidden' }, ' ' + title)]) : null,
                project.has_details ? h('a', { href: 'project.html?slug=' + project.slug, 'aria-label': t('Details: ', 'বিস্তারিত: ') + title }, t('Details', 'বিস্তারিত')) : null,
                project.repo_url ? external(project.repo_url, null, t('Source code', 'সোর্স কোড')) : null)));
    }

    function firstJob(c) {
        return c.experiences.map(function(row) { return row.start_date; }).sort()[0];
    }
    function number(value) { return value.toLocaleString(Site.isBangla() ? 'bn-BD' : 'en-US', { useGrouping: false }); }

    // Each function returns what goes inside the slot of the same name.
    var slots = {
        photo: function(c) {
            return [c.profile.avatar_path ? h('div', { class: 'portrait__frame' }, image(c.profile.avatar_path, t('Portrait of ', 'ছবি: ') + pick(c.profile, 'name'), { width: 720, height: 1082, loading: null, fetchpriority: 'high' })) : null,
                c.profile.availability ? h('p', { class: 'portrait__tag' }, pick(c.profile, 'availability')) : null];
        },
        name: function(c) { return heading(pick(c.profile, 'name')); },
        title: function(c) { return pick(c.profile, 'title'); },
        sticker: function(c) {
            var start = firstJob(c);
            return [pick(c.profile, 'location'), start ? t('In tech since ' + start.slice(0, 4), number(Number(start.slice(0, 4))) + ' থেকে প্রযুক্তিতে') : null].filter(Boolean).join(' // ');
        },
        intro: function(c) { return Site.paragraphs(pick(c.profile, 'intro'), 'hero__intro'); },
        marquee: function(c) {
            var names = pick(c.profile, 'badges').concat(c.skill_categories.flatMap(function(group) { return group.skills.map(function(skill) { return pick(skill, 'name'); }); }));
            var text = names.filter(function(name, index) { return names.indexOf(name) === index; }).map(function(name) { return name + '  //  '; }).join('');
            // The second copy makes the loop seamless.
            return [h('p', {}, text), h('p', { 'aria-hidden': 'true' }, text)];
        },
        stats: function(c) {
            var start = firstJob(c);
            var companies = new Set(c.experiences.map(function(row) { return row.company; })).size;
            return [
                start ? [Math.floor((Date.now() - new Date(start)) / 31557600000), t('years in software', 'বছর সফটওয়্যারে')] : null,
                [c.projects.length, t('projects to explore', 'টি প্রজেক্ট')],
                companies ? [companies, t('companies', 'টি প্রতিষ্ঠান')] : null
            ].filter(Boolean).map(function(item) { return h('div', {}, h('dt', {}, item[1]), h('dd', {}, number(item[0]))); });
        },
        details: function(c) {
            var profile = c.profile;
            return [
                profile.phone ? h('div', {}, h('dt', {}, t('Phone:', 'ফোন:')), h('dd', {}, h('a', { href: phoneHref(profile.phone) }, profile.phone))) : null,
                profile.email ? h('div', {}, h('dt', {}, t('Email:', 'ইমেইল:')), h('dd', {}, h('a', { href: 'mailto:' + profile.email }, profile.email))) : null,
                profile.location ? h('div', {}, h('dt', {}, t('Location:', 'অবস্থান:')), h('dd', {}, pick(profile, 'location'))) : null
            ];
        },
        social: function(c) {
            return c.social_links.map(function(item) {
                return h('a', { href: Site.safeUrl(item.url), target: '_blank', rel: 'noopener', 'aria-label': NAMES[item.platform] }, Site.icon(item.platform));
            });
        },
        cv: function(c) {
            return c.profile.resume_path ? h('a', { href: Site.fileUrl('documents', c.profile.resume_path), class: 'btn btn-secondary', download: true, target: '_blank' }, t('Download CV', 'সিভি ডাউনলোড')) : null;
        },
        'projects-eyebrow': function(c) { return pick(c.settings, 'projects_eyebrow'); },
        'projects-heading': function(c) { return heading(pick(c.settings, 'projects_heading')); },
        'projects-intro': function(c) { return pick(c.settings, 'projects_intro'); },
        'project-categories': function(c) {
            var known = c.project_categories.some(function(item) { return item.slug === window.activeProjectCategory; });
            if (!known) window.activeProjectCategory = 'all';
            return [{ slug: 'all', name: 'All', name_bn: 'সব' }].concat(c.project_categories).map(function(item) {
                return h('button', { class: 'portfolio-menu__link' + (item.slug === window.activeProjectCategory ? ' portfolio-menu__link--active' : ''), type: 'button', 'data-portfolio-target-tag': item.slug }, pick(item, 'name'));
            });
        },
        projects: function(c) {
            return [c.projects.map(projectCard), h('a', { href: '#contact', class: 'project-cta' },
                h('span', {}, t('Have a project in mind?', 'নতুন প্রকল্পের পরিকল্পনা আছে?')), h('strong', {}, t('Let’s build it', 'চলুন তৈরি করি') + ' →'))];
        },
        about: function(c) {
            return [Site.paragraphs(pick(c.profile, 'about'), 'section__description'),
                c.profile.objectives ? [h('h3', {}, t('Career objectives', 'পেশাগত লক্ষ্য')), Site.paragraphs(pick(c.profile, 'objectives'), 'section__description')] : null];
        },
        strengths: function(c) {
            if (!c.settings.show_strengths || !c.strengths.length) return null;
            return section('strengths', t('What I do', 'আমি যা করি'), h('div', { class: 'services' }, c.strengths.map(function(item) {
                return h('div', { class: 'service' }, h('h3', {}, pick(item, 'title')), h('p', {}, pick(item, 'description')));
            })), 'block--main');
        },
        background: function(c) { return Site.paragraphs(pick(c.profile, 'background'), 'section__description'); },
        education: function(c) {
            return c.education.length ? [h('h3', { class: 'subtitle' }, t('Education', 'শিক্ষা')), timeline(c.education, 'institution', function(row) {
                return [h('p', {}, pick(row, 'degree')), Site.paragraphs(pick(row, 'description'))];
            })] : null;
        },
        experience: function(c) {
            return c.experiences.length ? [h('h3', { class: 'subtitle' }, t('Experience', 'কর্মজীবন')), timeline(c.experiences, 'company', function(row) {
                return [h('p', {}, h('strong', {}, pick(row, 'job_title'))), Site.paragraphs(pick(row, 'description')),
                    row.responsibilities.length ? h('ul', {}, pick(row, 'responsibilities').map(function(item) { return h('li', {}, item); })) : null];
            })] : null;
        },
        skills: function(c) {
            return c.skill_categories.length ? section('skills', t('Skills', 'দক্ষতা'), h('div', { class: 'skills-grid' }, c.skill_categories.map(function(group) {
                return h('div', { class: 'skill-group' }, h('h3', {}, pick(group, 'name')), h('ul', {}, group.skills.map(function(skill) {
                    return h('li', {}, pick(skill, 'name'), skill.level ? h('span', { class: 'skill-level' }, t.apply(null, LEVELS[skill.level]),
                        h('i', { 'aria-hidden': 'true', style: '--level: ' + (Object.keys(LEVELS).indexOf(skill.level) + 1) * 25 + '%' })) : null);
                })));
            })), 'block--side') : null;
        },
        certifications: function(c) {
            if (!c.settings.show_certifications || !c.certifications.length) return null;
            return section('certifications', t('Certifications', 'সার্টিফিকেট'), h('div', { class: 'cards' }, c.certifications.map(function(item) {
                var title = pick(item, 'title');
                return h('div', { class: 'card' }, item.image_path ? image(item.image_path, title, { class: 'card-image' }) : null, h('h3', {}, title), h('p', {}, item.issuer + ', ' + Site.month(item.issue_date)),
                    h('p', { class: 'card-links' }, item.document_path ? external(new URL(Site.fileUrl('documents', item.document_path), location.href).href, null, t('View certificate', 'সার্টিফিকেট দেখুন')) : null,
                        item.credential_url ? external(item.credential_url, null, t('Verify', 'যাচাই করুন')) : null));
            })));
        },
        testimonials: function(c) {
            if (!c.settings.show_testimonials || !c.testimonials.length) return null;
            return section('testimonials', t('Testimonials', 'মতামত'), h('div', { class: 'cards' }, c.testimonials.map(function(item) {
                return h('figure', { class: 'card' },
                    h('p', { class: 'rating', role: 'img', 'aria-label': t('Rated ' + item.rating + ' out of 5', '৫-এ ' + item.rating) }, '★'.repeat(item.rating) + '☆'.repeat(5 - item.rating)),
                    h('blockquote', {}, Site.paragraphs(pick(item, 'quote'))),
                    h('figcaption', {}, item.avatar_path ? image(item.avatar_path, '') : null, h('span', {}, h('strong', {}, item.client_name), item.client_role ? h('span', {}, pick(item, 'client_role')) : null)));
            })));
        },
        blog: function(c) {
            if (!c.settings.show_blog || !c.blog_posts.length) return null;
            return section('blog', t('From the blog', 'ব্লগ থেকে'), [h('div', { class: 'cards' }, c.blog_posts.map(function(post) {
                return h('article', { class: 'card' }, post.cover_path ? image(post.cover_path, post.cover_alt, { class: 'card-image' }) : null,
                    h('p', { class: 'card-date' }, Site.day(post.published_at)), h('h3', {}, h('a', { href: 'post.html?slug=' + post.slug }, pick(post, 'title'))), h('p', {}, pick(post, 'summary')));
            })), h('div', { class: 'qa-actions' }, h('a', { href: 'blog.html', class: 'btn btn-secondary' }, t('All posts', 'সব পোস্ট')))]);
        },
        'contact-eyebrow': function(c) { return pick(c.settings, 'contact_eyebrow'); },
        'contact-heading': function(c) { return heading(pick(c.settings, 'contact_heading')); },
        'contact-intro': function(c) { return pick(c.settings, 'contact_intro'); },
        'footer-name': function(c) { return pick(c.profile, 'name'); }
    };

    function render() {
        if (!content) return;
        document.querySelectorAll('[data-slot]').forEach(function(slot) {
            var fresh = h('div', {}, slots[slot.getAttribute('data-slot')](content));
            // Leave unchanged parts alone, so nothing flickers when the saved copy is up to date.
            if (fresh.innerHTML !== slot.innerHTML.replace(/<!--.*?-->/g, '').trim()) slot.replaceChildren.apply(slot, [].slice.call(fresh.childNodes));
        });
        document.querySelectorAll('[data-section="blog-link"]').forEach(function(item) { item.hidden = !content.settings.show_blog || !content.blog_posts.length; });
        document.querySelectorAll('[data-section="qa"]').forEach(function(item) { item.hidden = !content.settings.show_qa_lab; });
        Site.setMeta(pick(content.settings, 'site_title'), pick(content.settings, 'meta_description'));
        window.updateProjects();
    }

    function use(result, source) {
        // The saved copy never replaces newer content.
        if (!result.profile || document.documentElement.getAttribute('data-content') === 'live') return;
        content = result;
        document.documentElement.setAttribute('data-content', source);
        render();
    }

    document.addEventListener('site:language', render);
    fetch('data/content.json').then(function(response) { return response.json(); })
        .then(function(result) { use(result, 'saved'); }).catch(function() { /* The page still holds the saved English copy. */ });
    if (Site.connected) {
        Site.getJson('rpc/get_site_content').then(function(result) { use(result, 'live'); }).catch(function() { /* The saved copy stays. */ });
    }
})();
