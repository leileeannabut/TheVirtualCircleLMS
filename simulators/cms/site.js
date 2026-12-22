/* SITE CIRCLE — a web studio's client sites and requests (prepares trainees for monday.com-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Website VA)', LEAD = 'Ansel Reyes (Studio lead)', DEV = 'Bronwyn Sato (Developer)', STAFF = [ME, LEAD, DEV];
const ST = ['New', 'Needs details', 'In progress', 'Waiting for approval', 'Done'], KIND = ['Text change', 'New image', 'New page', 'Something is broken', 'Update', 'Design'];
const { said } = H, n = (v) => H.num(v) || 0;

function seed(D) {
    const s = (id, name, contact, email, url, plan, hours, used, domain, ssl, x) => Object.assign({ id, name, contact, email, url, plan, hours, used, domain, ssl, auto: 'No', status: 'Live', uptime: '99.98', visits: '', backup: D.add(-1), notes: '' }, x);
    const r = (id, title, site, kind, status, owner, x) => Object.assign({ id, title, site, kind, status, owner, priority: 'Normal', due: '', hrs: '', page: '', details: '', made: D.add(-3) }, x);
    const p = (id, site, what, now, latest, note) => ({ id, site, what, now, latest, status: now === latest ? 'Up to date' : 'Update waiting', note: note || '' });
    return {
        site: [
            s('s1', 'Copperleaf Dental', 'Noelle Pruitt', 'noelle@copperleaf.example.com', 'copperleafdental.example.com', 'Care plan', 4, 2.5, D.add(200), D.add(48), { visits: 1840 }), s('s2', 'Harbor & Hearth Inn', 'Tobias Wren', 'tobias@harborhearth.example.com', 'harborhearth.example.com', 'Care plan', 6, 5.5, D.add(19), D.add(90), { visits: 5210, notes: 'Domain is in our account. Tobias approves renewals by email.' }), s('s3', 'Mossback Trails', 'Kit Lowell', 'kit@mossback.example.com', 'mossbacktrails.example.com', 'Care plan', 3, 1, D.add(24), D.add(12), { visits: 960, auto: 'Yes', notes: 'Domain renews by itself. The security certificate does not.' }), s('s4', 'Verdant Law', 'Paloma Finch', 'paloma@verdantlaw.example.com', 'verdantlaw.example.com', 'Hourly', 0, 0, D.add(300), D.add(150), { visits: 720 }), s('s5', 'Tin Whistle Books', 'Arlo Beck', 'arlo@tinwhistle.example.com', 'tinwhistle.example.com', 'Care plan', 4, 1.5, D.add(95), D.add(70), { visits: 2275, backup: D.add(-9) })
        ],
        request: [r('r1', 'Add the holiday hours', 's1', 'Text change', 'In progress', ME, { due: D.wd(1), page: '/contact', details: 'Copy from the client: “We are closd Dec 24 and 25. Open Dec 26 form 9 to 1. Call (555) 020-1001.”' }), r('r2', 'New photo for the rooms page', 's2', 'New image', 'In progress', ME, { hrs: 0.5 }), r('r3', 'Broken link on the trail map', 's3', 'Something is broken', 'Done', DEV, { hrs: 0.5 }), r('r4', 'Staff photo order', 's1', 'Design', 'Needs details', ME, { details: 'Which order should they be in?' })],
        plugin: [p('p1', 's5', 'Shop cart', '4.1', '5.0', 'Major version. May change the checkout page.'), p('p2', 's5', 'Contact form', '2.3', '2.4', 'Security fix.'), p('p3', 's5', 'Photo gallery', '1.8', '1.8'), p('p4', 's1', 'Booking calendar', '3.0', '3.0'), p('p5', 's5', 'SEO helper', '7.2', '7.3', 'Small fixes.')],
        audit: [{ id: 'u1', site: 's3', page: '/', issue: 'Image has no description (alt text)', what: 'Photo: two hikers on a wooden bridge over a stream', fix: '', status: 'Open' }, { id: 'u2', site: 's3', page: '/map', issue: 'Broken link', what: 'Links to /trail-map-2019. The page is now /trail-map.', fix: '', status: 'Open' }, { id: 'u3', site: 's3', page: '/tours', issue: 'Link says only “click here”', what: 'It opens the tour price list.', fix: '', status: 'Open' }],
        task: [{ id: 't1', title: 'Update the studio’s own portfolio', site: '', request: '', assignee: ME, due: D.wd(7), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'site', rid: 's2', type: 'email', subject: 'A few things!', body: `Tobias: “Hi! 1) The phone number on the contact page is wrong. It should be (555) 020-1020. 2) The Book Now button does nothing when I click it, and people can’t reserve!! 3) Someday I’d love a page about weddings.”`, date: D.today }, { id: 'a2', obj: 'site', rid: 's4', type: 'email', subject: 'Site down?', body: 'Paloma: “Our website shows ‘Error 503’ on my phone and on my office computer. It started at about 8 this morning.”', date: D.today }, { id: 'a3', obj: 'site', rid: 's2', type: 'text', body: 'Tobias: “Can we also add a page with a photo gallery and a guest review form this month?” (Ansel’s estimate: 3 hours. Extra time is $85 an hour.)', date: D.today }]
    };
}

const objects = {
    site: { one: 'Website', many: 'Websites', icon: 'globe', title: (r) => r.name, layout: 'tabs', acts: ['note', 'email', 'call', 'text'], track: ['status', 'backup'], pills: ['status'], cols: ['contact', 'plan', 'hours', 'used', 'domain', 'ssl', 'auto', 'status'], defaults: () => ({ status: 'Live' }), stats: (r) => [['Hours left this month', Math.round((n(r.hours) - n(r.used)) * 100) / 100], ['Uptime', (r.uptime || '—') + '%'], ['Visits', n(r.visits).toLocaleString('en-US')]],
        fields: [F('name', 'Client', 't', 0, '*'), F('contact', 'Contact'), F('email', 'Email', 'e'), F('url', 'Web address'), F('status', 'Status', 's', ['Live', 'Down', 'Being built']), F('plan', 'Plan', 's', ['Care plan', 'Hourly']), F('hours', 'Hours in the plan', 'n'), F('used', 'Hours used this month', 'n'), F('domain', 'Domain expires', 'd'), F('auto', 'Domain renews by itself', 's', ['Yes', 'No']), F('ssl', 'Certificate expires', 'd'), F('backup', 'Last backup', 'd'), F('uptime', 'Uptime %'), F('visits', 'Visits this month', 'n'), F('notes', 'Notes', 'a')] },
    request: { one: 'Request', many: 'Requests', icon: 'inbox', title: (r) => r.title, layout: 'split', acts: ['note', 'email'], board: 'status', track: ['status'], pills: ['status', 'priority'], cols: ['site', 'kind', 'owner', 'priority', 'due', 'hrs', 'status'], card: ['site', 'kind', 'due'], defaults: (D) => ({ status: 'New', priority: 'Normal', made: D.today }), fields: [F('title', 'Request', 't', 0, '*'), F('site', 'Website', 'r', 'site', '*'), F('kind', 'Type', 's', KIND, '*'), F('status', 'Status', 's', ST, '*'), F('priority', 'Priority', 's', ['Low', 'Normal', 'High']), F('owner', 'Who does it', 's', STAFF), F('due', 'Due', 'd'), F('hrs', 'Hours', 'n'), F('page', 'Page'), F('details', 'Details', 'a'), F('made', 'Received', 'd')] },
    plugin: { one: 'Plugin', many: 'Plugins', icon: 'layers', title: (r) => r.what, cols: ['site', 'now', 'latest', 'status', 'note'], pills: ['status'], fields: [F('what', 'Plugin', 't', 0, '*'), F('site', 'Website', 'r', 'site', '*'), F('now', 'Version now', 't'), F('latest', 'Newest version', 't'), F('status', 'Status', 's', ['Up to date', 'Update waiting', 'On hold']), F('note', 'Note', 'a')], views: [['All', () => true], ['Not up to date', (r) => r.status !== 'Up to date']] },
    audit: { one: 'Page problem', many: 'Page check', icon: 'search', title: (r) => r.issue, cols: ['site', 'page', 'what', 'fix', 'status'], pills: ['status'], fields: [F('issue', 'Problem', 't', 0, '*'), F('site', 'Website', 'r', 'site', '*'), F('page', 'Page'), F('what', 'What is there', 'a'), F('fix', 'Fix', 'a'), F('status', 'Status', 's', ['Open', 'Fixed'], '*')] },
    task: todo(STAFF, [['site', 'Website'], ['request', 'Request']])
};
const req = (q, site, x) => q.added('request', (r) => r.site === site && x(r)).length > 0;

const tasks = [
    { id: 1, level: 'Starter', title: 'Turn an email into requests', from: 'Ansel Reyes, Studio lead', skill: 'Request intake',
        brief: (D) => `Tobias Wren at Harbor & Hearth Inn sent one email with three different things in it. Please make one request for each, all as New:\n\n• The wrong phone number: Text change, assigned to you, Normal priority, due ${D.long(D.wd(1))}. Put the right number in the details.\n• The Book Now button: Something is broken, assigned to Bronwyn, High priority, due today. The inn loses money while it’s broken.\n• The wedding page: New page, assigned to me, Low priority, no due date.\n\nThen email Tobias one short reply that says what happens with each of the three.`,
        checks: [
            [20, 'The phone number request is right', (q, D) => req(q, 's2', (r) => r.kind === 'Text change' && r.owner === ME && r.due === D.wd(1) && /020-?1020/.test(r.details || '')), 'With (555) 020-1020 in the details.'],
            [25, 'The Book Now request is High, for Bronwyn, today', (q, D) => req(q, 's2', (r) => r.kind === 'Something is broken' && r.owner === DEV && r.priority === 'High' && r.due === D.today), ''],
            [20, 'The wedding page is Low, for Ansel, with no date', (q) => req(q, 's2', (r) => r.kind === 'New page' && r.owner === LEAD && r.priority === 'Low' && !r.due), ''],
            [10, 'There are three requests', (q) => q.added('request').length === 3, ''],
            [25, 'Tobias knows about all three', (q) => { const t = said(q, 'site', 's2', 'email'); return /phone|number/i.test(t) && /book|button|reserv/i.test(t) && /wedding/i.test(t); }, '']
        ] },
    { id: 2, level: 'Starter', title: 'Proofread and send for approval', from: 'Ansel Reyes, Studio lead', skill: 'Content updates',
        brief: () => `Request “Add the holiday hours” for Copperleaf Dental has copy from the client. There are spelling mistakes in it.\n\n• Correct the text in the details. Don’t change the dates, the times or the phone number.\n• Email Noelle, from the request, the corrected text, and ask for a yes before it goes live.\n• Set the request to Waiting for approval, with 0.5 hours.`,
        checks: [
            [30, 'The spelling is corrected', (q) => { const t = q.get('request', 'r1').details; return /closed/i.test(t) && /from 9/i.test(t) && !/closd|form 9/i.test(t); }, '“closd” → closed, and “form 9” → from 9.'],
            [20, 'The facts are the same', (q) => { const t = q.get('request', 'r1').details; return /24/.test(t) && /25/.test(t) && /26/.test(t) && /\b9\b/.test(t) && /\b1\b/.test(t) && /020-1001/.test(t); }, '', 'g'],
            [25, 'Noelle has the text and was asked to approve it', (q) => { const t = said(q, 'request', 'r1', 'email') + said(q, 'site', 's1', 'email'); return /closed/i.test(t) && /approv|ok|yes|confirm/i.test(t); }, ''],
            [15, 'It’s Waiting for approval', (q) => q.get('request', 'r1').status === 'Waiting for approval', ''],
            [10, 'It has 0.5 hours', (q) => H.is(q.get('request', 'r1').hrs, 0.5), '']
        ] },
    { id: 3, level: 'Core', title: 'Update plugins safely', from: 'Bronwyn Sato, Developer', skill: 'Site maintenance',
        brief: (D) => `Tin Whistle Books has plugins waiting. My rules:\n\n1. Back up first. The last backup is too old, so I just made a new one: set the Last backup to today.\n2. Small updates (the number after the dot changes) can go in now: set the version and Up to date.\n3. A major version (the first number changes) can break a shop. Set it to On hold, and give me a task to test it on a copy of the site, due ${D.long(D.wd(3))}.\n4. Add a note on the website: the backup, what you updated from and to, and what is on hold.`,
        checks: [
            [15, 'The backup is dated today', (q, D) => q.get('site', 's5').backup === D.today, ''],
            [20, 'The contact form is at 2.4 and Up to date', (q) => { const p = q.get('plugin', 'p2'); return String(p.now).trim() === '2.4' && p.status === 'Up to date'; }, ''],
            [15, 'The SEO helper is at 7.3 and Up to date', (q) => { const p = q.get('plugin', 'p5'); return String(p.now).trim() === '7.3' && p.status === 'Up to date'; }, ''],
            [20, 'The shop cart is On hold at 4.1', (q) => { const p = q.get('plugin', 'p1'); return String(p.now).trim() === '4.1' && p.status === 'On hold'; }, '4.1 → 5.0 is a major version.'],
            [15, 'Bronwyn has the task to test it', (q, D) => H.todo(q, /Bronwyn/, D.wd(3), (t, x) => /cart|shop|5\.0/i.test(x)), ''],
            [15, 'The note has the versions and the hold', (q) => { const t = said(q, 'site', 's5', 'note'); return /back/i.test(t) && /2\.4/.test(t) && /7\.3/.test(t) && /hold|cart/i.test(t); }, '']
        ] },
    { id: 4, level: 'Core', title: 'Respond to a site that is down', from: 'Ansel Reyes, Studio lead', skill: 'Incidents',
        brief: () => `Paloma Finch at Verdant Law wrote this morning. Read it, and act fast:\n\n• Set the website’s status to Down.\n• Make a High priority request for Bronwyn, due today: Something is broken. In the details: the error, when it started, and which devices show it.\n• Email Paloma within minutes: we know, who is on it, and when they’ll hear from us again. Don’t guess the cause, and don’t promise a time for the fix.\n• Give me a High priority task for today, so I know.`,
        checks: [
            [15, 'The site is marked Down', (q) => q.get('site', 's4').status === 'Down', ''],
            [35, 'Bronwyn has the request with the facts', (q, D) => req(q, 's4', (r) => r.kind === 'Something is broken' && r.priority === 'High' && r.owner === DEV && r.due === D.today && /503/.test(r.details || '') && /8/.test(r.details) && /phone|computer/i.test(r.details)), 'Error 503, since about 8 this morning, on a phone and on a computer.'],
            [20, 'Paloma knows who is on it, and when the next update comes', (q) => { const t = said(q, 'site', 's4', 'email'); return /bronwyn|developer|team/i.test(t) && /hour|minutes|\bby\b|update/i.test(t); }, ''],
            [15, 'No cause and no promise', (q) => { const t = said(q, 'site', 's4', 'email'); return t.length > 40 && !/(will|should) be (fixed|back(?! (in touch|to you|with))|up\b)|hacked|because (of|the)|probably|your host|fixed (by|in)/i.test(H.claims(t)); }, ''],
            [15, 'Ansel has a High priority task today', (q, D) => H.todo(q, /Ansel/, D.today, (t) => t.priority === 'High' && t.site === 's4'), '']
        ] },
    { id: 5, level: 'Core', title: 'Check what is about to expire', from: 'Ansel Reyes, Studio lead', skill: 'Renewals',
        brief: (D) => `Please check every website for a domain or a certificate that expires in the next 30 days. If a domain lapses, the site and the email stop.\n\n• A domain that renews by itself needs nothing.\n• A domain that doesn’t: email the client to ask for approval, with the date it expires. Give yourself a High priority task on that site, due ${D.long(D.wd(3))}.\n• A certificate: give Bronwyn a High priority task on that site, due ${D.long(D.wd(3))}.\n\nLeave the other sites alone.`,
        checks: [
            [25, 'Tobias was asked to approve the domain renewal', (q) => { const t = said(q, 'site', 's2', 'email'); return /domain/i.test(t) && /renew|expire/i.test(t) && /\d/.test(t); }, 'With the date it expires.'],
            [20, 'You have a task for Harbor & Hearth Inn', (q, D) => H.todo(q, /^Me/, D.wd(3), (t, x) => t.site === 's2' && t.priority === 'High' && /domain|renew/i.test(x)), ''],
            [30, 'Bronwyn has a task for the Mossback Trails certificate', (q, D) => H.todo(q, /Bronwyn/, D.wd(3), (t, x) => t.site === 's3' && t.priority === 'High' && /certificate|ssl/i.test(x)), ''],
            [15, 'The Mossback domain was left alone', (q) => !q.logged('site', 's3', 'email').length && !q.added('task', (t) => t.site === 's3' && /domain/i.test(t.title)).length, 'It renews by itself.', 'g'],
            [10, 'There are only those two tasks', (q) => q.added('task').length === 2, 'Everything else is more than 30 days away.']
        ] },
    { id: 6, level: 'Core', title: 'Handle work outside the plan', from: 'Ansel Reyes, Studio lead', skill: 'Scope and quotes',
        brief: () => `Tobias Wren sent a text about a new page. Read it, with my estimate, and check the hours left in the inn’s plan this month.\n\n• Work out how many of the 3 hours the plan covers, how many are extra, and what the extra time costs.\n• Make a request: New page, status Waiting for approval, 3 hours, assigned to Bronwyn, with the numbers in the details.\n• Email Tobias: it’s a great idea, what the plan covers, what is extra, the price, and that we start after a yes.\n• Don’t start any work or change the plan.`,
        checks: [
            [30, 'The request has the hours and the price', (q) => req(q, 's2', (r) => r.kind === 'New page' && H.is(r.hrs, 3) && H.money(r.details || '', 212.5)), '6 − 5.5 = 0.5 hours left. 3 − 0.5 = 2.5 extra hours × $85 = $212.50'],
            [15, 'It’s Waiting for approval, for Bronwyn', (q) => req(q, 's2', (r) => r.status === 'Waiting for approval' && r.owner === DEV), ''],
            [30, 'Tobias has the price and the extra hours', (q) => { const t = said(q, 'site', 's2', ['email', 'text']) + q.added('request').map((r) => said(q, 'request', r.id, 'email')).join(' '); return H.money(t, 212.5) && /2\.5|two and a half/i.test(t); }, ''],
            [20, 'Tobias was asked for a yes first', (q) => /approv|yes|ok|confirm|go ahead/i.test(said(q, 'site', 's2', ['email', 'text']) + q.added('request').map((r) => said(q, 'request', r.id, 'email')).join(' ')), ''],
            [5, 'The plan wasn’t changed', (q) => q.untouched('site'), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Fix the page problems', from: 'Bronwyn Sato, Developer', skill: 'Accessibility and links',
        brief: () => `The page check for Mossback Trails found three problems. For each one, write the exact fix in “Fix” and set it to Fixed:\n\n• The image: write a description (alt text) that tells a blind visitor what the photo shows. Under 125 characters, and don’t start with “image of”.\n• The broken link: the correct page address.\n• The “click here” link: new link text that says where it goes.\n\nThen add 0.5 hours to the hours used on the website, and email Kit a short summary of the three fixes in plain words.`,
        checks: [
            [25, 'The alt text describes the photo', (q) => { const u = q.get('audit', 'u1'), t = u.fix || ''; return u.status === 'Fixed' && /hiker|people|walker/i.test(t) && /bridge/i.test(t) && t.length <= 125 && !/^\W*(an? )?(image|photo|picture) of/i.test(t); }, 'For example: “Two hikers cross a wooden bridge over a stream.”'],
            [20, 'The broken link has the right address', (q) => { const u = q.get('audit', 'u2'); return u.status === 'Fixed' && /\/trail-map(?!-)/.test(u.fix || ''); }, '/trail-map'],
            [20, 'The new link text says where it goes', (q) => { const u = q.get('audit', 'u3'); return u.status === 'Fixed' && /price|tour/i.test(u.fix || '') && !/click here/i.test(u.fix); }, 'For example: “See tour prices”.'],
            [15, 'The site shows 1.5 hours used', (q) => H.is(q.get('site', 's3').used, 1.5), '1 + 0.5'],
            [20, 'Kit got a summary of all three', (q) => { const t = said(q, 'site', 's3', 'email'); return /photo|image|picture|description/i.test(t) && /link|map/i.test(t) && /tour|price/i.test(t); }, '']
        ] },
    { id: 8, level: 'Advanced', title: 'Send the monthly care report', from: 'Ansel Reyes, Studio lead', skill: 'Client reports',
        brief: (D) => `Please get our care plan numbers together. Verdant Law is Hourly, so leave it out.\n\nGive me a task called “Care report”, due ${D.long(D.wd(1))}, with:\n• total hours in all the care plans\n• total hours used, and what percentage that is (round to a whole number)\n• total visits\n• the client closest to their limit, and how many hours they have left\n\nThen email that client: how many hours are left this month, and what happens if they need more ($85 an hour, always agreed first).`,
        checks: [
            [10, 'Ansel has the task, on time', (q, D) => H.todo(q, /Ansel/, D.wd(1), (t) => /report/i.test(t.title)), (D) => D.long(D.wd(1))],
            [15, '17 hours in the plans', (q) => H.todo(q, /Ansel/, '', (t, x) => /\b17\b/.test(x)), '4 + 6 + 3 + 4'],
            [20, '10.5 hours used, 62%', (q) => H.todo(q, /Ansel/, '', (t, x) => /10\.5/.test(x) && /\b62\b/.test(x)), '2.5 + 5.5 + 1 + 1.5 = 10.5, and 10.5 ÷ 17 = 62%'],
            [20, '10,285 visits', (q) => H.todo(q, /Ansel/, '', (t, x) => H.money(x, 10285)), '1,840 + 5,210 + 960 + 2,275'],
            [10, 'It names Harbor & Hearth Inn', (q) => H.todo(q, /Ansel/, '', (t, x) => /harbor/i.test(x) && /0?\.5|half/i.test(x)), ''],
            [20, 'Tobias knows the hours left and the price of more', (q) => { const t = said(q, 'site', 's2', 'email'); return /0?\.5|half/i.test(t) && /85/.test(t); }, ''],
            [5, 'No website was changed', (q) => q.untouched('site'), '', 'g']
        ] }
];

define({ id: 'site', name: 'SITE CIRCLE', sim: 'Site Circle', niche: 'Website Management', like: 'monday.com', firm: 'Pixel Harbor Studio', icon: 'globe', accent: '#6d28d9', dark: '#2a1250', tint: '#f3edfe',
    intro: 'Look after a studio’s client websites: requests, content changes, safe updates, renewals, outages, extra work and monthly reports.',
    nav: [['home', 'Dashboard', 'home'], ['obj:site', 'Websites', 'globe'], ['board:request', 'Request board', 'layers'], ['obj:request', 'Requests', 'inbox'], ['obj:plugin', 'Plugins', 'refresh'], ['obj:audit', 'Page check', 'search'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['request', 'site', 'task'], order: { site: ['request', 'plugin', 'audit', 'task'], request: ['task'] },
    calendar: [{ obj: 'request', date: 'due', when: (r) => r.status !== 'Done' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'site', date: 'domain', cls: 'soft', title: (r) => `Domain expires: ${r.name}` }, { obj: 'site', date: 'ssl', cls: 'soft', title: (r) => `Certificate expires: ${r.name}` }],
    dash: (q, D) => ({ tiles: [[q.all('site').filter((s) => s.status === 'Live').length, 'Sites live', 'obj:site'], [q.all('request').filter((r) => r.status !== 'Done').length, 'Open requests', 'board:request'], [q.all('plugin').filter((p) => p.status === 'Update waiting').length, 'Updates waiting', 'obj:plugin'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['request', 'Requests by status'], lists: [['Open requests', 'request', q.all('request').filter((r) => r.status !== 'Done').slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Ready for approval', 'email', 'Please check this change', 'Hello [contact],\n\nHere is the change for [page]:\n[text]\n\nPlease reply “yes” and we will put it live.\n\nPixel Harbor Studio'], ['We are on it', 'email', 'We’re looking into it', 'Hello [contact],\n\nThank you for telling us. [Name] is working on it now. I’ll write again by [time], even if it isn’t finished.\n\nPixel Harbor Studio']], acts: {} });
})();
