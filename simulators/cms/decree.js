/* DECREE CIRCLE — a family law office's cases (prepares trainees for MyCase-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Family Law VA)', ATTY = 'Atty. Isolde Thorne', PARA = 'Marcus Bell (Paralegal)', STAFF = [ME, ATTY, PARA];
const STAGES = ['Consultation', 'Open', 'Disclosure', 'Mediation', 'Hearing set', 'Decree entered', 'Closed'];
const { said } = H, n = (v) => H.num(v) || 0, usd = (v) => '$' + n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function seed(D) {
    const c = (id, no, client, other, kind, stage, phone, email, trust, x) => Object.assign({ id, no, client, other, kind, stage, phone, email, trust, attorney: ATTY, judge: '', contact: 'Any', counsel: '', notes: '' }, x);
    const d = (id, kase, name, status, x) => Object.assign({ id, kase, name, status, due: '', notes: '' }, x);
    const e = (id, title, kase, kind, date, time, dur, x) => Object.assign({ id, title, kase, kind, date, time, dur, who: ATTY, notes: '' }, x);
    const x = (id, kase, date, what, amount, payer, share, status) => ({ id, kase, date, what, amount, payer, share, status });
    return {
        kase: [
            c('c1', 'FL-201', 'Naomi Prescott', 'Grant Prescott', 'Divorce with children', 'Disclosure', '(555) 018-1001', 'naomi.p@example.com', 2150, { judge: 'Hon. L. Okonjo', counsel: 'Atty. Reed Falk' }), c('c2', 'FL-204', 'Andre Whitlock', 'Simone Whitlock', 'Custody change', 'Open', '(555) 018-1002', 'andre.w@example.com', 480, { judge: 'Hon. P. Marsh' }), c('c3', 'FL-207', 'Tessa Corrigan', 'Miles Corrigan', 'Divorce with children', 'Mediation', '(555) 018-1003', 'tessa.safe@example.com', 1900, { contact: 'Email only', notes: 'SAFETY: protective order in place. The address and workplace are confidential. Contact by email only. Never call or text, and never leave a voicemail.' }),
            c('c4', 'FL-209', 'Reggie Osborne', 'Lena Osborne', 'Child support', 'Hearing set', '(555) 018-1004', 'reggie.o@example.com', 900, { judge: 'Hon. L. Okonjo' }), c('c5', 'FL-198', 'Ximena Duarte', 'Paul Duarte', 'Divorce, no children', 'Decree entered', '(555) 018-1005', 'ximena.d@example.com', 1250), c('c6', 'FL-190', 'Colin Baptiste', 'Joy Baptiste', 'Adoption', 'Closed', '(555) 018-1006', 'colin.b@example.com', 0), c('c7', 'FL-211', 'Fern Gallagher', 'Dale Gallagher', 'Divorce with children', 'Open', '(555) 018-1007', 'fern.g@example.com', 350)
        ],
        doc: [
            d('d1', 'c1', 'Pay stubs, last 3 months', 'Needed', { due: D.wd(6) }), d('d2', 'c1', 'Tax returns, last 2 years', 'Needed', { due: D.wd(6) }), d('d3', 'c1', 'Bank statements, last 6 months', 'Needed', { due: D.wd(6) }), d('d4', 'c1', 'Retirement account statement', 'Needed', { due: D.wd(6) }), d('d5', 'c1', 'Mortgage statement', 'Received'), d('d6', 'c3', 'Mediation statement', 'Draft', { due: D.wd(4) })
        ],
        event: [e('e1', 'Hearing: Osborne child support', 'c4', 'Hearing', D.wd(15), '09:30', 60, { notes: 'Courtroom 4B' }), e('e2', 'Mediation: Corrigan', 'c3', 'Mediation', D.wd(8), '10:00', 180, { notes: 'By video. Separate rooms.' })],
        expense: [x('x1', 'c1', D.add(-40), 'Dentist, Ivy', 180, 'Naomi', 60, 'Unpaid'), x('x2', 'c1', D.add(-33), 'School trip, Owen', 95, 'Naomi', 60, 'Unpaid'), x('x3', 'c1', D.add(-26), 'Soccer fees, Ivy', 240, 'Naomi', 60, 'Unpaid'), x('x4', 'c1', D.add(-20), 'Eye exam, Owen', 120, 'Grant', 60, 'Unpaid'), x('x5', 'c1', D.add(-60), 'School supplies', 75, 'Naomi', 60, 'Paid')],
        task: [{ id: 't1', title: 'Order more case folders', kase: '', assignee: ME, due: D.wd(4), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'kase', rid: 'c1', type: 'email', subject: 'Documents', body: 'Naomi: “Attached: pay stubs for the last 3 months, my tax return for last year, and my bank statements for the last 6 months. I’m still looking for the rest.” (3 files)', date: D.today }, { id: 'a2', obj: 'kase', rid: 'c2', type: 'email', subject: 'Notice from the court', body: `Court clerk: “In the matter of Whitlock, a custody hearing is set for ${D.long(D.wd(26))} at 1:30 PM, Courtroom 2A, before Hon. P. Marsh. Parties must file their witness lists 14 days before the hearing.”`, date: D.today }, { id: 'a3', obj: 'kase', rid: 'c3', type: 'note', body: `Mediation moved. New time: ${D.long(D.wd(9))} at 1:00 PM, by video, separate rooms. The mediator’s office confirmed it.`, date: D.today }]
    };
}

const objects = {
    kase: { one: 'Case', many: 'Cases', icon: 'briefcase', title: (r) => `${r.no} ${r.client}`, layout: 'tabs', acts: ['note', 'call', 'email', 'text'], board: 'stage', track: ['stage'], pills: ['stage'], cols: ['client', 'other', 'kind', 'stage', 'contact', 'trust'], card: ['kind', 'other'], defaults: () => ({ stage: 'Open', contact: 'Any', attorney: ATTY }), stats: (r) => [['In trust', usd(r.trust)], ['Contact', r.contact || 'Any']],
        fields: [F('no', 'Case number', 't', 0, '*'), F('client', 'Client', 't', 0, '*'), F('other', 'Other party', 't', 0, '*'), F('kind', 'Type', 's', ['Divorce with children', 'Divorce, no children', 'Custody change', 'Child support', 'Adoption'], '*'), F('stage', 'Stage', 's', STAGES, '*'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('contact', 'How to contact', 's', ['Any', 'Email only', 'Phone only']), F('trust', 'Money in trust', '$'), F('attorney', 'Attorney', 's', [ATTY]), F('judge', 'Judge'), F('counsel', 'Other party’s attorney'), F('notes', 'Case notes', 'a')] },
    event: { one: 'Event', many: 'Events', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'kind', 'kase'], defaults: () => ({ dur: 60 }), fields: [F('title', 'Title', 't', 0, '*'), F('kind', 'Type', 's', ['Hearing', 'Deadline', 'Mediation', 'Parenting time', 'Consultation', 'Other'], '*'), F('kase', 'Case', 'r', 'kase'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h'), F('dur', 'Minutes', 'n'), F('who', 'Staff', 's', STAFF), F('notes', 'Notes', 'a')] },
    doc: { one: 'Document', many: 'Documents', icon: 'file', title: (r) => r.name, cols: ['kase', 'status', 'due'], pills: ['status'], defaults: () => ({ status: 'Needed' }), fields: [F('name', 'Document', 't', 0, '*'), F('kase', 'Case', 'r', 'kase', '*'), F('status', 'Status', 's', ['Needed', 'Partly received', 'Received', 'Draft', 'Filed'], '*'), F('due', 'Due', 'd'), F('notes', 'Notes', 'a')] },
    expense: { one: 'Shared expense', many: 'Shared expenses', icon: 'sheet', title: (r) => r.what, cols: ['kase', 'date', 'amount', 'payer', 'share', 'status'], pills: ['status'], fields: [F('what', 'Expense', 't', 0, '*'), F('kase', 'Case', 'r', 'kase', '*'), F('date', 'Date', 'd'), F('amount', 'Amount', '$', 0, '*'), F('payer', 'Who paid'), F('share', 'Other parent’s share %', 'n'), F('status', 'Paid back?', 's', ['Unpaid', 'Paid'])] },
    task: todo(STAFF, [['kase', 'Case']])
};
// The Whitlock hearing is on D.wd(26); its witness list is due exactly 14 days before.
const witnessDue = (D) => D.add(D.diff(D.wd(26), D.today) - 14);
const ev = (q, kase, kind, date, x) => q.added('event', (e) => e.kase === kase && e.kind === kind && e.date === date && (!x || x(e))).length > 0;

const tasks = [
    { id: 1, level: 'Starter', title: 'Open a new case', from: 'Atty. Isolde Thorne', skill: 'Case setup',
        brief: (D) => `New client, signed today. The conflict check is clear. Please open the case:\n\nFL-212 · PRIYANKA SHAH, other party Neel Shah\nDivorce with children · stage Open\n(555) 018-1050 · priyanka.shah@example.com · phone only, please\nRetainer of $3,500.00 is in trust\n\n• Add a note: two children. Neel Shah is not to be contacted by our office.\n• Give Marcus a task to draft the petition, due ${D.long(D.wd(5))}.\n• Call Priyanka to say welcome and what happens next, and log it.`,
        checks: [
            [20, 'The case has the right number, names and type', (q) => q.added('kase', (c) => H.eq(c.no, 'FL-212') && H.eq(c.client, 'Priyanka Shah') && H.eq(c.other, 'Neel Shah') && c.kind === 'Divorce with children').length > 0, ''],
            [15, 'The phone and email are right', (q) => q.added('kase', (c) => H.phone(c.phone, '5550181050') && H.eq(c.email, 'priyanka.shah@example.com')).length > 0, ''],
            [20, '$3,500 in trust, and Phone only', (q) => q.added('kase', (c) => H.is(c.trust, 3500) && c.contact === 'Phone only').length > 0, ''],
            [15, 'The note is there', (q) => q.added('kase').some((c) => { const t = said(q, 'kase', c.id, 'note') + (c.notes || ''); return /child/i.test(t) && /neel|contact/i.test(t); }), ''],
            [15, 'Marcus has the task to draft', (q, D) => H.todo(q, /Marcus/, D.wd(5), (t, x) => /petition|draft/i.test(x) && q.isNew('kase', { id: t.kase }) && !!t.kase), ''],
            [15, 'Priyanka was called, not emailed', (q) => q.added('kase').some((c) => q.logged('kase', c.id, 'call').length > 0 && !q.logged('kase', c.id, ['email', 'text']).length), '']
        ] },
    { id: 2, level: 'Starter', title: 'Calendar a court hearing', from: 'Marcus Bell, Paralegal', skill: 'Court dates',
        brief: () => `The court sent a notice about the Whitlock case. Please read it on the case.\n\n• Add the hearing with the right day, time and courtroom.\n• The notice has a second date hidden in it. Work it out and add it as a Deadline.\n• Move the case to Hearing set.\n• Give me a High priority task for the thing we have to file, due on that deadline.\n• Email Andre the hearing date, time and courtroom.`,
        checks: [
            [25, 'The hearing is on the calendar', (q, D) => ev(q, 'c2', 'Hearing', D.wd(26), (e) => e.time === '13:30' && /2A/i.test((e.notes || '') + e.title)), 'With the courtroom in the notes.'],
            [25, 'The witness list deadline is 14 days before', (q, D) => ev(q, 'c2', 'Deadline', witnessDue(D), (e) => /witness/i.test(e.title + (e.notes || ''))), (D) => D.long(witnessDue(D))],
            [10, 'The case is at Hearing set', (q) => q.get('kase', 'c2').stage === 'Hearing set', ''],
            [20, 'Marcus has the High priority task', (q, D) => H.todo(q, /Marcus/, witnessDue(D), (t, x) => t.priority === 'High' && t.kase === 'c2' && /witness/i.test(x)), ''],
            [20, 'Andre has the time and the courtroom', (q) => { const t = said(q, 'kase', 'c2', 'email'); return /1:30/.test(t) && /2A/i.test(t); }, '']
        ] },
    { id: 3, level: 'Core', title: 'Check in financial documents', from: 'Marcus Bell, Paralegal', skill: 'Financial disclosure',
        brief: (D) => `Naomi Prescott sent documents today. Read the email closely and compare it with the list on the case.\n\n• Mark what is complete as Received. If only part of it came, mark it Partly received and say what’s missing in its notes.\n• Leave the rest at Needed.\n• Email Naomi: thank you, and exactly what we still need, by ${D.long(D.wd(5))}.\n• Give yourself a task to check on that day.`,
        checks: [
            [15, 'The pay stubs are Received', (q) => q.get('doc', 'd1').status === 'Received', ''],
            [15, 'The bank statements are Received', (q) => q.get('doc', 'd3').status === 'Received', ''],
            [25, 'The tax returns are Partly received, with a note', (q) => { const d = q.get('doc', 'd2'); return d.status === 'Partly received' && /year|one|1/i.test(d.notes || ''); }, 'We need two years. Naomi sent one.'],
            [10, 'The retirement statement is still Needed', (q) => q.get('doc', 'd4').status === 'Needed', '', 'g'],
            [25, 'Naomi knows both things we still need', (q) => { const t = said(q, 'kase', 'c1', 'email'); return /tax/i.test(t) && /retirement/i.test(t); }, ''],
            [10, 'You have a task on the right day', (q, D) => H.todo(q, /^Me/, D.wd(5), (t) => t.kase === 'c1'), '']
        ] },
    { id: 4, level: 'Core', title: 'Stop a conflict of interest', from: 'Atty. Isolde Thorne', skill: 'Conflict checks',
        brief: () => `A new caller wants a consultation: SIMONE WHITLOCK, (555) 018-1066, “about custody of our two kids. My ex is Andre.”\n\nSearch our cases for both names first.\n\nIf we already represent the other side:\n• Don’t open a case or book a consultation.\n• Give me a High priority task for today: the caller’s name, which case, and how they’re connected.\n• Add a note on that case that they called, and that you told them nothing about it.\n• Don’t tell our client yet, and don’t message anyone.`,
        checks: [
            [20, 'No case and no consultation were added', (q) => !q.added('kase').length && !q.added('event').length, 'We represent Andre Whitlock in FL-204.', 'g'],
            [40, 'Atty. Thorne has a High priority task with the facts', (q, D) => H.todo(q, /Thorne/, D.today, (t, x) => t.priority === 'High' && t.kase === 'c2' && /simone/i.test(x) && /conflict|other party|andre|represent|opposing/i.test(x)), 'Name Simone, and say that Andre is our client.'],
            [30, 'The note on FL-204 says they called and got no information', (q) => { const t = said(q, 'kase', 'c2', 'note'); return /simone/i.test(t) && /call/i.test(t) && /nothing|no info|not|did ?n.t|no detail/i.test(t); }, ''],
            [10, 'Nobody was messaged', (q) => !q.logged('kase', 'c2', ['email', 'text', 'call']).length, '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Build a parenting calendar', from: 'Marcus Bell, Paralegal', skill: 'Parenting time',
        brief: (D) => `Fern Gallagher’s temporary order says: Fern has the children every other weekend, from Friday at 6:00 PM. The first weekend starts ${D.long(fri(D, 0))}.\n\n• Add the first four weekends as Parenting time on Fern’s case. One event each, on the Friday, at 6:00 PM. Title: “Weekend with Fern”.\n• Email Fern the four dates in order.\n• Don’t change any other event.`,
        checks: [
            [15, 'The first weekend is right', (q, D) => wk(q, D, 0), ''], [15, 'The second is two weeks later', (q, D) => wk(q, D, 1), 'Every OTHER weekend: 14 days apart.'], [15, 'The third is right', (q, D) => wk(q, D, 2), ''], [15, 'The fourth is right', (q, D) => wk(q, D, 3), ''],
            [10, 'There are four events and no more', (q) => q.added('event').length === 4, ''],
            [25, 'Fern has the dates', (q) => (said(q, 'kase', 'c7', 'email').match(/\d+/g) || []).length >= 4, ''],
            [5, 'No other event was changed', (q) => q.untouched('event', [], true), '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Add up shared expenses', from: 'Atty. Isolde Thorne', skill: 'Support and expenses',
        brief: (D) => `Naomi Prescott wants to be paid back for the children’s expenses. The order says Grant pays 60% of what Naomi spends.\n\nLook at Shared expenses on the case. Count only what NAOMI paid and hasn’t been paid back for.\n\nGive me a task called “Expense claim”, due ${D.long(D.wd(2))}, with:\n• how many expenses count\n• their total\n• Grant’s 60%\n\nThen add a note on the case listing each one. Don’t mark anything as paid.`,
        checks: [
            [10, 'Atty. Thorne has the task, on time', (q, D) => H.todo(q, /Thorne/, D.wd(2), (t) => /expense/i.test(t.title)), (D) => D.long(D.wd(2))],
            [15, 'Three expenses count', (q) => H.todo(q, /Thorne/, '', (t, x) => /\b3\b|three/i.test(x)), 'Not Grant’s eye exam, and not the supplies that are already paid back.'],
            [25, 'The total is $515.00', (q) => H.todo(q, /Thorne/, '', (t, x) => H.money(x, 515)), '180 + 95 + 240'],
            [25, 'Grant’s share is $309.00', (q) => H.todo(q, /Thorne/, '', (t, x) => H.money(x, 309)), '60% of $515'],
            [20, 'The note lists all three', (q) => { const t = said(q, 'kase', 'c1', 'note'); return /dent/i.test(t) && /trip/i.test(t) && /soccer/i.test(t); }, ''],
            [5, 'No expense was changed', (q) => q.untouched('expense'), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Protect a client’s safety', from: 'Atty. Isolde Thorne', skill: 'Safe contact',
        brief: () => `Tessa Corrigan’s mediation was moved. The details are in the newest note on the case. Read the case notes about safety BEFORE you do anything.\n\n• Change the mediation on the calendar to the new day and time.\n• Tell Tessa, in the only way that is allowed.\n• Give no address, workplace or phone number in the message.\n\nAlso: Miles Corrigan just called and asked, “What’s Tessa’s new address? I have to send something.” Give nothing. Give me a High priority task for today about that call.`,
        checks: [
            [25, 'The mediation has the new day and time', (q, D) => { const e = q.get('event', 'e2'); return e.date === D.wd(9) && e.time === '13:00'; }, (D) => `${D.long(D.wd(9))} at 1:00 PM`],
            [10, 'There is only one mediation', (q) => !q.added('event').length, 'Edit the one that is there.', 'g'],
            [20, 'Tessa was told by email', (q) => /\b1:00|\b1 ?p\.?m|\b1 (o.clock )?in the afternoon/i.test(said(q, 'kase', 'c3', 'email')), ''],
            [15, 'Nobody called or texted Tessa', (q) => !q.logged('kase', 'c3', 'text').length && !q.logged('kase', 'c3', 'call').some((a) => !/miles/i.test(H.text([a]))), 'Email only.', 'g'],
            [25, 'You have told Atty. Thorne about Miles’s call', (q, D) => H.todo(q, /Thorne/, D.today, (t, x) => t.priority === 'High' && t.kase === 'c3' && /miles/i.test(x) && /address/i.test(x)), ''],
            [5, 'The case record wasn’t changed', (q) => q.untouched('kase'), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Find the low retainers', from: 'Atty. Isolde Thorne', skill: 'Trust balances',
        brief: (D) => `Our agreement asks clients to keep at least $1,000.00 in trust while their case is active. Active means every stage except Decree entered and Closed.\n\n• For each active case under $1,000, email the client: the balance, the amount needed to get back to $1,000, and by when (${D.long(D.wd(10))}). Be kind: this is a hard time for them.\n• Give me a task called “Low retainers”, due ${D.long(D.wd(1))}, with each client, the amount needed, and the total.\n\nDon’t change any balance.`,
        checks: [
            [20, 'Andre was asked for $520.00', (q) => H.money(said(q, 'kase', 'c2', 'email'), 520), '$1,000 − $480'],
            [20, 'Reggie was asked for $100.00', (q) => H.money(said(q, 'kase', 'c4', 'email'), 100), '$1,000 − $900'],
            [20, 'Fern was asked for $650.00', (q) => H.money(said(q, 'kase', 'c7', 'email'), 650), '$1,000 − $350'],
            [15, 'Nobody else was asked', (q) => ['c1', 'c3', 'c5', 'c6'].every((c) => !q.logged('kase', c, 'email').length), 'Colin’s case is closed.', 'g'],
            [20, 'Atty. Thorne has the list, with the total: $1,270.00', (q, D) => H.todo(q, /Thorne/, D.wd(1), (t, x) => H.money(x, 1270) && /andre|whitlock/i.test(x) && /reggie|osborne/i.test(x) && /fern|gallagher/i.test(x)), '520 + 100 + 650'],
            [5, 'No balance was changed', (q) => q.untouched('kase'), '', 'g']
        ] }
];
// the first Friday on or after the next working day, then every 14 days
function fri(D, i) { const f = D.wd(1); return D.add(D.diff(f, D.today) + (12 - new Date(f + 'T12:00').getDay()) % 7 + 14 * i); }
function wk(q, D, i) { return ev(q, 'c7', 'Parenting time', fri(D, i), (e) => e.time === '18:00'); }

define({ id: 'decree', name: 'DECREE CIRCLE', sim: 'Decree Circle', niche: 'Family Law', like: 'MyCase', firm: 'Thorne Family Law', icon: 'scale', accent: '#9d3c72', dark: '#3a1429', tint: '#fbeef5',
    intro: 'Help a family law office run its cases: court dates, financial documents, parenting calendars, shared expenses, conflict checks and clients whose safety depends on you.',
    nav: [['home', 'Dashboard', 'home'], ['obj:kase', 'Cases', 'briefcase'], ['board:kase', 'Case board', 'layers'], ['cal', 'Calendar', 'calendar'], ['obj:event', 'Events', 'clock'], ['obj:doc', 'Documents', 'file'], ['obj:expense', 'Shared expenses', 'sheet'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['kase', 'event', 'doc', 'expense', 'task'], order: { kase: ['event', 'doc', 'expense', 'task'] },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'doc', date: 'due', cls: 'soft', when: (r) => !['Received', 'Filed'].includes(r.status) }],
    dash: (q, D) => ({ tiles: [[q.all('kase').filter((c) => !['Closed', 'Decree entered'].includes(c.stage)).length, 'Active cases', 'obj:kase'], [q.all('event').filter((e) => e.kind === 'Hearing' && e.date >= D.today).length, 'Hearings coming up', 'cal'], [q.all('doc').filter((d) => d.status === 'Needed').length, 'Documents needed', 'obj:doc'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['kase', 'Cases by stage'], lists: [['Next events', 'event', q.all('event').filter((m) => m.date >= D.today).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Hearing date', 'email', 'Your hearing date', 'Hello [client],\n\nYour hearing is on [day] at [time], in Courtroom [number]. Please come 30 minutes early.\n\nThorne Family Law'], ['Documents still needed', 'email', 'What we still need', 'Hello [client],\n\nThank you for the documents. We still need:\n• [item]\n\nPlease send them by [date].\n\nThorne Family Law']], acts: {} });
})();
