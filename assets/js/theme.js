'use strict';

(function() {
    var root = document.documentElement;
    var button = document.querySelector('.theme-toggle');

    function label() {
        var isDark = root.getAttribute('data-theme') === 'dark';
        button.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        button.firstElementChild.className = isDark ? 'fa fa-sun-o' : 'fa fa-moon-o';
    }

    button.addEventListener('click', function() {
        var theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', theme);
        localStorage.setItem('site-theme', theme);
        label();
    });
    label();
})();
