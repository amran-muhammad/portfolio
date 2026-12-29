'use strict';

(function() {
    var SERVICE_ID = 'service_m8x066e';
    var TEMPLATE_ID = 'template_xtboypg';
    var PUBLIC_KEY = 'staqd5piY2DZTsscG';
    var messages = {
        en: {
            sending: 'Sending your message...',
            sent: 'Thank you! Your message has been sent.',
            failed: 'Your message could not be sent. Please email {email} instead.',
            limit: 'You have sent several messages already. Please try again in an hour.'
        },
        bn: {
            sending: 'বার্তা পাঠানো হচ্ছে...',
            sent: 'ধন্যবাদ! আপনার বার্তা পাঠানো হয়েছে।',
            failed: 'বার্তা পাঠানো যায়নি। অনুগ্রহ করে {email}-এ ইমেইল করুন।',
            limit: 'আপনি কয়েকটি বার্তা পাঠিয়েছেন। এক ঘণ্টা পরে আবার চেষ্টা করুন।'
        }
    };
    var form = document.getElementById('contactForm');
    var status = document.getElementById('contactStatus');
    var button = form.querySelector('button[type="submit"]');

    document.getElementById('footerYear').textContent = new Date().getFullYear();

    function showStatus(name) {
        var link = document.querySelector('[data-slot="details"] a[href^="mailto:"]');
        status.textContent = (messages[document.documentElement.lang] || messages.en)[name].replace('{email}', link ? link.textContent : '');
        status.setAttribute('data-state', name);
    }

    // Resolves to true when saved, or false when Supabase cannot be reached and email should be tried.
    function save(values) {
        if (!Site.connected) return Promise.resolve(false);
        return Site.request('rpc/send_contact_message', {
            body: { name: values.from_name, email: values.email, subject: values.subject, message: values.message, website: form.elements.hp_check.value }
        }).then(function() {
            return true;
        }, function(error) {
            if (error.details && error.details.hint === 'rate_limit') throw new Error('limit');
            if (error.details) throw error;
            return false;
        });
    }

    // The email library comes from a CDN, so it may be blocked or offline.
    function sendEmail(values) {
        if (form.elements.hp_check.value) return Promise.resolve();
        if (!window.emailjs) return Promise.reject(new Error('email'));
        return window.emailjs.send(SERVICE_ID, TEMPLATE_ID, values, { publicKey: PUBLIC_KEY });
    }

    form.addEventListener('submit', function(event) {
        event.preventDefault();

        var values = {};
        ['from_name', 'email', 'subject', 'message'].forEach(function(name) { values[name] = form.elements[name].value.trim(); });
        button.disabled = true;
        showStatus('sending');
        save(values).then(function(saved) {
            var email = sendEmail(values);
            if (!saved) return email;
            // The message is safe, and the email is only a notification, so nobody waits for it.
            email.catch(function() {});
        }).then(function() {
            showStatus('sent');
            form.reset();
        }, function(error) {
            showStatus(error.message === 'limit' ? 'limit' : 'failed');
        }).then(function() {
            button.disabled = false;
        });
    });
})();
