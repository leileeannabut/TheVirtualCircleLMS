// 🎬 The landing page's reels (index.html #reels, landing.css): short videos, one at a time. Each appears here at the moment
// its Facebook reel goes live (`live`, Philippine time), so nothing needs publishing by hand. The newest shows first; when one
// ends, the next plays. The section stays hidden until the first is live, and with no JavaScript.
// To add one: put <file>.mp4 and its cover <file>.jpg (both 9:16) in /media/reels/ and add a line at the end of REELS.
// To see them all before their time: open /?reels=all#reels
(function () {
    'use strict';
    var REELS = [
        { file: 'three-pages', live: '2026-12-23T03:18:00+08:00', tag: 'The Virtual Circle', title: 'Three pages. One VA career.', text: 'Learn the work, find your people, then find your next role.', cta: 'Register free', href: '/registration.html' },
        { file: 'realistic-training', live: '2026-12-23T19:00:00+08:00', tag: 'Inside the Bootcamp', title: 'Your first client is calling.', text: 'Mock calls, mock case files and simulators, so your first mistakes happen in practice.', cta: 'Register free', href: '/registration.html' },
        { file: 'family-law', live: '2026-12-24T07:00:00+08:00', tag: 'Family Law', title: 'Her husband is calling.', text: 'What can you say, and what stays private?', cta: 'See the Family Law Suite', href: '/about#suite-family-law' },
        { file: 'bookkeeping', live: '2026-12-24T19:00:00+08:00', tag: 'Bookkeeping', title: 'The books are off by $90.', text: 'One quick check to try before you go line by line.', cta: 'See the Bookkeeping Suite', href: '/about#suite-bookkeeping' },
        { file: 'try-the-job', live: '2026-12-25T19:00:00+08:00', tag: 'New to VA work?', title: 'Try the job first.', text: 'Real practice tools for 17 kinds of VA work. Which one would you try?', cta: 'Register free', href: '/registration.html' },
        { file: 'social-media', live: '2026-12-26T07:00:00+08:00', tag: 'Social Media', title: 'An angry comment.', text: '200 people are watching. Delete it, or reply?', cta: 'See the Social Media Suite', href: '/about#suite-social-media-management' },
        { file: 'immigration-law', live: '2026-12-26T19:00:00+08:00', tag: 'Immigration Law', title: 'One letter is wrong.', text: 'Can you spot it before the form is filed?', cta: 'See the Immigration Law Suite', href: '/about#suite-immigration-law' },
        { file: 'estate-planning', live: '2026-12-27T07:00:00+08:00', tag: 'Estate Planning', title: 'The signing is in one hour.', text: 'And a witness just cancelled. What do you do?', cta: 'See the Estate Planning Suite', href: '/about#suite-estate-planning' },
        { file: 'executive-assistant', live: '2026-12-27T19:00:00+08:00', tag: 'Executive Assistant', title: 'Your boss is double-booked.', text: 'Two meetings, both at 2 PM. Bring a fix, not just the problem.', cta: 'See the EA / PA Suite', href: '/about#suite-revised-ea-pa-training' },
        { file: 'real-estate-law', live: '2026-12-28T07:00:00+08:00', tag: 'Real Estate Law', title: 'Closing day. New account?', text: 'An email says the bank details changed. Do you update the file?', cta: 'See the Real Estate Law Suite', href: '/about#suite-real-estate-law' },
        { file: 'lead-generation', live: '2026-12-28T19:00:00+08:00', tag: 'Lead Generation', title: '100 emails. 0 replies.', text: 'Should you send 100 more?', cta: 'See the Lead Generation Suite', href: '/about#suite-lead-generation-outreach' },
        { file: 'customer-support', live: '2026-12-30T19:00:00+08:00', tag: 'Customer Support', title: 'Angry customer. Your turn.', text: 'He wants $389 back, today. Promise it, or ask first?', cta: 'See the Customer Support Suite', href: '/about#suite-customer-support' },
        { file: 'online-store', live: '2026-12-31T07:00:00+08:00', tag: 'Online Store', title: '$692 order. Ship it?', text: 'Can you find the three red flags before it goes out?', cta: 'See the E-commerce Suite', href: '/about#suite-ecommerce' },
        { file: 'medical-va', live: '2026-12-31T19:00:00+08:00', tag: 'Medical VA', title: 'She sounds so worried.', text: 'Her sister might be a patient. What can you say?', cta: 'See the Medical VA Suite', href: '/about#suite-medical-va' },
        { file: 'whole-circle', live: '2027-01-01T07:00:00+08:00', tag: 'The Virtual Circle', title: 'New VA? Now what?', text: 'Community, training, jobs and business systems, in one circle. More is on the way.', cta: 'Register free', href: '/registration.html' }
    ];
    var sec = document.getElementById('reels');
    if (!sec) return;
    var $ = function (s) { return sec.querySelector(s); };
    var video = $('video'), play = $('.lp-reel-play'), list = $('.lp-reel-list'), cta = $('.lp-reel-cta');
    var all = /[?&]reels=all(&|$)/.test(location.search);
    var shown = [], current = null;

    function select(reel, start) {
        current = reel;
        video.pause();
        video.controls = false;
        video.poster = '/media/reels/' + reel.file + '.jpg';
        video.src = '/media/reels/' + reel.file + '.mp4';
        video.setAttribute('aria-label', 'Video: ' + reel.title);
        play.hidden = false;
        play.setAttribute('aria-label', 'Play video: ' + reel.title);
        $('.lp-reel-tag').textContent = reel.tag;
        $('.lp-reel-title').textContent = reel.title;
        $('.lp-reel-text').textContent = reel.text;
        cta.firstChild.nodeValue = reel.cta + ' ';
        cta.href = reel.href;
        Array.prototype.forEach.call(list.children, function (li) {
            li.firstChild.setAttribute('aria-pressed', String(li.firstChild.getAttribute('data-reel') === reel.file));
        });
        if (start) begin();
    }
    function begin() {
        play.hidden = true;
        video.controls = true;
        var p = video.play();
        // (the browser refused, or another reel was picked first: the play button comes back)
        if (p && p.catch) p.catch(function () { if (video.paused) { play.hidden = false; video.controls = false; } });
    }
    function add(reel) {
        var li = document.createElement('li'), b = document.createElement('button'), img = document.createElement('img'), s = document.createElement('span');
        b.type = 'button';
        b.setAttribute('data-reel', reel.file);
        b.setAttribute('aria-pressed', 'false');
        img.loading = 'lazy'; img.alt = ''; img.width = 72; img.height = 128; img.src = '/media/reels/' + reel.file + '.jpg';   // (lazy first: set after the address, it came too late and every cover loaded with the page)
        s.textContent = reel.tag;
        b.appendChild(img); b.appendChild(s);
        b.onclick = function () { select(reel, true); };
        li.appendChild(b);
        list.insertBefore(li, list.firstChild);   // newest first
        shown.unshift(reel);
    }
    function update() {
        var now = Date.now(), before = shown.length;
        REELS.forEach(function (r) { if (shown.indexOf(r) < 0 && (all || now >= Date.parse(r.live))) add(r); });
        if (shown.length === before) return;
        list.hidden = shown.length < 2;
        // (someone who is already watching or choosing keeps their reel)
        if (!current) { sec.hidden = false; select(shown[0], false); }
    }

    play.onclick = begin;
    video.addEventListener('ended', function () {
        var next = shown[shown.indexOf(current) + 1];
        if (next) select(next, true); else { play.hidden = false; video.controls = false; }
    });
    update();
    setInterval(update, 60000);
})();
