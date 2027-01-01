// 🚪 A new visitor goes to sign-up, not to the sign-in page. The Training Hub is for members, so a button to it on a public page used to
// drop a visitor with no account on "Trainee Log In". (functions/_middleware.js still sends anybody signed out there.)
//   index.html           VCJoin.links() once /api/me says nobody is signed in: the buttons open sign-up and remember what was pressed (?next=),
//                        "See the Suites" goes to the Suites on the page itself. A browser that has had an account keeps the sign-in page.
//   registration.html    the log-in links keep ?next=; after sign-up portal.js opens it (VCJoin.next())
//   trainee-login.html   somebody sent here with no account on this browser sees "New here? Create a free account" first
(function () {
    'use strict';
    const KEY = 'tvc_has_account';
    const known = () => { try { return Object.keys(localStorage).some((k) => k === KEY || k.startsWith('tvc_front_desk:')); } catch (e) { return false; } };
    const remember = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* asked again next time */ } };
    // ?next=, only when it is a page of this site (the same rule as the sign-in)
    function next() {
        try {
            const n = new URLSearchParams(location.search).get('next'), u = n ? new URL(n, location.origin) : null;
            if (u && /^\/(?![\/\\])/.test(n) && !/[\u0000-\u001f\u007f\\]/.test(n) && u.origin === location.origin && !/^\/[\/\\]/.test(u.pathname)) return u.pathname + u.search;
        } catch (e) { /* none */ }
        return '';
    }
    const carry = (h) => (window.VCFunnel ? VCFunnel.carry(h) : h);
    function links() {
        if (known()) return;
        document.querySelectorAll('a[href^="/programs.html"]').forEach((a) => {
            a.setAttribute('href', /^see the suites/i.test(a.textContent.trim()) && document.getElementById('niches') ? '#niches' : carry('/registration.html?next=' + encodeURIComponent(a.getAttribute('href'))));
        });
    }
    window.VCJoin = { known, remember, next, links };

    const page = location.pathname.replace(/\.html$/, '');
    if (page === '/registration' || page === '/trainee-login') document.addEventListener('DOMContentLoaded', () => {
        const other = page === '/registration' ? '/trainee-login.html' : '/registration.html';
        document.querySelectorAll(`.auth-card a[href="${other}"]`).forEach((a) => { a.href = other + location.search; });
        const box = document.getElementById('join-new'); if (box && next() && !known()) box.hidden = false;
    });
})();
