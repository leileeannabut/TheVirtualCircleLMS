// 🔑 An admin page opened in a new tab (a link, a bookmark): the browser is still signed in (the cookie), but the copy of who
// is signed in lives in each tab, so the page used to send its own admin to the sign-in. Ask the server once (GET /api/me),
// before the page's own check runs, and remember the answer. It waits for the answer on purpose; a tab that knows already asks nothing.
// Loaded in the head of every admin page, before portal-nav.js. The server guards the page and every API either way.
(function () {
    const KEY = 'TVC_SESSION_V1';
    try {
        const have = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
        if (have && have !== 'null') return;
        const x = new XMLHttpRequest(); x.open('GET', '/api/me', false); x.send();
        const d = x.status === 200 ? JSON.parse(x.responseText) : null;
        if (d && d.success && d.user && d.user.userType === 'Admin') sessionStorage.setItem(KEY, JSON.stringify(d.user));
    } catch (e) { /* the page's own check sends them to the sign-in */ }
})();
