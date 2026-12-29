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
    function section(id, title, children) {
        return h('section', { id: id, class: 'container section section--compact' }, h('h2', { class: 'section__title' }, title + '_'), children);
    }
    function phoneHref(phone) { return 'tel:' + phone.replace(/[^+\d]/g, ''); }

    function resume(rows, title, body) {
        return rows.map(function(row) {
            return h('div', { class: 'resume-list__block' }, h('p', { class: 'resume-list__block-title' }, pick(row, title)),
                h('p', { class: 'resume-list__block-date' }, Site.period(row)), body(row));
        });
    }

    function projectCard(project, index) {
        var title = pick(project, 'title');
        var details = 'project.html?slug=' + project.slug;
        return h('div', {
            class: 'row project-card' + (project.live_url ? '' : ' project-card--no-demo'), 'data-portfolio-tag': project.category,
            'data-position': index, 'data-featured': project.is_featured ? 1 : 0, 'data-created': project.created_on, 'data-title': title
        },
        h('div', { class: 'col-md-6 col-lg-5 project-card__img' }, project.thumbnail_path
            ? image(project.thumbnail_path, pick(project, 'thumbnail_alt') || title) : null),
        h('div', { class: 'col-md-6 col-lg-7 project-card__info' },
            project.label ? h('span', { class: 'project-card__meta' }, pick(project, 'label')) : null,
            h('h3', { class: 'project-card__title' }, title),
            h('p', { class: 'project-card__description' }, Site.lines(pick(project, 'summary'))),
            project.technologies.length ? [h('p', { class: 'project-card__stack' }, t('Used stack:', 'ব্যবহৃত প্রযুক্তি:')),
                h('ul', { class: 'tags' }, pick(project, 'technologies').map(function(name) { return h('li', {}, name); }))] : null,
            project.has_details || project.repo_url ? h('p', { class: 'project-card__more' },
                project.has_details ? h('a', { href: details, 'aria-label': t('Details: ', 'বিস্তারিত: ') + title }, t('Details', 'বিস্তারিত')) : null,
                project.repo_url ? external(project.repo_url, null, t('Source code', 'সোর্স কোড')) : null) : null,
            project.live_url ? external(project.live_url, 'project-card__link', title) : null));
    }

    // Each function returns what goes inside the slot of the same name.
    var slots = {
        photo: function(c) {
            return c.profile.avatar_path ? image(c.profile.avatar_path, t('Portrait of ', 'ছবি: ') + pick(c.profile, 'name'), { width: 720, height: 1082, loading: null, fetchpriority: 'high' }) : null;
        },
        name: function(c) { return pick(c.profile, 'name') + '_'; },
        title: function(c) { return pick(c.profile, 'title'); },
        badges: function(c) { return pick(c.profile, 'badges').map(function(badge) { return h('span', {}, badge); }); },
        availability: function(c) {
            return [c.profile.availability ? h('div', { class: 'personal-profile__tag' }, pick(c.profile, 'availability')) : null,
                Site.paragraphs(pick(c.profile, 'intro'), 'personal-profile__intro')];
        },
        details: function(c) {
            var profile = c.profile;
            return [
                profile.phone ? [h('dt', {}, t('Phone:', 'ফোন:')), h('dd', {}, h('a', { href: phoneHref(profile.phone) }, profile.phone))] : null,
                profile.email ? [h('dt', {}, t('Email:', 'ইমেইল:')), h('dd', {}, h('a', { href: 'mailto:' + profile.email }, profile.email))] : null,
                profile.location ? [h('dt', {}, t('Location:', 'অবস্থান:')), h('dd', {}, pick(profile, 'location'))] : null
            ];
        },
        social: function(c) {
            return c.social_links.map(function(item) {
                return h('a', { href: Site.safeUrl(item.url), target: '_blank', rel: 'noopener', 'aria-label': NAMES[item.platform] }, Site.icon(item.platform));
            });
        },
        cv: function(c) {
            return c.profile.resume_path ? h('a', { href: Site.fileUrl('documents', c.profile.resume_path), class: 'btn btn-primary', download: true, target: '_blank' }, t('Download CV', 'সিভি ডাউনলোড')) : null;
        },
        'projects-eyebrow': function(c) { return pick(c.settings, 'projects_eyebrow'); },
        'projects-heading': function(c) { return pick(c.settings, 'projects_heading'); },
        'projects-intro': function(c) { return pick(c.settings, 'projects_intro'); },
        'project-request': function(c) {
            return c.profile.email ? h('a', { href: 'mailto:' + c.profile.email + '?subject=I%20want%20a%20project%20like%20one%20in%20your%20portfolio', class: 'portfolio-heading__cta' },
                h('span', {}, t('Have a project in mind?', 'নতুন প্রকল্পের পরিকল্পনা আছে?')),
                h('strong', {}, t('Request a custom build', 'কাস্টম প্রজেক্টের অনুরোধ করুন') + ' ', Site.icon('arrow-right'))) : null;
        },
        'project-categories': function(c) {
            var known = c.project_categories.some(function(item) { return item.slug === window.activeProjectCategory; });
            if (!known) window.activeProjectCategory = 'all';
            return [{ slug: 'all', name: 'All', name_bn: 'সব' }].concat(c.project_categories).map(function(item) {
                return h('button', { class: 'portfolio-menu__link' + (item.slug === window.activeProjectCategory ? ' portfolio-menu__link--active' : ''), type: 'button', 'data-portfolio-target-tag': item.slug }, pick(item, 'name'));
            });
        },
        projects: function(c) { return c.projects.map(projectCard); },
        about: function(c) {
            return [Site.paragraphs(pick(c.profile, 'about'), 'section__description'),
                c.profile.objectives ? [h('h3', { class: 'resume-list_title' }, t('Career objectives', 'পেশাগত লক্ষ্য')), Site.paragraphs(pick(c.profile, 'objectives'), 'section__description')] : null];
        },
        strengths: function(c) {
            if (!c.settings.show_strengths || !c.strengths.length) return null;
            return section('strengths', t('Core strengths', 'মূল দক্ষতা'), h('div', { class: 'highlights-grid' }, c.strengths.map(function(item, index) {
                return h('div', { class: 'highlight-card' }, h('span', { class: 'highlight-icon' }, String(index + 1).padStart(2, '0')), h('h3', {}, pick(item, 'title')), h('p', {}, pick(item, 'description')));
            })));
        },
        background: function(c) { return Site.paragraphs(pick(c.profile, 'background'), 'section__description'); },
        education: function(c) {
            return c.education.length ? [h('h3', { class: 'resume-list_title' }, t('education', 'শিক্ষা')), resume(c.education, 'institution', function(row) {
                return [h('p', {}, pick(row, 'degree')), Site.paragraphs(pick(row, 'description'))];
            })] : null;
        },
        experience: function(c) {
            return c.experiences.length ? [h('h3', { class: 'resume-list_title' }, t('employment', 'কর্মজীবন')), resume(c.experiences, 'company', function(row) {
                return [h('p', {}, h('strong', {}, pick(row, 'job_title'))), Site.paragraphs(pick(row, 'description'), 'resume-list__text'),
                    row.responsibilities.length ? h('ul', { class: 'resume-list__duties' }, pick(row, 'responsibilities').map(function(item) { return h('li', {}, item); })) : null];
            })] : null;
        },
        skills: function(c) {
            return c.skill_categories.length ? [h('h3', { class: 'resume-list_title' }, t('Professional skills', 'পেশাগত দক্ষতা')), h('div', { class: 'skills-grid' }, c.skill_categories.map(function(group) {
                return h('div', { class: 'skill-group' }, h('h4', {}, pick(group, 'name')), h('ul', { class: 'tags' }, group.skills.map(function(skill) {
                    return h('li', {}, pick(skill, 'name'), skill.level ? h('span', { class: 'skill-level' }, t.apply(null, LEVELS[skill.level])) : null);
                })));
            }))] : null;
        },
        certifications: function(c) {
            if (!c.settings.show_certifications || !c.certifications.length) return null;
            return section('certifications', t('Certifications', 'সার্টিফিকেট'), h('div', { class: 'highlights-grid highlights-grid--three' }, c.certifications.map(function(item) {
                var title = pick(item, 'title');
                return h('div', { class: 'highlight-card' }, item.image_path ? image(item.image_path, title, { class: 'card-image' }) : null, h('h3', {}, title), h('p', {}, item.issuer + ', ' + Site.month(item.issue_date)),
                    h('p', { class: 'card-links' }, item.document_path ? external(new URL(Site.fileUrl('documents', item.document_path), location.href).href, null, t('View certificate', 'সার্টিফিকেট দেখুন')) : null,
                        item.credential_url ? external(item.credential_url, null, t('Verify', 'যাচাই করুন')) : null));
            })));
        },
        testimonials: function(c) {
            if (!c.settings.show_testimonials || !c.testimonials.length) return null;
            return section('testimonials', t('Testimonials', 'মতামত'), h('div', { class: 'highlights-grid highlights-grid--three' }, c.testimonials.map(function(item) {
                return h('figure', { class: 'highlight-card' },
                    h('p', { class: 'rating', role: 'img', 'aria-label': t('Rated ' + item.rating + ' out of 5', '৫-এ ' + item.rating) }, '★'.repeat(item.rating) + '☆'.repeat(5 - item.rating)),
                    h('blockquote', {}, Site.paragraphs(pick(item, 'quote'))),
                    h('figcaption', {}, item.avatar_path ? image(item.avatar_path, '') : null, h('span', {}, h('strong', {}, item.client_name), item.client_role ? h('span', {}, pick(item, 'client_role')) : null)));
            })));
        },
        blog: function(c) {
            if (!c.settings.show_blog || !c.blog_posts.length) return null;
            return section('blog', t('From the blog', 'ব্লগ থেকে'), [h('div', { class: 'highlights-grid highlights-grid--three' }, c.blog_posts.map(function(post) {
                return h('article', { class: 'highlight-card' }, post.cover_path ? image(post.cover_path, post.cover_alt, { class: 'card-image' }) : null,
                    h('p', { class: 'card-date' }, Site.day(post.published_at)), h('h3', {}, h('a', { href: 'post.html?slug=' + post.slug }, pick(post, 'title'))), h('p', {}, pick(post, 'summary')));
            })), h('div', { class: 'qa-actions' }, h('a', { href: 'blog.html', class: 'btn btn-secondary' }, t('All posts', 'সব পোস্ট')))]);
        },
        'contact-eyebrow': function(c) { return pick(c.settings, 'contact_eyebrow'); },
        'contact-heading': function(c) { return pick(c.settings, 'contact_heading'); },
        'contact-intro': function(c) { return pick(c.settings, 'contact_intro'); },
        'contact-actions': function(c) {
            return [c.profile.email ? h('a', { href: 'mailto:' + c.profile.email, class: 'btn btn-secondary' }, t('Email Me', 'ইমেইল করুন')) : null,
                c.profile.phone ? h('a', { href: phoneHref(c.profile.phone), class: 'btn btn-secondary' }, t('Call Now', 'কল করুন')) : null];
        },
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
