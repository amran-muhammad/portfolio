'use strict';

var activeProjectCategory = 'all';

function filterProjects() {
    var query = $('#projectSearch').val().toLowerCase().trim();
    var visibleCount = 0;

    $('.project-card').each(function() {
        var card = $(this);
        var matchesCategory = activeProjectCategory === 'all' || card.attr('data-portfolio-tag') === activeProjectCategory;
        var matchesQuery = !query || card.text().toLowerCase().indexOf(query) !== -1;
        var isVisible = matchesCategory && matchesQuery;

        card.prop('hidden', !isVisible);
        if (isVisible) {
            visibleCount += 1;
        }
    });

    $('#projectCount').text(visibleCount);
    $('#projectEmpty').prop('hidden', visibleCount > 0);
}

function sortProjects() {
    var order = $('#projectSort').val();
    var position = function(card) { return Number(card.dataset.position); };
    var compare = {
        featured: function(a, b) { return b.dataset.featured - a.dataset.featured; },
        newest: function(a, b) { return b.dataset.created.localeCompare(a.dataset.created); },
        name: function(a, b) { return a.dataset.title.localeCompare(b.dataset.title); }
    }[order] || function() { return 0; };
    var cards = $('.project-card').get();
    var sorted = cards.slice().sort(function(a, b) { return compare(a, b) || position(a) - position(b); });
    if (sorted.some(function(card, index) { return card !== cards[index]; })) $('.portfolio-cards').append(sorted);
}

// home.js calls this after it changes the projects.
function updateProjects() {
    sortProjects();
    filterProjects();
}

$('.portfolio-menu').on('click', 'button', function() {
    $('.portfolio-menu__link').removeClass('portfolio-menu__link--active');
    $(this).addClass('portfolio-menu__link--active');
    activeProjectCategory = $(this).attr('data-portfolio-target-tag');
    filterProjects();
});

$('#projectSearch').on('input', filterProjects);
$('#projectSort').on('change', sortProjects);
