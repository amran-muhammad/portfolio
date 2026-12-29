'use strict';

(function() {
    var SERVICE_ID = 'service_m8x066e';
    var TEMPLATE_ID = 'template_xtboypg';
    var PUBLIC_KEY = 'staqd5piY2DZTsscG';
    var messages = {
        en: {
            sending: 'Sending your message...',
            sent: 'Thank you! Your message has been sent.',
            failed: 'Your message could not be sent. Please email amran8258@gmail.com instead.'
        },
        bn: {
            sending: 'বার্তা পাঠানো হচ্ছে...',
            sent: 'ধন্যবাদ! আপনার বার্তা পাঠানো হয়েছে।',
            failed: 'বার্তা পাঠানো যায়নি। অনুগ্রহ করে amran8258@gmail.com-এ ইমেইল করুন।'
        }
    };
    var form = document.getElementById('contactForm');
    var status = document.getElementById('contactStatus');
    var button = form.querySelector('button[type="submit"]');

    document.getElementById('footerYear').textContent = new Date().getFullYear();

    function showStatus(name) {
        status.textContent = (messages[document.documentElement.lang] || messages.en)[name];
        status.setAttribute('data-state', name);
    }

    form.addEventListener('submit', function(event) {
        event.preventDefault();

        // The email library comes from a CDN, so it may be blocked or offline.
        if (!window.emailjs) {
            showStatus('failed');
            return;
        }

        button.disabled = true;
        showStatus('sending');
        window.emailjs.send(SERVICE_ID, TEMPLATE_ID, {
            from_name: form.elements.from_name.value.trim(),
            email: form.elements.email.value.trim(),
            subject: form.elements.subject.value.trim(),
            message: form.elements.message.value.trim()
        }, { publicKey: PUBLIC_KEY }).then(function() {
            showStatus('sent');
            form.reset();
        }, function() {
            showStatus('failed');
        }).then(function() {
            button.disabled = false;
        });
    });
})();
