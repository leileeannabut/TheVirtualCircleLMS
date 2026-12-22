/* MATTER CIRCLE — law practice management (prepares trainees for Clio Manage-type systems). Every person and case is fictional. */
(function () {
const { define, F, H } = CMSCore;
const ATTY = ['Atty. Simone Calder', 'Atty. Isaac Rowe'], STAFF = ['Me (VA)', 'Beth Lowry (Office manager)', ...ATTY];
const FOLDERS = ['Unsorted', 'Pleadings', 'Discovery', 'Correspondence', 'Court notices', 'Client documents', 'Billing'];
const RATE = { [ATTY[0]]: 325, [ATTY[1]]: 280, 'Me (VA)': 95, 'Beth Lowry (Office manager)': 95 };
const usd = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const worth = (t) => t.type === 'Expense' ? H.num(t.amount) || 0 : Math.round((H.num(t.hours) || 0) * (H.num(t.rate) || 0) * 100) / 100;
const balance = (q, m) => Math.round(q.all('trust').filter((t) => t.matter === m).reduce((n, t) => n + (t.type === 'Deposit' ? 1 : -1) * (H.num(t.amount) || 0), 0) * 100) / 100;
const unbilled = (q, m) => q.all('time').filter((t) => t.matter === m && !t.bill && t.billable !== 'No');
const owed = (b) => Math.round(((H.num(b.amount) || 0) - (H.num(b.paid) || 0)) * 100) / 100;

function seed(D) {
    const c = (id, name, kind, phone, email, address) => ({ id, name, kind, phone, email, address });
    const m = (id, no, name, client, area, attorney, status, x) => Object.assign({ id, no, name, client, area, attorney, status, billing: 'Hourly', opened: D.add(-120), closed: '', court: '', caseno: '', opposing: '' }, x);
    const t = (id, matter, date, user, hours, desc, x) => Object.assign({ id, type: 'Time', matter, date, user, hours, rate: RATE[user], amount: '', desc, billable: 'Yes', bill: '' }, x);
    return {
        contact: [
            c('c1', 'Ashdown Bakery LLC', 'Company', '(555) 010-6101', 'office@ashdownbakery.example.com', '14 Mill St, Kingsport, OH 43085'), c('c2', 'Vivian Cho (Estate)', 'Person', '(555) 010-6102', 'peter.cho@example.com', '90 Lake Rd, Kingsport, OH 43085'),
            c('c3', 'Elena Torres', 'Person', '(555) 010-6103', 'elena.torres@example.com', '5 Fern Ct, Kingsport, OH 43081'), c('c4', 'Elias Torres', 'Person', '(555) 010-6104', 'elias.torres@example.com', '811 Pine Ave, Westbrook, OH 43088'),
            c('c5', 'Novak Design LLC', 'Company', '(555) 010-6105', 'mira@novakdesign.example.com', '33 Union Sq, Kingsport, OH 43085'), c('c6', 'Ramon Reyes', 'Person', '(555) 010-6106', 'ramon.reyes@example.com', '76 Depot St, Kingsport, OH 43081'),
            c('c7', 'Judith Hartwell', 'Person', '(555) 010-6107', 'judith.hartwell@example.com', '2 Garden Way, Westbrook, OH 43088'), c('c8', 'Sandoval Roofing, Inc.', 'Company', '(555) 010-6108', 'ap@sandovalroofing.example.com', '640 Trade Dr, Kingsport, OH 43085'),
            c('c9', 'Pellman Supply Co.', 'Company', '(555) 010-6109', 'legal@pellman.example.com', '1 Commerce Pkwy, Dayton, OH 45402'), c('c10', 'Atty. Gwen Farrow', 'Person', '(555) 010-6110', 'gfarrow@farrowlaw.example.com', '200 Main St, Dayton, OH 45402'),
            c('c11', 'Millgate Properties', 'Company', '(555) 010-6111', 'claims@millgate.example.com', '88 Tower Rd, Kingsport, OH 43085'), c('c12', 'Omar Haddad', 'Person', '(555) 010-6112', 'omar.haddad@example.com', '17 Quarry Ln, Westbrook, OH 43088')
        ],
        matter: [
            m('m1', '00101', 'Ashdown Bakery v. Pellman Supply', 'c1', 'Commercial Litigation', ATTY[0], 'Open', { court: 'Franklin County Court of Common Pleas', caseno: '26-CV-004417', opposing: 'Atty. Gwen Farrow for Pellman Supply' }),
            m('m2', '00102', 'Estate of Vivian Cho', 'c2', 'Probate', ATTY[1], 'Open', { court: 'Kingsport Probate Court', caseno: '26-PR-00912' }),
            m('m3', '00103', 'Elena Torres – commercial lease review', 'c3', 'Real Estate', ATTY[1], 'Open'),
            m('m4', '00104', 'Elias Torres v. Millgate Properties', 'c4', 'Civil Litigation', ATTY[0], 'Open', { court: 'Franklin County Court of Common Pleas', caseno: '26-CV-005120', opposing: 'Millgate Properties' }),
            m('m5', '00105', 'Novak Design – vendor agreements', 'c5', 'Business', ATTY[1], 'Open', { opened: D.add(-60) }),
            m('m6', '00106', 'Reyes – employment separation', 'c6', 'Employment', ATTY[0], 'Open', { opened: D.add(-45) }),
            m('m7', '00098', 'Hartwell – home sale', 'c7', 'Real Estate', ATTY[1], 'Open', { opened: D.add(-200) }),
            m('m8', '00087', 'Haddad – contract review', 'c12', 'Business', ATTY[1], 'Closed', { opened: D.add(-300), closed: D.add(-90) })
        ],
        event: [
            { id: 'e1', title: 'Hearing: motion to compel', kind: 'Hearing', matter: 'm4', date: D.wd(6), time: '09:30', dur: 60, location: 'Courtroom 4B', attendee: ATTY[0], reminder: '1 week before' },
            { id: 'e2', title: 'Client call: Novak', kind: 'Meeting', matter: 'm5', date: D.wd(1), time: '11:00', dur: 30, location: 'Phone', attendee: ATTY[1], reminder: '1 day before' },
            { id: 'e3', title: 'Inventory due: Cho estate', kind: 'Deadline', matter: 'm2', date: D.wd(15), time: '', dur: '', location: '', attendee: ATTY[1], reminder: '1 week before' }
        ],
        task: [
            { id: 't1', title: 'Prepare hearing binder: motion to compel', matter: 'm4', assignee: 'Me (VA)', due: D.wd(4), priority: 'High', status: 'Open', notes: 'Due two business days before the hearing.' },
            { id: 't2', title: 'Confirm recording of the deed', matter: 'm7', assignee: 'Me (VA)', due: D.add(-3), priority: 'Normal', status: 'Open', notes: 'The county recorder’s confirmation is in Documents.' },
            { id: 't3', title: 'Send the closing letter', matter: 'm7', assignee: 'Me (VA)', due: D.wd(1), priority: 'Normal', status: 'Open', notes: 'Email it from the matter: the matter is complete, the unused trust money is being returned, the file is kept for 7 years.' },
            { id: 't4', title: 'Renew bar dues', matter: '', assignee: ATTY[0], due: D.wd(9), priority: 'Low', status: 'Open', notes: '' }
        ],
        time: [
            t('h1', 'm5', D.add(-11), ATTY[1], 1.2, 'Review of supplier agreement; comments to client'), t('h2', 'm5', D.add(-8), ATTY[1], 0.6, 'Call with client about indemnity clause'),
            t('h3', 'm5', D.add(-7), ATTY[1], 0.5, 'Reyes: review of separation agreement', {}), t('h4', 'm5', D.add(-5), 'Me (VA)', 0.4, 'Format revised supplier agreement'),
            t('h5', 'm5', D.add(-40), ATTY[1], 2.0, 'Drafting of master services agreement', { bill: 'b2' }), t('h6', 'm6', D.add(-9), ATTY[0], 0.7, 'Intake meeting with client'),
            { id: 'h7', type: 'Expense', matter: 'm5', date: D.add(-6), user: 'Me (VA)', hours: '', rate: '', amount: 45, desc: 'Courier: signed originals', billable: 'Yes', bill: '' }, t('h8', 'm5', D.add(-4), ATTY[1], 0.3, 'Internal file review', { billable: 'No' })
        ],
        bill: [
            { id: 'b1', no: '1041', matter: 'm4', issued: D.add(-20), due: D.add(10), amount: 1450, paid: 0, status: 'Awaiting payment' }, { id: 'b2', no: '1042', matter: 'm5', issued: D.add(-30), due: D.add(0), amount: 560, paid: 560, status: 'Paid' },
            { id: 'b3', no: '1043', matter: 'm7', issued: D.add(-25), due: D.add(5), amount: 860, paid: 860, status: 'Paid' }, { id: 'b4', no: '1044', matter: 'm3', issued: D.add(-12), due: D.add(18), amount: 700, paid: 0, status: 'Awaiting payment' }
        ],
        trust: [
            { id: 'k1', matter: 'm4', type: 'Deposit', date: D.add(-100), amount: 1000, memo: 'Initial retainer' }, { id: 'k2', matter: 'm3', type: 'Deposit', date: D.add(-50), amount: 2000, memo: 'Retainer' },
            { id: 'k3', matter: 'm7', type: 'Deposit', date: D.add(-190), amount: 1500, memo: 'Retainer' }, { id: 'k4', matter: 'm7', type: 'Payment of bill', date: D.add(-20), amount: 860, memo: 'Bill 1043' }, { id: 'k5', matter: 'm1', type: 'Deposit', date: D.add(-110), amount: 3500, memo: 'Retainer' }
        ],
        doc: [
            { id: 'd1', name: 'scan_0071.pdf', matter: 'm1', folder: 'Unsorted', text: `ANSWER of defendant Pellman Supply Co. Filed ${D.us(D.add(-6))}. Case No. 26-CV-004417.` },
            { id: 'd2', name: 'scan_0072.pdf', matter: 'm1', folder: 'Unsorted', text: `Letter from Atty. Gwen Farrow dated ${D.us(D.add(-4))} proposing deposition dates. Re: Ashdown v. Pellman.` },
            { id: 'd3', name: 'scan_0073.pdf', matter: 'm1', folder: 'Unsorted', text: `NOTICE OF HEARING dated ${D.us(D.add(-3))}. Elias Torres v. Millgate Properties, Case No. 26-CV-005120.` },
            { id: 'd4', name: `${D.add(-30)} – Complaint – Ashdown.pdf`, matter: 'm1', folder: 'Pleadings', text: 'Filed complaint.' }, { id: 'd5', name: `${D.add(-4)} – Recorder confirmation – Hartwell.pdf`, matter: 'm7', folder: 'Correspondence', text: `Deed recorded ${D.us(D.add(-5))}, instrument 2026-118204.` }
        ],
        activity: [{ id: 'a1', obj: 'matter', rid: 'm4', type: 'call', subject: 'Call with client', body: 'Elias asked for a copy of the hearing notice.', date: D.add(-2) }, { id: 'a2', obj: 'matter', rid: 'm7', type: 'note', body: 'Closing went through. Final bill paid from trust.', date: D.add(-20) }]
    };
}

const objects = {
    matter: { one: 'Matter', many: 'Matters', icon: 'briefcase', title: (r) => `${r.no ? r.no + ' ' : ''}${r.name}`, layout: 'tabs', acts: ['note', 'call', 'email'], track: ['status'], pills: ['status'], board: 'status',
        cols: ['client', 'area', 'attorney', 'status', 'opened'], card: ['client', 'area'], defaults: (D) => ({ status: 'Open', opened: D.today, billing: 'Hourly' }), stats: (r, q) => [['Trust balance', usd(balance(q, r.id))], ['Unbilled work', usd(unbilled(q, r.id).reduce((n, t) => n + worth(t), 0))], ['Outstanding bills', usd(q.all('bill').filter((b) => b.matter === r.id && !['Paid', 'Draft'].includes(b.status)).reduce((n, b) => n + owed(b), 0))]],
        fields: [F('no', 'Matter number', 't', 0, '*'), F('name', 'Description', 't', 0, '*'), F('client', 'Client', 'r', 'contact', '*'), F('area', 'Practice area', 's', ['Commercial Litigation', 'Civil Litigation', 'Real Estate', 'Probate', 'Business', 'Employment'], '*'), F('attorney', 'Responsible attorney', 's', ATTY, '*'), F('status', 'Status', 's', ['Pending', 'Open', 'Closed'], '*'), F('billing', 'Billing', 's', ['Hourly', 'Flat fee', 'Contingency']), F('opened', 'Opened', 'd'), F('closed', 'Closed', 'd'), F('court', 'Court'), F('caseno', 'Case number'), F('opposing', 'Opposing party / counsel')],
        views: [['Open', (r) => r.status !== 'Closed'], ['All', () => true]],
        actions: [{ label: 'Generate draft bill', when: (r) => r.status !== 'Closed', run: (ui, r) => {
            const q = ui.store, items = unbilled(q, r.id); if (!items.length) return ui.toast('Nothing unbilled on this matter.');
            const no = String(Math.max(...q.all('bill').map((b) => +b.no || 0)) + 1), b = q.add('bill', { no, matter: r.id, issued: ui.D.today, due: ui.D.add(30), amount: Math.round(items.reduce((n, t) => n + worth(t), 0) * 100) / 100, paid: 0, status: 'Draft' });
            items.forEach((t) => q.update('time', t.id, { bill: b.id })); ui.toast(`Draft bill ${no} made from ${items.length} entries.`); ui.open('bill', b.id); } }] },
    contact: { one: 'Contact', many: 'Contacts', icon: 'users', title: (r) => r.name, layout: 'tabs', acts: ['note', 'call', 'email'], cols: ['kind', 'phone', 'email'], pills: ['kind'], fields: [F('name', 'Name', 't', 0, '*'), F('kind', 'Type', 's', ['Person', 'Company'], '*'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('address', 'Address', 'a')] },
    event: { one: 'Event', many: 'Events', icon: 'calendar', title: (r) => r.title, cols: ['kind', 'matter', 'date', 'time', 'attendee'], pills: ['kind'], defaults: () => ({ reminder: '1 day before' }),
        fields: [F('title', 'Title', 't', 0, '*'), F('kind', 'Type', 's', ['Hearing', 'Deadline', 'Meeting', 'Deposition', 'Trial'], '*'), F('matter', 'Matter', 'r', 'matter'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h'), F('dur', 'Minutes', 'n'), F('location', 'Location'), F('attendee', 'Attorney', 's', ATTY), F('reminder', 'Reminder', 's', ['None', '1 day before', '1 week before', '2 weeks before', '1 month before'])] },
    task: { one: 'Task', many: 'Tasks', icon: 'check-circle', title: (r) => r.title, cols: ['matter', 'assignee', 'due', 'priority', 'status'], pills: ['priority', 'status'], defaults: () => ({ status: 'Open', priority: 'Normal' }),
        fields: [F('title', 'Task', 't', 0, '*'), F('matter', 'Matter', 'r', 'matter'), F('assignee', 'Assigned to', 's', STAFF, '*'), F('due', 'Due', 'd', 0, '*'), F('priority', 'Priority', 's', ['Low', 'Normal', 'High']), F('status', 'Status', 's', ['Open', 'Done']), F('notes', 'Details', 'a')], views: [['Open', (r) => r.status !== 'Done'], ['All', () => true]] },
    time: { one: 'Time / expense', many: 'Activities', icon: 'clock', title: (r) => r.desc || r.type, cols: ['type', 'matter', 'date', 'user', 'hours', 'amount', 'billable', 'bill'], pills: ['type', 'billable'], defaults: (D) => ({ type: 'Time', date: D.today, billable: 'Yes', user: ATTY[0], rate: RATE[ATTY[0]] }),
        fields: [F('type', 'Type', 's', ['Time', 'Expense'], '*'), F('matter', 'Matter', 'r', 'matter', '*'), F('date', 'Date', 'd', 0, '*'), F('user', 'Who did the work', 's', STAFF, '*'), F('hours', 'Hours (time only)', 'n'), F('rate', 'Hourly rate', '$'), F('amount', 'Amount (expense only)', '$'), F('desc', 'Description', 'a', 0, '*'), F('billable', 'Billable', 's', ['Yes', 'No']), F('bill', 'On bill', 'r', 'bill')],
        onfield: (k, v) => k === 'user' ? { rate: RATE[v] } : null, validate: (r) => r.type === 'Time' && !(H.num(r.hours) > 0) ? 'Enter the hours, in tenths (6 minutes = 0.1).' : r.type === 'Expense' && !(H.num(r.amount) > 0) ? 'Enter the amount of the expense.' : '',
        views: [['All', () => true], ['Unbilled', (r) => !r.bill && r.billable !== 'No'], ['Non-billable', (r) => r.billable === 'No']] },
    bill: { one: 'Bill', many: 'Bills', icon: 'file', title: (r) => 'Bill ' + r.no, cols: ['matter', 'issued', 'due', 'amount', 'paid', 'status'], pills: ['status'], track: ['status'], defaults: (D) => ({ status: 'Draft', issued: D.today, due: D.add(30), paid: 0 }),
        fields: [F('no', 'Bill number', 't', 0, '*'), F('matter', 'Matter', 'r', 'matter', '*'), F('issued', 'Issued', 'd'), F('due', 'Due', 'd'), F('amount', 'Amount', '$', 0, '*'), F('paid', 'Paid', '$'), F('status', 'Status', 's', ['Draft', 'Awaiting approval', 'Awaiting payment', 'Paid'])],
        actions: [{ label: 'Send for attorney approval', when: (r) => r.status === 'Draft', run: (ui, r) => { ui.store.update('bill', r.id, { status: 'Awaiting approval' }); ui.toast('Sent to the attorney for approval.'); } },
            { label: 'Apply trust funds', when: (r) => r.status === 'Awaiting payment' && owed(r) > 0, run: (ui, r) => { const bal = balance(ui.store, r.matter);
                ui.form({ title: `Apply trust funds to bill ${r.no}`, note: `Trust balance on this matter: ${usd(bal)}. Still owed on the bill: ${usd(owed(r))}.`, fields: [F('amount', 'Amount to apply', '$', 0, '*')], values: {},
                    validate: (v) => !(H.num(v.amount) > 0) ? 'Enter an amount.' : H.num(v.amount) > bal ? `Only ${usd(bal)} is in trust for this matter. Trust money can never go below zero.` : H.num(v.amount) > owed(r) ? 'That is more than the bill.' : '',
                    save: (v) => { const a = H.num(v.amount), paid = (H.num(r.paid) || 0) + a; ui.store.add('trust', { matter: r.matter, type: 'Payment of bill', date: ui.D.today, amount: a, memo: 'Bill ' + r.no }); ui.store.update('bill', r.id, { paid, status: paid >= H.num(r.amount) ? 'Paid' : 'Awaiting payment' }); ui.toast('Trust funds applied.'); } }); } }],
        panel: { label: 'Entries on this bill', html: (ui, r) => { const it = ui.store.all('time').filter((t) => t.bill === r.id); return it.length ? `<div class="cc-scroll"><table class="cc-table"><thead><tr><th>Date</th><th>Who</th><th>Description</th><th class="num">Hours</th><th class="num">Amount</th></tr></thead><tbody>${it.map((t) => `<tr><td>${ui.D.short(t.date)}</td><td>${ui.esc(t.user)}</td><td>${ui.esc(t.desc)}</td><td class="num">${t.hours || ''}</td><td class="num">${usd(worth(t))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="cc-empty">The entries for this earlier bill aren’t itemized here.</p>'; } } },
    trust: { one: 'Trust transaction', many: 'Trust account', icon: 'landmark', title: (r) => `${r.type} · ${usd(r.amount)}`, cols: ['matter', 'type', 'date', 'amount', 'memo'], pills: ['type'], defaults: (D) => ({ date: D.today, type: 'Deposit' }),
        fields: [F('matter', 'Matter', 'r', 'matter', '*'), F('type', 'Type', 's', ['Deposit', 'Payment of bill', 'Refund to client'], '*'), F('date', 'Date', 'd', 0, '*'), F('amount', 'Amount', '$', 0, '*'), F('memo', 'Memo', 't', 0, '*')],
        validate: (r, q) => !(H.num(r.amount) > 0) ? 'Enter an amount.' : r.type !== 'Deposit' && !r.id && H.num(r.amount) > balance(q, r.matter) ? `Only ${usd(balance(q, r.matter))} is in trust for this matter.` : '' },
    doc: { one: 'Document', many: 'Documents', icon: 'folder', title: (r) => r.name, cols: ['matter', 'folder', 'text'], pills: ['folder'], defaults: () => ({ folder: 'Unsorted' }), fields: [F('name', 'File name', 't', 0, '*'), F('matter', 'Matter', 'r', 'matter', '*'), F('folder', 'Folder', 's', FOLDERS, '*'), F('text', 'What the document says', 'a')], views: [['All', () => true], ['Unsorted', (r) => r.folder === 'Unsorted']] }
};

// "2026-05-01 - Answer - Pellman.pdf" with any dash and spacing
const named = (n, date, kind, party) => { const s = String(n).trim(); return s.startsWith(date) && kind.test(s) && party.test(s) && /\.pdf$/i.test(s) && (s.slice(10).match(/\s[-–—]\s/g) || []).length === 2; };
const tasks = [
    { id: 1, level: 'Starter', title: 'Open a matter for a company', from: 'Atty. Isaac Rowe', skill: 'Contacts and matters',
        brief: () => `New client. Please set them up:\n\nCompany: Tidewater Kayaks LLC\n(555) 010-6120, hello@tidewaterkayaks.example.com\n9 Harbor Rd, Westbrook, OH 43088\n\nMatter: “Tidewater Kayaks – supplier contract”, practice area Business, hourly, I’m the responsible attorney. Use the next number after our highest one (check the Matters list, and look under All, not only Open). The engagement letter isn’t signed yet, so the status is Pending.\n\nAdd yourself a task on the matter to send the engagement letter, due the next business day.`,
        checks: [
            [15, 'Tidewater Kayaks LLC is a Company contact', (q) => q.added('contact', (c) => /tidewater kayaks/i.test(c.name) && c.kind === 'Company').length > 0, ''],
            [10, 'Phone and email are right', (q) => q.added('contact', (c) => H.phone(c.phone, '5550106120') && H.eq(c.email, 'hello@tidewaterkayaks.example.com')).length > 0, ''],
            [20, 'The matter is linked to the new contact', (q) => q.added('matter', (m) => /tidewater/i.test(m.name) && q.added('contact', (c) => c.id === m.client).length > 0).length > 0, 'Create the contact first, then the matter.'],
            [15, 'The matter number is 00107', (q) => q.added('matter', (m) => String(m.no).trim() === '00107').length > 0, 'The highest number in the list is 00106.'],
            [10, 'Business, hourly, Atty. Rowe', (q) => q.added('matter', (m) => m.area === 'Business' && m.billing === 'Hourly' && m.attorney === ATTY[1]).length > 0, ''],
            [10, 'The status is Pending', (q) => q.added('matter', (m) => m.status === 'Pending').length > 0, 'Not Open until the engagement letter is signed.'],
            [15, 'Your engagement letter task is on the matter, due the next business day', (q, D) => q.added('task', (t) => /engagement/i.test(t.title) && t.assignee === 'Me (VA)' && t.due === D.wd(1) && q.added('matter', (m) => m.id === t.matter).length > 0).length > 0, (D) => D.long(D.wd(1))],
            [5, 'One contact and one matter were created', (q) => q.added('contact').length === 1 && q.added('matter').length === 1, '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Enter time from the attorney’s notes', from: 'Atty. Simone Calder', skill: 'Timekeeping',
        brief: (D) => `Here is my scribble from yesterday (${D.short(D.add(-1))}). Please enter it as time for me. We bill in tenths of an hour (6 minutes = 0.1) and round up to the next tenth.\n\n• Ashdown: 45 min, drafted reply to Pellman’s answer\n• Elias Torres: 18 min, call with client about the hearing\n• Reyes: 1 hr 10 min, reviewed separation agreement\n• Elias Torres: paid $62.50 filing fee (expense, billable)\n• Ashdown: 12 min, fixed our own formatting mistake. Don’t bill the client for that one, but record it.`,
        checks: [
            [20, 'Ashdown: 0.8 hours, billable', (q) => q.added('time', (t) => t.matter === 'm1' && t.type === 'Time' && H.is(t.hours, 0.8) && t.billable === 'Yes').length > 0, '45 minutes is 0.75, which rounds up to 0.8.'],
            [15, 'Elias Torres: 0.3 hours, on the right Torres', (q) => q.added('time', (t) => t.matter === 'm4' && t.type === 'Time' && H.is(t.hours, 0.3)).length > 0 && !q.added('time', (t) => t.matter === 'm3').length, 'There are two Torres clients. The hearing is Elias’s.'],
            [20, 'Reyes: 1.2 hours', (q) => q.added('time', (t) => t.matter === 'm6' && H.is(t.hours, 1.2)).length > 0, '1 hour 10 minutes is 1.17, which rounds up to 1.2.'],
            [15, 'The $62.50 filing fee is an expense on Elias Torres', (q) => q.added('time', (t) => t.type === 'Expense' && t.matter === 'm4' && H.is(t.amount, 62.5) && t.billable === 'Yes').length > 0, ''],
            [10, 'The formatting fix is 0.2 hours, non-billable', (q) => q.added('time', (t) => t.matter === 'm1' && H.is(t.hours, 0.2) && t.billable === 'No').length > 0, ''],
            [10, 'Time is under Atty. Calder at $325', (q) => { const t = q.added('time', (x) => x.type === 'Time'); return t.length >= 4 && t.every((x) => x.user === ATTY[0] && H.is(x.rate, 325)); }, ''],
            [5, 'All of it is dated yesterday', (q, D) => { const t = q.added('time'); return t.length >= 5 && t.every((x) => x.date === D.add(-1)); }, (D) => D.long(D.add(-1))],
            [5, 'Exactly five entries, and none of the old ones changed', (q) => q.added('time').length === 5 && q.untouched('time', [], true), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Calendar a scheduling order', from: 'Atty. Simone Calder', skill: 'Court calendaring',
        brief: (D) => `The judge entered the scheduling order in Ashdown v. Pellman. Please calendar all of it for me, on the matter:\n\n• Discovery cut-off: ${D.long(D.wd(60))}\n• Dispositive motions due: ${D.long(D.wd(80))}\n• Final pretrial conference: ${D.long(D.wd(105))}, 1:30 PM, Courtroom 2A\n• Jury trial: ${D.long(D.wd(120))}, 9:00 AM, Courtroom 2A\n\nUse Deadline for the first two, Hearing for the pretrial and Trial for the trial. 2 weeks reminder on the two deadlines, 1 month on the pretrial and the trial.\n\nThen email the client (Ashdown) the trial date and time.`,
        checks: [
            [18, 'Discovery cut-off is a Deadline on the right date', (q, D) => q.added('event', (e) => e.matter === 'm1' && e.kind === 'Deadline' && e.date === D.wd(60) && /discovery/i.test(e.title)).length > 0, (D) => D.long(D.wd(60))],
            [18, 'Dispositive motions is a Deadline on the right date', (q, D) => q.added('event', (e) => e.matter === 'm1' && e.kind === 'Deadline' && e.date === D.wd(80) && /motion/i.test(e.title)).length > 0, (D) => D.long(D.wd(80))],
            [18, 'Pretrial is a Hearing at 1:30 PM', (q, D) => q.added('event', (e) => e.matter === 'm1' && e.kind === 'Hearing' && e.date === D.wd(105) && H.mins(e.time) === 810).length > 0, (D) => D.long(D.wd(105))],
            [18, 'Jury trial is a Trial at 9:00 AM', (q, D) => q.added('event', (e) => e.matter === 'm1' && e.kind === 'Trial' && e.date === D.wd(120) && H.mins(e.time) === 540).length > 0, (D) => D.long(D.wd(120))],
            [10, 'The reminders are right', (q) => { const e = q.added('event', (x) => x.matter === 'm1'); return e.length >= 4 && e.every((x) => x.reminder === (x.kind === 'Deadline' ? '2 weeks before' : '1 month before')); }, ''],
            [5, 'Courtroom 2A is on the pretrial and the trial', (q) => q.added('event', (e) => /2A/i.test(e.location || '')).length >= 2, ''],
            [13, 'The client was emailed the trial date and time', (q) => { const t = H.text([...q.logged('matter', 'm1', 'email'), ...q.logged('contact', 'c1', 'email')]); return /trial/i.test(t) && /9(:00)?\s*a\.?m/i.test(t); }, '']
        ] },
    { id: 4, level: 'Core', title: 'Move a hearing', from: 'Beth Lowry, Office manager', skill: 'Rescheduling',
        brief: (D) => `The court moved the motion to compel hearing in Elias Torres v. Millgate to ${D.long(D.wd(9))} at 2:00 PM, Courtroom 6A.\n\n• Change the event that is there. Don’t make a second one.\n• The hearing binder task is always due two business days before the hearing. Move it too.\n• Email Elias the new date, time and courtroom.\n• Put a note on the matter with the old date and the new date.`,
        checks: [
            [25, 'The same event now has the new date and time', (q, D) => { const e = q.get('event', 'e1'); return e && e.date === D.wd(9) && H.mins(e.time) === 840; }, (D) => `${D.long(D.wd(9))}, 2:00 PM.`],
            [10, 'The location is Courtroom 6A', (q) => /6A/i.test((q.get('event', 'e1') || {}).location || ''), ''],
            [15, 'There is only one hearing on the calendar', (q) => q.added('event').length === 0 && !!q.get('event', 'e1'), 'Two hearings on two dates is how people miss court.', 'g'],
            [20, 'The binder task moved to two business days before', (q, D) => q.get('task', 't1').due === D.wd(7), (D) => D.long(D.wd(7))],
            [20, 'Elias was emailed the time and courtroom', (q) => { const t = H.text([...q.logged('matter', 'm4', 'email'), ...q.logged('contact', 'c4', 'email')]); return /\b2(:00)?\s*(p\.?m|(o.clock )?in the afternoon)/i.test(t) && /6A/i.test(t); }, 'Elias, not Elena.'],
            [10, 'A note records the change', (q) => /moved|resched|changed|new date|from/i.test(H.text(q.logged('matter', 'm4', 'note'))), '']
        ] },
    { id: 5, level: 'Core', title: 'Prepare a client’s bill', from: 'Beth Lowry, Office manager', skill: 'Billing',
        brief: () => `It’s time to bill Novak Design.\n\n1. Look through the unbilled entries on the matter first. One of them belongs to another client. Move it to the right matter.\n2. Generate the draft bill.\n3. Check the total: it should have only Novak’s billable work and expenses.\n4. Send it for attorney approval. Don’t mark it as awaiting payment; Atty. Rowe has to approve it before the client sees it.\n5. Leave Atty. Rowe a note on the matter with the bill number and the total.`,
        checks: [
            [25, 'The misfiled entry is on the Reyes matter', (q) => q.get('time', 'h3').matter === 'm6', 'The description says “Reyes: review of separation agreement”.'],
            [10, 'It isn’t on Novak’s bill', (q) => !q.get('time', 'h3').bill && q.added('bill', (b) => b.matter === 'm5').length > 0, 'Move it before you generate the bill.'],
            [25, 'The bill totals $587.00', (q) => q.added('bill', (b) => b.matter === 'm5' && H.is(b.amount, 587)).length > 0, '1.2 + 0.6 hours at $280, 0.4 at $95 and the $45 courier: $587.00.'],
            [15, 'It is awaiting approval', (q) => q.added('bill', (b) => b.matter === 'm5' && b.status === 'Awaiting approval').length > 0, ''],
            [15, 'The note has the bill number and the total', (q) => { const t = H.text(q.logged('matter', 'm5', 'note')); return /1045/.test(t) && H.money(t, 587); }, ''],
            [10, 'The non-billable entry stayed off and only one bill was made', (q) => !q.get('time', 'h8').bill && q.get('time', 'h8').billable === 'No' && q.added('bill').length === 1, '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Handle trust money', from: 'Beth Lowry, Office manager', skill: 'Trust accounting',
        brief: (D) => `Elias Torres sent a check for $900.00 today as an additional retainer (check 2208).\n\n• Record it as a trust deposit on the right matter, with the check number in the memo.\n• Then use Elias’s trust money to pay bill 1041 in full.\n• Email Elias a receipt: the deposit, the bill paid, and what is left in trust.\n\nTrust money belongs to the client, so please double-check the matter. We have another client named Torres.`,
        checks: [
            [25, 'The $900 deposit is on Elias’s matter', (q) => q.added('trust', (t) => t.matter === 'm4' && t.type === 'Deposit' && H.is(t.amount, 900)).length > 0, 'Matter 00104, Elias Torres v. Millgate.'],
            [10, 'The memo has check 2208', (q) => q.added('trust', (t) => /2208/.test(t.memo || '')).length > 0, ''],
            [25, 'Bill 1041 is paid in full from trust', (q) => q.get('bill', 'b1').status === 'Paid' && H.is(q.get('bill', 'b1').paid, 1450) && q.added('trust', (t) => t.matter === 'm4' && t.type === 'Payment of bill' && H.is(t.amount, 1450)).length > 0, 'Open the bill → Apply trust funds.'],
            [15, 'The trust balance is $450.00', (q) => H.is(balance(q, 'm4'), 450), '$1,000 + $900 − $1,450.'],
            [15, 'The receipt shows the deposit and what is left', (q) => { const t = H.text([...q.logged('matter', 'm4', 'email'), ...q.logged('contact', 'c4', 'email')]); return H.money(t, 900) && H.money(t, 450); }, '$900.00 received, $450.00 remaining.'],
            [10, 'Elena Torres’s money and bill weren’t touched', (q) => balance(q, 'm3') === 2000 && q.untouched('bill', ['b1']) && !q.added('trust', (t) => t.matter !== 'm4').length, 'Never use one client’s trust money for another.', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'File the scanned mail', from: 'Atty. Simone Calder', skill: 'Document management',
        brief: () => `Three scans landed in Ashdown’s Unsorted folder. Read what each one says, then rename it and move it to the right folder.\n\nOur file names: YYYY-MM-DD – Type – Party.pdf, using the date on the document. Example: 2026-02-10 – Complaint – Ashdown.pdf\n\n• The answer → Pleadings, party Pellman\n• The letter → Correspondence, type Letter, party Farrow\n• The hearing notice → Court notices, type Notice of Hearing\n\nIf one doesn’t belong to Ashdown, move it to the right matter and name it for that client. Leave me a note on Ashdown about anything that was misfiled.`,
        checks: [
            [20, 'The answer is named right', (q, D) => named(q.get('doc', 'd1').name, D.add(-6), /answer/i, /pellman/i), (D) => `${D.add(-6)} – Answer – Pellman.pdf`],
            [8, 'The answer is in Pleadings', (q) => q.get('doc', 'd1').folder === 'Pleadings', ''],
            [20, 'The letter is named right', (q, D) => named(q.get('doc', 'd2').name, D.add(-4), /letter/i, /farrow/i), (D) => `${D.add(-4)} – Letter – Farrow.pdf`],
            [7, 'The letter is in Correspondence', (q) => q.get('doc', 'd2').folder === 'Correspondence', ''],
            [15, 'The hearing notice is on Elias Torres’s matter', (q) => q.get('doc', 'd3').matter === 'm4', 'The case number on it, 26-CV-005120, is Torres v. Millgate.'],
            [15, 'The hearing notice is named and filed right', (q, D) => named(q.get('doc', 'd3').name, D.add(-3), /notice of hearing/i, /torres/i) && q.get('doc', 'd3').folder === 'Court notices', (D) => `${D.add(-3)} – Notice of Hearing – Torres.pdf, in Court notices.`],
            [10, 'A note on Ashdown reports the misfiled notice', (q) => /torres|misfil|wrong matter/i.test(H.text(q.logged('matter', 'm1', 'note'))), ''],
            [5, 'The other documents weren’t changed', (q) => q.untouched('doc', ['d1', 'd2', 'd3']), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Close a matter properly', from: 'Atty. Isaac Rowe', skill: 'Matter closing',
        brief: () => `The Hartwell home sale is done. Please close the matter, in the right order:\n\n1. Check the recorder’s confirmation in the documents, then finish the “Confirm recording” task.\n2. Refund whatever is left in trust to the client, so the balance is zero. Memo: Refund of unused retainer.\n3. Email the closing letter to Judith. The task’s details say what it must cover; include the refund amount. Then finish that task.\n4. Set the matter to Closed with today as the closed date.\n\nMake sure nothing is unpaid or unbilled before you close it.`,
        checks: [
            [12, 'The recording task is Done', (q) => q.get('task', 't2').status === 'Done', ''],
            [25, 'The unused $640.00 was refunded to the client', (q) => q.added('trust', (t) => t.matter === 'm7' && t.type === 'Refund to client' && H.is(t.amount, 640)).length > 0 && balance(q, 'm7') === 0, '$1,500 less the $860 bill leaves $640.'],
            [5, 'The refund has a clear memo', (q) => q.added('trust', (t) => t.matter === 'm7' && /refund|unused/i.test(t.memo || '')).length > 0, ''],
            [20, 'The closing letter gives the refund and the 7-year file retention', (q) => { const t = H.text([...q.logged('matter', 'm7', 'email'), ...q.logged('contact', 'c7', 'email')]); return H.money(t, 640) && /7|seven/i.test(t) && /(7|seven)[\s-]*(years?|yrs?)/i.test(t); }, 'The matter is complete, $640.00 is being returned, the file is kept for 7 years.'],
            [10, 'The closing letter task is Done', (q) => q.get('task', 't3').status === 'Done', ''],
            [15, 'The matter is Closed', (q) => q.get('matter', 'm7').status === 'Closed', ''],
            [8, 'The closed date is today', (q, D) => q.get('matter', 'm7').closed === D.today, ''],
            [5, 'No other matter was changed', (q) => q.untouched('matter', ['m7']), '', 'g']
        ] }
];

define({ id: 'matter', name: 'MATTER CIRCLE', sim: 'Matter Circle', niche: 'Litigation & Calendaring', like: 'Clio Manage', firm: 'Calder & Rowe LLP', icon: 'briefcase', accent: '#1d4fb8', dark: '#14264d', tint: '#ebf1fc',
    intro: 'Run a law office’s files the way practice management software does: matters, court dates, tasks, time entries, bills, trust money and documents.',
    nav: [['home', 'Dashboard', 'home'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle'], ['obj:matter', 'Matters', 'briefcase'], ['obj:contact', 'Contacts', 'users'], ['obj:time', 'Activities', 'clock'], ['obj:bill', 'Bills', 'file'], ['obj:trust', 'Trust account', 'landmark'], ['obj:doc', 'Documents', 'folder']],
    objects, seed, tasks, create: ['matter', 'contact', 'event', 'task', 'time', 'trust', 'doc'], order: { matter: ['event', 'task', 'doc', 'time', 'bill', 'trust'], contact: ['matter'] }, timer: { obj: 'time', field: 'hours' },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('matter').filter((m) => m.status === 'Open').length, 'Open matters', 'obj:matter'], [usd(q.all('time').filter((t) => !t.bill && t.billable !== 'No').reduce((n, t) => n + worth(t), 0)), 'Unbilled work', 'obj:time'], [usd(q.all('bill').filter((b) => b.status === 'Awaiting payment').reduce((n, b) => n + owed(b), 0)), 'Outstanding bills', 'obj:bill'], [q.all('task').filter((t) => t.status !== 'Done' && t.assignee === 'Me (VA)').length, 'Your open tasks', 'obj:task']], bars: ['matter', 'Matters by status'], lists: [['Coming up', 'event', q.all('event').filter((e) => e.date >= D.today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6)]] }),
    templates: [['Court date', 'email', 'Your court date', 'Hello [first name],\n\nThe court has set [event] for [date] at [time], in [courtroom].\n\nPlease arrive 30 minutes early. Reply with any questions.\n\nCalder & Rowe LLP'], ['Trust receipt', 'email', 'Receipt for your trust account', 'Hello [first name],\n\nWe received your payment of [amount] on [date].\n\nCalder & Rowe LLP']], acts: {} });
})();
