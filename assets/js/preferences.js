'use strict';

(function() {
    var root = document.documentElement;
    var translations = {
        'Portfolio': 'পোর্টফোলিও',
        'About': 'পরিচিতি',
        'Resume': 'জীবনবৃত্তান্ত',
        'Contact': 'যোগাযোগ',
        'View Projects': 'প্রকল্প দেখুন',
        'Let’s Talk': 'কথা বলি',
        'Hi_': 'পরিচিতি_',
        'Resume_': 'জীবনবৃত্তান্ত_',
        'projects available': 'টি প্রকল্প উপলব্ধ',
        'Available for new work': 'নতুন কাজের জন্য উপলব্ধ',
        'No projects match your search. Try another word or category.': 'কোনো প্রজেক্ট পাওয়া যায়নি। অন্য শব্দ বা বিভাগ দিয়ে চেষ্টা করুন।',
        'QA in practice_': 'বাস্তবে কিউএ_',
        'This website is covered by its own Playwright suite. The tests run on desktop and mobile through GitHub Actions on every push, and the results appear on the quality dashboard. You can also hunt for planted bugs in a small demo shop.': 'এই ওয়েবসাইটের নিজস্ব Playwright টেস্ট স্যুট আছে। প্রতিটি পুশে GitHub Actions-এ ডেস্কটপ ও মোবাইলে টেস্ট চলে এবং ফলাফল কোয়ালিটি ড্যাশবোর্ডে দেখা যায়। একটি ছোট ডেমো শপে লুকানো বাগও খুঁজে দেখতে পারেন।',
        'Functional': 'ফাংশনাল',
        'Accessibility': 'অ্যাক্সেসিবিলিটি',
        'Reliability': 'নির্ভরযোগ্যতা',
        'Project search and filters, language and theme switching, navigation, CV download and the contact form.': 'প্রজেক্ট সার্চ ও ফিল্টার, ভাষা ও থিম পরিবর্তন, নেভিগেশন, সিভি ডাউনলোড এবং যোগাযোগ ফর্ম।',
        'Automated axe checks in both dark and light themes, plus keyboard control of the mobile menu.': 'ডার্ক ও লাইট উভয় থিমে স্বয়ংক্রিয় axe পরীক্ষা এবং কিবোর্ডে মোবাইল মেনু নিয়ন্ত্রণ।',
        'Every run fails on JavaScript errors, missing files, broken images or sideways scrolling.': 'JavaScript ত্রুটি, অনুপস্থিত ফাইল, ভাঙা ছবি বা পাশাপাশি স্ক্রল থাকলে টেস্ট ব্যর্থ হয়।',
        'View the tests': 'টেস্টগুলো দেখুন',
        'Quality dashboard': 'কোয়ালিটি ড্যাশবোর্ড',
        'Break this page': 'এই পেজটি ভাঙুন',
        'QA Lab': 'কিউএ ল্যাব',
        'Your name': 'আপনার নাম',
        'Your email': 'আপনার ইমেইল',
        'Subject': 'বিষয়',
        'Message': 'বার্তা',
        'Send message': 'বার্তা পাঠান',
        'Back to top': 'উপরে ফিরে যান',
        '← Portfolio': '← পোর্টফোলিও',
        'Blog': 'ব্লগ',
        'Contact me': 'যোগাযোগ করুন',
        'Sort projects': 'প্রজেক্ট সাজান',
        'Recommended': 'প্রস্তাবিত',
        'Featured first': 'ফিচার্ড আগে',
        'Newest': 'নতুন আগে',
        'Name': 'নাম'
    };
    var reverseTranslations = Object.keys(translations).reduce(function(result, source) {
        result[translations[source]] = source;
        return result;
    }, {});
    var originalText = new WeakMap();

    function normalize(value) {
        return value.replace(/\s+/g, ' ').trim();
    }

    function setLanguage(language) {
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        var node;

        while ((node = walker.nextNode())) {
            if (node.parentElement.closest('script, style, noscript, [data-slot], [data-own-language]')) {
                continue;
            }

            if (!originalText.has(node)) {
                var currentKey = normalize(node.nodeValue);
                var sourceText = reverseTranslations[currentKey];
                originalText.set(node, sourceText ? node.nodeValue.replace(node.nodeValue.trim(), sourceText) : node.nodeValue);
            }

            var original = originalText.get(node);
            var key = normalize(original);
            var translated = translations[key];
            node.nodeValue = language === 'bn' && translated ? original.replace(original.trim(), translated) : original;
        }

        root.lang = language;
        root.style.setProperty('--live-label', language === 'bn' ? '"লাইভ প্রোডাক্ট"' : '"Live product"');
        root.style.setProperty('--live-action', language === 'bn' ? '"লাইভ প্রোডাক্ট দেখুন  ↗"' : '"View live product  ↗"');
        $('#projectSearch').attr('placeholder', language === 'bn' ? 'প্রকল্প বা প্রযুক্তি খুঁজুন' : 'Search projects or technology');
        $('.language-toggle__label').text(language === 'bn' ? 'EN' : 'বাংলা');
        $('.language-toggle').attr('aria-label', language === 'bn' ? 'ইংরেজিতে দেখুন' : 'বাংলায় দেখুন');
        $('.portfolio-toolbar').attr('aria-label', language === 'bn' ? 'প্রকল্প ফিল্টার করুন' : 'Filter projects');
        $('.portfolio-menu').attr('aria-label', language === 'bn' ? 'প্রকল্পের বিভাগ' : 'Project categories');
        $('.site-preferences').attr('aria-label', language === 'bn' ? 'প্রদর্শন পছন্দ' : 'Display preferences');
        $('.menu__mobile-button').attr('aria-label', language === 'bn' ? 'মেনু খুলুন' : 'Open menu');
        $('.mobile-menu__close').attr('aria-label', language === 'bn' ? 'মেনু বন্ধ করুন' : 'Close menu');
        localStorage.setItem('site-language', language);
        setTheme(root.getAttribute('data-theme') || 'dark');
        document.dispatchEvent(new Event('site:language'));
    }

    function setTheme(theme) {
        root.setAttribute('data-theme', theme);
        var isDark = theme === 'dark';
        $('.theme-toggle i').attr('class', isDark ? 'fa fa-sun-o' : 'fa fa-moon-o');
        $('.theme-toggle').attr('aria-label', root.lang === 'bn'
            ? (isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন')
            : (isDark ? 'Switch to light mode' : 'Switch to dark mode'));
        localStorage.setItem('site-theme', theme);
    }

    $('.language-toggle').on('click', function() {
        setLanguage(root.lang === 'bn' ? 'en' : 'bn');
    });

    $('.theme-toggle').on('click', function() {
        setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });

    var savedLanguage = localStorage.getItem('site-language') || 'en';
    var savedTheme = localStorage.getItem('site-theme') || root.getAttribute('data-theme') || 'dark';
    setLanguage(savedLanguage);
    setTheme(savedTheme);
})();
