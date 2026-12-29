'use strict';

// The bugs below are planted on purpose. Add ?fixed=1 to the address for the correct shop.
(function() {
    var fixed = new URLSearchParams(location.search).get('fixed') === '1';
    var PRODUCTS = [
        { name: 'Notebook', price: 2000 },
        { name: 'Pen set', price: 500 },
        { name: 'Mug', price: 1500 }
    ];
    var BUGS = [
        { id: 'quantity', hint: 'What is the smallest amount you can buy?', title: 'Negative quantities are accepted', expected: 'A quantity below 1 goes back to 1.', actual: 'The shop accepts it and lowers the total.' },
        { id: 'coupon', hint: 'One discount is nice. Is one the limit?', title: 'The coupon works more than once', expected: 'SAVE10 takes 10% off once.', actual: 'Each click on Apply takes off another 10%.' },
        { id: 'shipping', hint: 'Read the free shipping rule, then test its exact edge.', title: 'Free shipping fails at exactly $50', expected: 'An order of exactly $50 ships free.', actual: 'Shipping is charged. The code checks "more than 50" instead of "50 or more".' },
        { id: 'badge', hint: 'Watch the number beside the cart title.', title: 'The cart count ignores removed items', expected: 'Removing an item lowers the count.', actual: 'The count keeps its old value.' },
        { id: 'email', hint: 'How little can you type and still get a receipt?', title: 'Invalid email addresses are accepted', expected: 'An address such as "name@" shows an error.', actual: 'Any text with an @ sign is accepted.' },
        { id: 'double', hint: 'Some customers are impatient.', title: 'A double click places two orders', expected: 'One order, however fast you click.', actual: 'Every click places another order.' }
    ];
    var found = {};
    var snippets = {};
    var revealed = false;
    var cart, coupons, orders, pending, shownCount, session = 0;

    function byId(id) { return document.getElementById(id); }

    function add(parent, tag, text, className) {
        var element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        if (className) element.className = className;
        parent.appendChild(element);
        return element;
    }

    function money(cents) {
        return (cents < 0 ? '-$' : '$') + (Math.abs(cents) / 100).toFixed(2);
    }

    function countItems() {
        return cart.reduce(function(sum, item) { return sum + item.quantity; }, 0);
    }

    function report(id) {
        if (fixed || found[id]) return;
        found[id] = true;
        var total = Object.keys(found).length;
        var bug = BUGS.filter(function(item) { return item.id === id; })[0];
        byId('found').textContent = total === BUGS.length
            ? 'You found all ' + total + ' bugs. Great testing!'
            : 'You broke it! ' + bug.title + '. Found ' + total + ' of ' + BUGS.length + '.';
        renderBugs();
    }

    function renderBugs() {
        var list = byId('bugs');
        list.textContent = '';
        BUGS.forEach(function(bug) {
            var item = add(list, 'li', undefined, 'bug');
            var open = found[bug.id] || revealed;
            item.setAttribute('data-bug', bug.id);
            item.setAttribute('data-found', String(!!found[bug.id]));
            add(item, 'h3', open ? bug.title : 'Not found yet');
            if (found[bug.id]) add(item, 'span', '✓ Found', 'status status--passed');

            var details = add(item, 'details');
            add(details, 'summary', open ? 'See the bug and its test' : 'Show a hint');
            if (!open) {
                add(details, 'p', bug.hint);
                return;
            }
            add(details, 'p', 'Expected: ' + bug.expected);
            add(details, 'p', 'Actual: ' + bug.actual);
            if (snippets[bug.id]) {
                var code = add(details, 'pre');
                code.tabIndex = 0;
                code.setAttribute('role', 'region');
                code.setAttribute('aria-label', 'Test code: ' + bug.title);
                add(code, 'code', snippets[bug.id]);
            } else {
                var link = add(details, 'a', 'View the test on GitHub', 'lab__link');
                link.href = 'https://github.com/amran-muhammad/portfolio/blob/master/tests/break.spec.js';
            }
        });
    }

    function renderTotals() {
        var subtotal = cart.reduce(function(sum, item) { return sum + item.price * item.quantity; }, 0);
        var discount = Math.round(subtotal * 0.1) * coupons;
        var free = fixed ? subtotal >= 5000 : subtotal > 5000;
        var shipping = !cart.length || free ? 0 : 600;

        byId('cartCount').textContent = shownCount;
        byId('subtotal').textContent = money(subtotal);
        byId('discount').textContent = money(-discount);
        byId('shipping').textContent = shipping ? money(shipping) : 'Free';
        byId('total').textContent = money(subtotal - discount + shipping);
        byId('orderButton').disabled = !cart.length || (fixed && pending > 0);
        if (subtotal === 5000 && shipping) report('shipping');
    }

    function setQuantity(item, input) {
        var quantity = Math.min(99, Math.trunc(Number(input.value)) || 0);
        if (fixed) quantity = Math.max(1, quantity);
        item.quantity = quantity;
        input.value = quantity;
        shownCount = countItems();
        renderTotals();
        if (quantity < 0) report('quantity');
    }

    function renderCart() {
        var list = byId('cart');
        list.textContent = '';
        cart.forEach(function(item) {
            var row = add(list, 'li');
            add(row, 'span', item.name, 'cart__name');
            add(row, 'span', money(item.price), 'cart__price');
            var input = add(row, 'input');
            input.type = 'number';
            input.value = item.quantity;
            input.setAttribute('aria-label', 'Quantity of ' + item.name);
            input.addEventListener('change', function() { setQuantity(item, input); });
            var remove = add(row, 'button', 'Remove', 'cart__remove');
            remove.type = 'button';
            remove.setAttribute('aria-label', 'Remove ' + item.name);
            remove.addEventListener('click', function() {
                cart.splice(cart.indexOf(item), 1);
                row.remove();
                if (fixed) shownCount = countItems();
                renderTotals();
                byId('cartTitle').focus();
                if (shownCount !== countItems()) report('badge');
            });
        });
    }

    function restart() {
        session += 1;
        found = {};
        revealed = false;
        cart = PRODUCTS.map(function(item) { return { name: item.name, price: item.price, quantity: 1 }; });
        coupons = 0;
        orders = 0;
        pending = 0;
        shownCount = countItems();
        ['couponMessage', 'orderMessage', 'orders'].forEach(function(id) { byId(id).textContent = ''; });
        byId('couponForm').reset();
        byId('orderForm').reset();
        byId('found').textContent = fixed ? 'You are using the fixed version.' : 'Found 0 of ' + BUGS.length + '.';
        renderCart();
        renderTotals();
        renderBugs();
    }

    byId('couponForm').addEventListener('submit', function(event) {
        event.preventDefault();
        var message = byId('couponMessage');
        if (byId('coupon').value.trim().toUpperCase() !== 'SAVE10') {
            message.textContent = 'This coupon code is not valid.';
            return;
        }
        if (fixed && coupons) {
            message.textContent = 'SAVE10 is already applied.';
            return;
        }
        coupons += 1;
        message.textContent = 'SAVE10 applied.';
        renderTotals();
        if (coupons > 1) report('coupon');
    });

    byId('orderForm').addEventListener('submit', function(event) {
        event.preventDefault();
        var email = byId('email').value.trim();
        var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        if (fixed ? !valid : email.indexOf('@') === -1) {
            byId('orderMessage').textContent = 'Enter a valid email address.';
            return;
        }
        if (fixed && pending) return;

        var current = session;
        pending += 1;
        if (pending > 1) report('double');
        if (!valid) report('email');
        byId('orderMessage').textContent = 'Placing your order...';
        renderTotals();
        setTimeout(function() {
            if (current !== session) return;
            orders += 1;
            pending -= 1;
            if (!pending) {
                byId('orders').textContent = '';
                for (var i = 1; i <= orders; i += 1) add(byId('orders'), 'li', 'Order #' + (1000 + i) + ' placed');
                byId('orderMessage').textContent = 'Thank you for your order.';
            }
            renderTotals();
        }, 800);
    });

    byId('reveal').addEventListener('click', function() {
        revealed = true;
        renderBugs();
    });
    byId('restart').addEventListener('click', restart);

    if (fixed) {
        byId('hunt').hidden = true;
        byId('intro').textContent = 'This is the same shop with all six bugs fixed. The same Playwright checks pass here and fail on the broken version.';
        byId('modeLink').textContent = 'Go back to the broken version';
        byId('modeLink').href = 'break.html';
    }
    restart();

    // Show the real test code, so the page always matches the suite.
    fetch('tests/break.spec.js').then(function(response) {
        return response.ok ? response.text() : '';
    }).then(function(source) {
        BUGS.forEach(function(bug) {
            var match = source.match(new RegExp('// check:' + bug.id + '\\r?\\n([\\s\\S]*?)\\r?\\n\\s*// end'));
            if (match) snippets[bug.id] = match[1].replace(/^ {2}/gm, '');
        });
        renderBugs();
    }).catch(function() { /* The GitHub link is shown instead. */ });
})();
