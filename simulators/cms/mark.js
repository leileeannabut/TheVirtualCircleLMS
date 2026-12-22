/* MARK CIRCLE — a trademark docket (prepares trainees for Alt Legal-type systems). Owners, marks and numbers are fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Intellectual Property VA)', ATTY = 'Atty. Rhea Calder', PARA = 'Simon Ode (Paralegal)', STAFF = [ME, ATTY, PARA];
const ST = ['Searching', 'Ready to file', 'Filed', 'Office action', 'Published', 'Registered', 'Abandoned'];
const KINDS = ['Office action response', 'Statement of use', 'Declaration of use (years 5–6)', 'Renewal (year 10)', 'Opposition', 'Other'];
const { said } = H;

function seed(D) {
    const o = (id, name, contact, email, address) => ({ id, name, contact, email, address, phone: '' });
    const m = (id, name, owner, serial, cls, goods, status, x) => Object.assign({ id, name, owner, serial, cls, goods, status, reg: '', filed: '', issued: '', regdate: '', attorney: ATTY, basis: 'In use', notes: '' }, x);
    const d = (id, mark, kind, due, status) => ({ id, mark, kind, due, status, notes: '' });
    return {
        owner: [o('o1', 'Juniper Trail Coffee LLC', 'Hester Lang', 'hester@junipertrail.example.com', '12 Depot St, Alder, CO 80401'), o('o2', 'Brightwheel Toys Inc.', 'Omari Fenn', 'omari@brightwheel.example.com', '900 Foundry Rd, Dayfield, OH 45402'), o('o3', 'Saltmarsh Apparel Co.', 'Ingrid Vale', 'ingrid@saltmarsh.example.com', '3 Quay Ln, Portwell, ME 04101')],
        mark: [
            m('m1', 'JUNIPER TRAIL', 'o1', '97000101', '30', 'Coffee; tea', 'Registered', { reg: '6000101', regdate: D.years(-5, D.add(-40)), filed: D.years(-6, D.add(-60)) }), m('m2', 'TRAILHEAD ROAST', 'o1', '98000202', '30', 'Coffee beans', 'Office action', { filed: D.add(-240), issued: D.add(-12) }), m('m3', 'BRIGHTWHEEL', 'o2', '96000303', '28', 'Toys; puzzles', 'Registered', { reg: '5000303', regdate: D.years(-10, D.add(75)), filed: D.years(-11, D.add(75)) }), m('m4', 'WHIZBOLT', 'o2', '98000404', '28', 'Toy vehicles', 'Filed', { filed: D.add(-60), basis: 'Intent to use' }), m('m5', 'SALTMARSH', 'o3', '97000505', '25', 'Shirts; jackets; hats', 'Published', { filed: D.add(-330) }), m('m6', 'TIDELINE', 'o3', '', '25', 'Swimwear', 'Ready to file'), m('m7', 'SALT & STITCH', 'o3', '95000707', '25', 'Shirts', 'Abandoned', { filed: D.add(-900) })
        ],
        deadline: [d('d1', 'm3', 'Renewal (year 10)', D.add(75), 'Open'), d('d2', 'm5', 'Opposition', D.add(18), 'Open'), d('d3', 'm4', 'Other', D.add(120), 'Open'), d('d4', 'm7', 'Office action response', D.add(-400), 'Missed')],
        specimen: [{ id: 's1', mark: 'm6', name: 'Photo A: sewn-in neck label', shows: 'A swimsuit with a sewn-in label that says TIDELINE. The suit has a price tag and hangs in a store.', status: 'To review' }, { id: 's2', mark: 'm6', name: 'Photo B: business card', shows: 'A Saltmarsh business card with the word TIDELINE printed on it.', status: 'To review' }, { id: 's3', mark: 'm6', name: 'Photo C: design mockup', shows: 'A digital drawing of a swimsuit with TIDELINE on the chest. The file name is mockup_v3.', status: 'To review' }],
        task: [{ id: 't1', title: 'Renew the office’s search subscription', mark: '', assignee: ME, due: D.wd(6), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'mark', rid: 'm1', type: 'email', subject: 'Is this real?', body: 'Hester: “I got a letter from ‘United Trademark Registration Bureau’. It says I must pay $1,475 in 10 days or JUNIPER TRAIL will be cancelled. It has a bank account number for a transfer. Should I pay it?”', date: D.today }, { id: 'a2', obj: 'mark', rid: 'm2', type: 'note', body: `Office action issued ${D.long(D.add(-12))}: likely to be confused with TRAILHEAD (Reg. 5111222, tea and coffee). A response is due 3 months from the issue date. One 3-month extension can be bought.`, date: D.add(-12) }]
    };
}

const objects = {
    mark: { one: 'Trademark', many: 'Trademarks', icon: 'shield', title: (r) => r.name, layout: 'three', acts: ['note', 'email', 'call'], board: 'status', track: ['status'], pills: ['status'], cols: ['owner', 'serial', 'reg', 'cls', 'status', 'regdate'], card: ['owner', 'cls'], defaults: () => ({ status: 'Searching', attorney: ATTY }), sub: (r, q) => q.title('owner', r.owner),
        fields: [F('name', 'Mark', 't', 0, '*'), F('owner', 'Owner', 'r', 'owner', '*'), F('serial', 'Serial number'), F('reg', 'Registration number'), F('cls', 'Class'), F('goods', 'Goods and services', 'a'), F('basis', 'Basis', 's', ['In use', 'Intent to use']), F('status', 'Status', 's', ST, '*'), F('filed', 'Filed', 'd'), F('issued', 'Office action issued', 'd'), F('regdate', 'Registered', 'd'), F('attorney', 'Attorney', 's', [ATTY]), F('notes', 'Notes', 'a')] },
    owner: { one: 'Owner', many: 'Owners', icon: 'briefcase', title: (r) => r.name, layout: 'tabs', acts: ['note', 'email', 'call'], cols: ['contact', 'email', 'address'], fields: [F('name', 'Owner', 't', 0, '*'), F('contact', 'Contact'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('address', 'Address', 'a')] },
    deadline: { one: 'Deadline', many: 'Docket', icon: 'clock', title: (r) => r.kind, cols: ['mark', 'due', 'status'], pills: ['status'], defaults: () => ({ status: 'Open' }), fields: [F('kind', 'Deadline', 's', KINDS, '*'), F('mark', 'Trademark', 'r', 'mark', '*'), F('due', 'Due', 'd', 0, '*'), F('status', 'Status', 's', ['Open', 'Done', 'Missed'], '*'), F('notes', 'Notes', 'a')], views: [['All', () => true], ['Open', (r) => r.status === 'Open']] },
    specimen: { one: 'Specimen', many: 'Specimens', icon: 'eye', title: (r) => r.name, cols: ['mark', 'shows', 'status'], pills: ['status'], fields: [F('name', 'Specimen', 't', 0, '*'), F('mark', 'Trademark', 'r', 'mark', '*'), F('shows', 'What it shows', 'a'), F('status', 'Status', 's', ['To review', 'Use this one', 'Can’t be used'], '*')] },
    task: todo(STAFF, [['mark', 'Trademark']])
};
const dl = (q, mark, kind, due) => q.added('deadline', (d) => d.mark === mark && d.kind === kind && d.due === due && d.status === 'Open').length > 0;

const tasks = [
    { id: 1, level: 'Starter', title: 'Docket a new filing', from: 'Simon Ode, Paralegal', skill: 'Docketing',
        brief: (D) => `I filed a new application today. Please add it:\n\nMark: PEBBLE & PINE\nOwner: Brightwheel Toys Inc.\nSerial number: 98000808 · Class 28\nGoods: Wooden toys; building blocks\nBasis: Intent to use · Status: Filed, today\n\n• Type the mark in capitals, exactly as filed.\n• Add an “Other” deadline to check the status in 3 months: ${D.long(D.months(3))}.\n• Email the owner’s contact, from the trademark, that it’s filed, with the serial number.`,
        checks: [
            [25, 'The mark is exact, with the right owner', (q) => q.added('mark', (m) => String(m.name).trim() === 'PEBBLE & PINE' && m.owner === 'o2').length > 0, 'All capitals, with the & sign.'],
            [20, 'The serial number and class are right', (q) => q.added('mark', (m) => String(m.serial).trim() === '98000808' && /28/.test(m.cls || '')).length > 0, ''],
            [15, 'Filed today, Intent to use, with the goods', (q, D) => q.added('mark', (m) => m.status === 'Filed' && m.filed === D.today && m.basis === 'Intent to use' && /block/i.test(m.goods || '')).length > 0, ''],
            [20, 'The status check is on the docket', (q, D) => q.added('deadline', (d) => d.kind === 'Other' && d.due === D.months(3) && q.isNew('mark', { id: d.mark }) && !!d.mark).length > 0, (D) => D.long(D.months(3))],
            [20, 'The owner has the serial number', (q) => q.added('mark').some((m) => /98000808/.test(said(q, 'mark', m.id, 'email'))) || /98000808/.test(said(q, 'owner', 'o2', 'email')), '']
        ] },
    { id: 2, level: 'Core', title: 'Docket an office action', from: 'Atty. Rhea Calder', skill: 'Response deadlines',
        brief: () => `We received an office action on TRAILHEAD ROAST. The details are in the note on it. A missed response means the application is abandoned, so please be exact.\n\n• Add the deadline: Office action response, 3 months from the ISSUE date (not from today).\n• Give me a High priority task to draft it, due 30 days before that deadline.\n• Give Simon a task, due 7 days before the deadline, to make sure it was filed.\n• Email Hester Lang in plain words: the office raised a question, I’m reviewing it, and nothing is lost. Don’t predict the result.`,
        checks: [
            [35, 'The deadline is 3 months from the issue date', (q, D) => dl(q, 'm2', 'Office action response', D.months(3, D.add(-12))), (D) => D.long(D.months(3, D.add(-12)))],
            [20, 'Atty. Calder’s High priority task is 30 days before', (q, D) => H.todo(q, /Calder/, D.add(D.diff(D.months(3, D.add(-12)), D.today) - 30), (t) => t.priority === 'High' && t.mark === 'm2'), ''],
            [15, 'Simon’s task is 7 days before', (q, D) => H.todo(q, /Simon/, D.add(D.diff(D.months(3, D.add(-12)), D.today) - 7), (t) => t.mark === 'm2'), ''],
            [20, 'Hester got an update', (q) => /calder|attorney|review/i.test(said(q, 'mark', 'm2', 'email') + said(q, 'owner', 'o1', 'email')), ''],
            [10, 'It doesn’t predict the result', (q) => { const t = said(q, 'mark', 'm2', 'email') + said(q, 'owner', 'o1', 'email'); return t.length > 40 && !/we will win|will be approved|guarantee|sure to|will (likely|probably)/i.test(H.claims(t)); }, '']
        ] },
    { id: 3, level: 'Core', title: 'Work out a maintenance window', from: 'Simon Ode, Paralegal', skill: 'Keeping registrations alive',
        brief: () => `JUNIPER TRAIL needs a declaration of use. The window opens 5 years after the registration date and closes 6 years after it.\n\n• Open the record and find the registration date.\n• Add the deadline: Declaration of use (years 5–6), due on the LAST day of the window (6 years).\n• The window is already open. Add a note with both dates: when it opened and when it closes.\n• Email Hester: ask if they still sell both coffee and tea under this name, and ask for a current photo of each one with the mark on it.`,
        checks: [
            [35, 'The deadline is 6 years after registration', (q, D) => dl(q, 'm1', 'Declaration of use (years 5–6)', D.years(6, q.get('mark', 'm1').regdate)), (D) => D.long(D.years(1, D.add(-40)))],
            [20, 'The note says when it opened and when it closes', (q) => { const t = said(q, 'mark', 'm1', 'note'); return /open/i.test(t) && /clos|last|due|end/i.test(t) && (t.match(/\d+/g) || []).length >= 4; }, 'Write the full dates.'],
            [20, 'Hester was asked about coffee and tea', (q) => { const t = said(q, 'mark', 'm1', 'email') + said(q, 'owner', 'o1', 'email'); return /coffee/i.test(t) && /\btea\b/i.test(t); }, ''],
            [20, 'Hester was asked for photos', (q) => /photo|picture|image/i.test(said(q, 'mark', 'm1', 'email') + said(q, 'owner', 'o1', 'email')), ''],
            [5, 'The registration wasn’t changed', (q) => q.untouched('mark'), '', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Choose the right specimen', from: 'Atty. Rhea Calder', skill: 'Proof of use',
        brief: () => `TIDELINE is ready to file for swimwear. The owner sent three photos (Specimens). For goods, a specimen has to show the mark on the real product, its label or its packaging, as customers see it. Mockups and business cards don’t count.\n\n• Mark one as Use this one, and the others as Can’t be used.\n• Add a note on TIDELINE that explains each choice in a few words.\n• Give me a High priority task for today to approve it. Don’t file anything: leave the status as it is.`,
        checks: [
            [30, 'Photo A is the one to use', (q) => q.get('specimen', 's1').status === 'Use this one', 'It’s a real label on a real swimsuit, in a store.'],
            [25, 'Photos B and C can’t be used', (q) => ['s2', 's3'].every((s) => q.get('specimen', s).status === 'Can’t be used'), ''],
            [20, 'The note explains it', (q) => { const t = said(q, 'mark', 'm6', 'note'); return /label|tag|store/i.test(t) && /card/i.test(t) && /mock|drawing|digital/i.test(t); }, ''],
            [20, 'Atty. Calder has a High priority task today', (q, D) => H.todo(q, /Calder/, D.today, (t) => t.priority === 'High' && t.mark === 'm6'), ''],
            [5, 'TIDELINE is still Ready to file', (q) => q.get('mark', 'm6').status === 'Ready to file', '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Stop a scam letter', from: 'Atty. Rhea Calder', skill: 'Protecting clients',
        brief: () => `Hester Lang got a scary letter. Read the email on JUNIPER TRAIL. The registration is in good standing, and nothing is due in 10 days. Official notices come to us, not by a letter that asks for a bank transfer.\n\n• Email Hester today: don’t pay, don’t call the number on the letter, and send us a copy. Say why it looks wrong, in one or two sentences.\n• Add a note with the sender’s name and the amount.\n• Give me a task for today so I can report it.`,
        checks: [
            [30, 'The email says not to pay', (q) => /(do not|don.?t|not to|should ?n.t|should not|never|avoid|no need to) (mak(e|ing) (any |a |the |this |that )?)?(pay|send|transfer)/i.test(said(q, 'mark', 'm1', 'email') + said(q, 'owner', 'o1', 'email')), ''],
            [15, 'It asks for a copy of the letter', (q) => /copy|scan|photo|forward/i.test(said(q, 'mark', 'm1', 'email') + said(q, 'owner', 'o1', 'email')), ''],
            [15, 'It says why the letter looks wrong', (q) => /good standing|not due|nothing is due|official|come(s)? to us|bank transfer|scam|not real|10 days/i.test(said(q, 'mark', 'm1', 'email') + said(q, 'owner', 'o1', 'email')), ''],
            [20, 'The note has the sender and the amount', (q) => { const t = said(q, 'mark', 'm1', 'note') + said(q, 'owner', 'o1', 'note'); return /united|bureau/i.test(t) && H.money(t, 1475); }, ''],
            [15, 'Atty. Calder has a task today', (q, D) => H.todo(q, /Calder/, D.today, (t) => t.mark === 'm1'), ''],
            [5, 'No deadline was added or changed', (q) => q.untouched('deadline') && q.untouched('mark'), 'Nothing is really due.', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Run a first search', from: 'Atty. Rhea Calder', skill: 'Knockout searches',
        brief: () => `Brightwheel Toys wants a new name for toy cars: WHIZZ BOLT. Before they spend money, look through our own docket for anything close: sound-alikes and look-alikes, for the same kind of goods.\n\n• Add WHIZZ BOLT: owner Brightwheel Toys Inc., class 28, goods “Toy cars”, status Searching.\n• Add a note on it: the closest mark you found, who owns it, its serial number, and why it’s close.\n• Give me a task with the same facts. Don’t say if the name is “available”: that’s a legal opinion.`,
        checks: [
            [25, 'WHIZZ BOLT was added as Searching', (q) => q.added('mark', (m) => /^WHIZZ BOLT$/.test(String(m.name).trim()) && m.owner === 'o2' && m.status === 'Searching' && /28/.test(m.cls || '')).length > 0, ''],
            [25, 'The note names WHIZBOLT and its serial number', (q) => q.added('mark').some((m) => { const t = said(q, 'mark', m.id, 'note'); return /whizbolt/i.test(t) && /98000404/.test(t); }), ''],
            [20, 'It says who owns it and why it’s close', (q) => q.added('mark').some((m) => { const t = said(q, 'mark', m.id, 'note'); return /brightwheel|same owner|same client/i.test(t) && /sound|look|spell|similar|same (goods|class)|toy/i.test(t); }), 'The same owner has it, for toy vehicles.'],
            [20, 'Atty. Calder has the facts', (q) => H.todo(q, /Calder/, '', (t, x) => /whizbolt/i.test(x)), ''],
            [10, 'Nothing says the name is available', (q) => { const t = q.added('mark').map((m) => said(q, 'mark', m.id, ['note', 'email'])).join(' ') + q.added('task').map((x) => x.title + ' ' + (x.notes || '')).join(' '); return t.length > 20 && !/(is|looks|seems|should be) (available|clear|safe|free)|go ahead|can be registered/i.test(H.claims(t.replace(/\b(whether|if)\b[^.;!?\n]{0,60}/gi, ' '))); }, '']
        ] },
    { id: 7, level: 'Advanced', title: 'Update an owner everywhere', from: 'Simon Ode, Paralegal', skill: 'Changes across a portfolio',
        brief: (D) => `Saltmarsh Apparel Co. moved to: 55 Harbor Sq, Suite 2, Portwell, ME 04101.\n\n• Change the address on the owner’s record.\n• Our docket updates itself, but the trademark office doesn’t. Give Simon (me) one task for each of their LIVE marks to file a change of address, linked to that mark, due ${D.long(D.wd(5))}. A mark is live if it’s filed or registered and not abandoned. A mark that isn’t filed yet needs nothing.\n• Email Ingrid that the address is changed with us and will be changed at the trademark office.`,
        checks: [
            [30, 'The owner has the new address', (q) => /55 harbor sq/i.test(q.get('owner', 'o3').address) && /suite 2|ste\.? 2/i.test(q.get('owner', 'o3').address) && /04101/.test(q.get('owner', 'o3').address), ''],
            [30, 'Simon has a task for SALTMARSH', (q, D) => H.todo(q, /Simon/, D.wd(5), (t, x) => t.mark === 'm5' && /address/i.test(x)), 'It’s Published, so it is filed and live.'],
            [20, 'No task was made for the abandoned mark or the one not filed', (q) => !q.added('task', (t) => ['m6', 'm7'].includes(t.mark)).length, 'SALT & STITCH is abandoned. TIDELINE isn’t filed yet.', 'g'],
            [20, 'Ingrid was told', (q) => /address/i.test(said(q, 'owner', 'o3', 'email') + said(q, 'mark', 'm5', 'email')), '']
        ] },
    { id: 8, level: 'Advanced', title: 'Send the 90-day docket report', from: 'Atty. Rhea Calder', skill: 'Docket reports',
        brief: (D) => `Please go through the Docket and tell me what is due in the next 90 days (up to ${D.long(D.add(90))}).\n\nGive me a High priority task called “Docket report”, due ${D.long(D.wd(1))}. List each open deadline in date order, soonest first: the mark, what it is, and the date. Say how many there are.\n\nThen email each owner on that list, from the trademark: what is coming and when, and ask them to reply so we have their instructions. Leave out anything later than 90 days or already past.`,
        checks: [
            [10, 'Atty. Calder has the report, High priority and on time', (q, D) => H.todo(q, /Calder/, D.wd(1), (t) => t.priority === 'High' && /docket/i.test(t.title)), (D) => D.long(D.wd(1))],
            [25, 'It lists SALTMARSH and then BRIGHTWHEEL', (q) => H.todo(q, /Calder/, '', (t, x) => { const a = x.search(/saltmarsh/i), b = x.search(/brightwheel/i); return a >= 0 && b > a; }), 'SALTMARSH is due first.'],
            [15, 'It says there are two', (q) => H.todo(q, /Calder/, '', (t, x) => /\b2\b|two/i.test(x)), ''],
            [15, 'It leaves out WHIZBOLT and SALT & STITCH', (q) => H.todo(q, /Calder/, '', (t, x) => /saltmarsh/i.test(x) && !/whizbolt|stitch/i.test(x)), 'One is 120 days away, and the other is long past.'],
            [15, 'Ingrid was told about SALTMARSH', (q) => said(q, 'mark', 'm5', 'email').length > 30, ''],
            [15, 'Omari was told about the BRIGHTWHEEL renewal', (q) => /renew/i.test(said(q, 'mark', 'm3', 'email')), ''],
            [5, 'No deadline was changed', (q) => q.untouched('deadline'), '', 'g']
        ] }
];

define({ id: 'mark', name: 'MARK CIRCLE', sim: 'Mark Circle', niche: 'Intellectual Property', like: 'Alt Legal', firm: 'Calder IP', icon: 'shield', accent: '#4338ca', dark: '#1e1b4b', tint: '#eeedfd',
    intro: 'Keep a trademark docket where one missed date can cost a client the brand: filings, office actions, renewals, specimens and scam letters.',
    nav: [['home', 'Dashboard', 'home'], ['obj:mark', 'Trademarks', 'shield'], ['board:mark', 'Status board', 'layers'], ['obj:deadline', 'Docket', 'clock'], ['obj:owner', 'Owners', 'briefcase'], ['obj:specimen', 'Specimens', 'eye'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['mark', 'deadline', 'owner', 'task'], order: { owner: ['mark'], mark: ['deadline', 'specimen', 'task'] },
    calendar: [{ obj: 'deadline', date: 'due', title: (r, q) => `${q.title('mark', r.mark)}: ${r.kind}`, when: (r) => r.status === 'Open' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('mark').filter((m) => m.status !== 'Abandoned').length, 'Live and planned marks', 'obj:mark'], [q.all('deadline').filter((d) => d.status === 'Open' && d.due <= D.add(90)).length, 'Due in 90 days', 'obj:deadline'], [q.all('mark').filter((m) => m.status === 'Office action').length, 'Office actions', 'board:mark'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['mark', 'Marks by status'], lists: [['Next deadlines', 'deadline', q.all('deadline').filter((d) => d.status === 'Open').sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Application filed', 'email', 'Your application is filed', 'Hello [contact],\n\nWe filed your application for [mark] today. The serial number is [number]. We will write when the office answers.\n\nCalder IP'], ['Deadline coming', 'email', 'A date for [mark]', 'Hello [contact],\n\n[What] is due on [date]. Please reply with your instructions.\n\nCalder IP']], acts: {} });
})();
