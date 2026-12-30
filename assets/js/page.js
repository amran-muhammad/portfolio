'use strict';

// The mobile menu, the moving text and the portrait's shadow.
(function() {
    var menu = document.getElementById('mobileMenu');
    var openButton = document.querySelector('.menu__mobile-button');
    var closeButton = menu.querySelector('.mobile-menu__close');

    function setMenu(open) {
        if (menu.classList.contains('is-open') === open) return;
        menu.classList.toggle('is-open', open);
        document.body.classList.toggle('menu-open', open);
        openButton.setAttribute('aria-expanded', String(open));
        (open ? closeButton : openButton).focus();
    }

    openButton.addEventListener('click', function() { setMenu(true); });
    closeButton.addEventListener('click', function() { setMenu(false); });
    menu.addEventListener('click', function(event) { if (event.target.closest('a')) setMenu(false); });
    document.addEventListener('keyup', function(event) { if (event.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 1100px)').addEventListener('change', function() { setMenu(false); });

    var marquee = document.querySelector('.marquee');
    var pause = marquee.querySelector('.marquee__toggle');
    pause.addEventListener('click', function() {
        pause.setAttribute('aria-pressed', String(marquee.classList.toggle('is-paused')));
    });

    // The hard shadow behind the portrait leans away from the pointer.
    if (window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) {
        var hero = document.querySelector('.hero');
        hero.addEventListener('pointermove', function(event) {
            hero.style.setProperty('--x', Math.round(16 - 32 * event.clientX / window.innerWidth) + 'px');
            hero.style.setProperty('--y', Math.round(18 - 12 * event.clientY / window.innerHeight) + 'px');
        });
    }
})();
