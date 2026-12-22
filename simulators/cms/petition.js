/* PETITION CIRCLE — immigration client management (prepares trainees for Docketwise-type systems). Every person is fictional. */
(function () {
const { define, F, H } = CMSCore;
const ATTY = ['Atty. Marisol Vega', 'Atty. Theo Lindqvist'], STAFF = ['Me (VA)', 'Owen Hart (Paralegal)', ...ATTY];
const TYPES = ['Naturalization (N-400)', 'Family petition (I-130)', 'Adjustment of status (I-485)', 'Remove conditions (I-751)', 'Work permit (I-765)', 'Green card renewal (I-90)', 'H-1B worker (I-129)', 'Asylum (I-589)'];
const STAGES = ['Intake', 'Gathering documents', 'Preparing forms', 'Attorney review', 'Filed', 'RFE received', 'Approved', 'Closed'];
const FORMS = ['N-400', 'I-130', 'I-485', 'I-751', 'I-765', 'I-90', 'I-129', 'I-589', 'I-864', 'I-131'];
const LANGS = ['English', 'Spanish', 'Polish', 'French', 'Tagalog', 'Portuguese', 'Vietnamese'];
const name = (r) => [r.first, r.middle, r.last].filter(Boolean).join(' ');

// what each form takes from the client's profile (the way form software fills a form from the file)
const MAP = [['Full legal name', (c) => name(c), 'last'], ['Date of birth', (c) => c.dob, 'dob'], ['Country of birth', (c) => c.birth, 'birth'], ['Country of citizenship', (c) => c.citizen, 'citizen'],
    ['A-Number', (c) => c.anum, 'anum'], ['Mailing address', (c) => c.address, 'address'], ['Daytime phone', (c) => c.phone, 'phone'], ['Email', (c) => c.email, 'email'], ['Marital status', (c) => c.marital, 'marital'],
    ['Passport number', (c) => c.passport, 'passport'], ['Passport expiration', (c) => c.passexp, 'passexp'], ['Date of last arrival', (c) => c.arrival, 'arrival']];
const NEEDS = { 'N-400': [0, 1, 2, 3, 4, 5, 6, 7, 8], 'I-130': [0, 1, 2, 5, 6, 7, 8], 'I-485': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] };

const mk = (id, first, last, dob, birth, status, anum, phone, email, address, lang, x) => Object.assign({ id, first, middle: '', last, type: 'Client', dob, birth, citizen: birth, status, anum, phone, email, address, lang, marital: 'Single', passport: '', passexp: '', statusexp: '', arrival: '' }, x);

function seed(D) {
    return {
        contact: [
            mk('c1', 'Daniel', 'Kowalczyk', '1984-03-19', 'Poland', 'Permanent resident', 'A204-118-553', '(555) 010-4101', 'daniel.kowalczyk@example.com', '48 Birchwood Ave, Apt 3, Riverton, NJ 07014', 'Polish', { marital: 'Married', passport: 'ZK4410982', passexp: D.add(900) }),
            mk('c2', 'Lucía', 'Herrera', '1990-11-02', 'Colombia', 'Permanent resident', 'A209-443-871', '(555) 010-4102', 'lucia.herrera@example.com', '19 Canal St, Riverton, NJ 07011', 'Spanish', { passport: 'AR772310', passexp: D.add(410) }),
            mk('c3', 'Minh', 'Tran', '1979-07-25', 'Vietnam', 'US citizen', '', '(555) 010-4103', 'minh.tran@example.com', '802 Orchard Ln, Elm Grove, NJ 07052', 'Vietnamese', { citizen: 'United States', marital: 'Married' }),
            mk('c4', 'Linh', 'Pham', '1983-01-14', 'Vietnam', 'Living abroad', '', '(555) 010-4104', 'linh.pham@example.com', '27 Nguyen Hue, Hue, Vietnam', 'Vietnamese', { type: 'Family member', marital: 'Married', passport: 'C5510284', passexp: D.add(1200) }),
            mk('c5', 'Gabriel', 'Moreira', '1992-05-30', 'Brazil', 'H-1B worker', '', '(555) 010-4105', 'gabriel.moreira@example.com', '5 Harbor Ct, Unit 12, Riverton, NJ 07014', 'Portuguese', { passport: 'FT203381', passexp: D.add(640), statusexp: D.add(71), arrival: D.add(-600) }),
            mk('c6', 'Colette', 'Mbarga', '1988-09-09', 'Cameroon', 'Pending asylum', 'A220-907-334', '(555) 010-4106', 'colette.mbarga@example.com', '330 Willow Rd, Riverton, NJ 07018', 'French', { passport: '0881427', passexp: D.add(83), statusexp: D.add(310), arrival: D.add(-500) }),
            mk('c7', 'Rosa', 'Delgado', '1986-12-17', 'Mexico', 'Conditional resident', 'A216-552-018', '(555) 010-4107', 'rosa.delgado@example.com', '71 Prospect St, Elm Grove, NJ 07052', 'Spanish', { marital: 'Married', passport: 'G33910277', passexp: D.add(1500), statusexp: D.add(58) }),
            mk('c8', 'Mateo', 'Villanueva', '1995-04-06', 'Philippines', 'F-1 student', '', '(555) 010-4108', 'mateo.villanueva@example.com', '14 College Way, Riverton, NJ 07019', 'Tagalog', { passport: 'P8841120A', passexp: D.add(97), statusexp: D.add(240), arrival: D.add(-820) }),
            mk('c9', 'Ewa', 'Nowicka', '1991-08-21', 'Poland', 'B-2 visitor', '', '(555) 010-4109', '', '48 Lakeview Dr, Riverton, NJ 07014', 'Polish', { last: 'Nowika', marital: 'Married', dob: '', passport: 'EA9927415', passexp: D.add(1100), statusexp: D.add(130), arrival: D.add(-60) }),
            mk('c10', 'Adrian', 'Brooks', '1989-02-11', 'United States', 'US citizen', '', '(555) 010-4110', 'adrian.brooks@example.com', '48 Lakeview Dr, Riverton, NJ 07014', 'English', { type: 'Family member', marital: 'Married' }),
            mk('c11', 'Tessa', 'Ferreira', '1977-10-03', 'Portugal', 'Permanent resident', 'A198-330-642', '(555) 010-4111', 'tessa.ferreira@example.com', '9 Mill Pond Rd, Elm Grove, NJ 07052', 'Portuguese', { passport: 'CB118820', passexp: D.add(700), statusexp: D.add(152) }),
            mk('c12', 'Samuel', 'Adeyemi', '1981-06-28', 'Nigeria', 'Permanent resident', 'A201-776-090', '(555) 010-4112', 'samuel.adeyemi@example.com', '612 Fairmount Ave, Riverton, NJ 07011', 'English', { marital: 'Divorced', passport: 'B0072219', passexp: D.add(-20) })
        ],
        matter: [
            { id: 'm1', name: 'Kowalczyk – N-400', client: 'c1', type: TYPES[0], stage: 'Intake', attorney: ATTY[0], paralegal: STAFF[1], opened: D.add(-6) },
            { id: 'm2', name: 'Herrera – N-400', client: 'c2', type: TYPES[0], stage: 'Gathering documents', attorney: ATTY[0], paralegal: STAFF[1], opened: D.add(-31) },
            { id: 'm3', name: 'Tran – I-130 (spouse)', client: 'c3', beneficiary: '', type: TYPES[1], stage: 'Intake', attorney: ATTY[1], paralegal: STAFF[1], opened: D.add(-4) },
            { id: 'm4', name: 'Mbarga – I-589', client: 'c6', type: TYPES[7], stage: 'Filed', attorney: ATTY[1], paralegal: STAFF[1], opened: D.add(-320) },
            { id: 'm5', name: 'Delgado – I-751', client: 'c7', type: TYPES[3], stage: 'Gathering documents', attorney: ATTY[0], paralegal: STAFF[1], opened: D.add(-15) },
            { id: 'm6', name: 'Nowicka – I-485', client: 'c9', beneficiary: '', type: TYPES[2], stage: 'Preparing forms', attorney: ATTY[0], paralegal: STAFF[1], opened: D.add(-48) },
            { id: 'm7', name: 'Ferreira – I-90', client: 'c11', type: TYPES[5], stage: 'Attorney review', attorney: ATTY[1], paralegal: STAFF[1], opened: D.add(-22) },
            { id: 'm8', name: 'Adeyemi – N-400', client: 'c12', type: TYPES[0], stage: 'Filed', attorney: ATTY[0], paralegal: STAFF[1], opened: D.add(-140) },
            { id: 'm9', name: 'Moreira – H-1B extension', client: 'c5', type: TYPES[6], stage: 'Gathering documents', attorney: ATTY[1], paralegal: STAFF[1], opened: D.add(-10) }
        ],
        relation: [{ id: 'r1', contact: 'c10', relative: 'c9', kind: 'Spouse' }],
        quest: [
            { id: 'q1', matter: 'm2', contact: 'c2', template: 'N-400 client questionnaire', lang: 'Spanish', status: 'Submitted', sent: D.add(-9), back: D.add(-1), answers: { address: '260 Garden Ter, Apt 5B, Riverton, NJ 07018', phone: '(555) 010-4177', anum: 'A209-443-817', marital: 'Married', passexp: D.add(410) } },
            { id: 'q2', matter: 'm5', contact: 'c7', template: 'I-751 client questionnaire', lang: 'Spanish', status: 'Sent', sent: D.add(-3), back: '', answers: null }
        ],
        form: [
            { id: 'f1', matter: 'm6', form: 'I-485', contact: 'c9', status: 'Draft', prepared: STAFF[1] },
            { id: 'f2', matter: 'm7', form: 'I-90', contact: 'c11', status: 'Ready for review', prepared: STAFF[1] },
            { id: 'f3', matter: 'm8', form: 'N-400', contact: 'c12', status: 'Filed', prepared: STAFF[1] },
            { id: 'f4', matter: 'm4', form: 'I-589', contact: 'c6', status: 'Filed', prepared: STAFF[1] }
        ],
        receipt: [{ id: 'rc1', matter: 'm4', form: 'I-589', number: 'ZNK2190448137', received: D.add(-290), status: 'Received' }],
        doc: [
            { id: 'd1', matter: 'm2', name: 'Green card, front and back', status: 'Received', due: D.add(-5), notes: 'A-Number printed on the card: A209-443-871' },
            { id: 'd2', matter: 'm2', name: 'Passport travel pages', status: 'Requested', due: D.add(6), notes: '' },
            { id: 'd3', matter: 'm6', name: 'Passport ID page', status: 'Received', due: D.add(-12), notes: 'Reads: NOWICKA, EWA. Born 21 AUG 1991, Gdansk, Poland. No. EA9927415' },
            { id: 'd4', matter: 'm6', name: 'Birth certificate with translation', status: 'Received', due: D.add(-12), notes: 'Certified English translation attached. Date of birth: August 21, 1991' },
            { id: 'd5', matter: 'm6', name: 'Marriage certificate', status: 'Received', due: D.add(-12), notes: 'Ewa Nowicka and Adrian Brooks' },
            { id: 'd6', matter: 'm6', name: 'Client contact sheet', status: 'Received', due: D.add(-20), notes: 'Email written by the client: ewa.nowicka@example.com' },
            { id: 'd7', matter: 'm5', name: 'Joint lease or mortgage', status: 'Requested', due: D.add(9), notes: '' },
            { id: 'd8', matter: 'm8', name: 'Tax transcripts, last 5 years', status: 'Received', due: D.add(-150), notes: '' }
        ],
        event: [
            { id: 'e1', title: 'Consultation: Moreira', kind: 'Consultation', date: D.wd(2), time: '10:00', dur: 30, matter: 'm9', location: 'Video call', reminder: '1 day before' },
            { id: 'e2', title: 'Attorney review block', kind: 'Internal', date: D.wd(1), time: '14:00', dur: 90, matter: '', location: 'Office', reminder: 'None' }
        ],
        task: [
            { id: 't1', title: 'Chase joint lease: Delgado', matter: 'm5', assignee: STAFF[1], due: D.wd(3), priority: 'Normal', status: 'Open' },
            { id: 't2', title: 'Final read of the I-90: Ferreira', matter: 'm7', assignee: ATTY[1], due: D.wd(2), priority: 'High', status: 'Open' }
        ],
        activity: [
            { id: 'a1', obj: 'matter', rid: 'm2', type: 'email', subject: 'Your naturalization questionnaire', body: 'Hello Lucía, please complete the questionnaire we sent to your portal.', date: D.add(-9) },
            { id: 'a2', obj: 'matter', rid: 'm6', type: 'note', body: 'Packet drafted from the intake sheet. Not yet compared with the passport and the birth certificate.', date: D.add(-3) },
            { id: 'a3', obj: 'matter', rid: 'm8', type: 'note', body: 'N-400 mailed to the lockbox by Owen. Waiting for the receipt notice.', date: D.add(-12) }
        ]
    };
}

const objects = {
    contact: { one: 'Contact', many: 'Contacts', icon: 'users', title: name, layout: 'tabs', acts: ['note', 'call', 'email', 'text'], mergeable: true,
        cols: ['type', 'status', 'birth', 'phone', 'statusexp', 'passexp'], pills: ['type'],
        sub: (r) => [r.status, r.anum].filter(Boolean).join(' · '),
        fields: [F('first', 'First name', 't', 0, '*'), F('middle', 'Middle name'), F('last', 'Last name', 't', 0, '*'), F('type', 'Contact type', 's', ['Client', 'Family member', 'Employer']), F('dob', 'Date of birth', 'd'), F('birth', 'Country of birth'), F('citizen', 'Country of citizenship'), F('status', 'Immigration status', 's', ['Permanent resident', 'Conditional resident', 'US citizen', 'H-1B worker', 'F-1 student', 'B-2 visitor', 'Pending asylum', 'Living abroad', 'Other']), F('statusexp', 'Status / card expires', 'd'), F('anum', 'A-Number'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('address', 'Mailing address', 'a'), F('lang', 'Preferred language', 's', LANGS), F('marital', 'Marital status', 's', ['Single', 'Married', 'Divorced', 'Widowed']), F('passport', 'Passport number'), F('passexp', 'Passport expires', 'd'), F('arrival', 'Last arrival in the US', 'd')],
        views: [['All', () => true], ['Clients', (r) => r.type === 'Client'], ['Family members', (r) => r.type === 'Family member']] },
    matter: { one: 'Matter', many: 'Matters', icon: 'briefcase', title: (r) => r.name, layout: 'tabs', acts: ['note', 'call', 'email', 'text'], board: 'stage', track: ['stage'], pills: ['stage'],
        cols: ['client', 'type', 'stage', 'attorney', 'opened'], card: ['client', 'type'], defaults: (D) => ({ opened: D.today, stage: 'Intake', paralegal: STAFF[1] }),
        fields: [F('name', 'Matter name', 't', 0, '*'), F('client', 'Client', 'r', 'contact', '*'), F('beneficiary', 'Beneficiary / relative', 'r', 'contact'), F('type', 'Case type', 's', TYPES, '*'), F('stage', 'Stage', 's', STAGES, '*'), F('attorney', 'Attorney', 's', ATTY), F('paralegal', 'Paralegal', 's', STAFF.slice(0, 2)), F('opened', 'Opened', 'd')],
        views: [['All', () => true], ['Waiting on client', (r) => r.stage === 'Gathering documents'], ['With USCIS', (r) => ['Filed', 'RFE received'].includes(r.stage)]] },
    relation: { one: 'Family relationship', many: 'Family', icon: 'users', title: (r, q) => `${q.title('contact', r.contact)} · ${r.kind} · ${q.title('contact', r.relative)}`, cols: ['contact', 'kind', 'relative'], inline: true,
        fields: [F('contact', 'Contact', 'r', 'contact', '*'), F('kind', 'Relationship', 's', ['Spouse', 'Parent', 'Child', 'Sibling', 'Fiancé(e)'], '*'), F('relative', 'Relative', 'r', 'contact', '*')] },
    quest: { one: 'Questionnaire', many: 'Questionnaires', icon: 'sheet', title: (r) => r.template, cols: ['contact', 'matter', 'lang', 'status', 'sent'], pills: ['status'], track: ['status'], defaults: () => ({ status: 'Draft', answers: null }),
        fields: [F('template', 'Questionnaire', 's', ['N-400 client questionnaire', 'I-130 client questionnaire', 'I-485 client questionnaire', 'I-751 client questionnaire', 'General intake questionnaire'], '*'), F('contact', 'Client', 'r', 'contact', '*'), F('matter', 'Matter', 'r', 'matter'), F('lang', 'Language', 's', LANGS, '*'), F('status', 'Status', 's', ['Draft', 'Sent', 'Submitted', 'Reviewed']), F('sent', 'Sent on', 'd'), F('back', 'Returned on', 'd')],
        actions: [{ label: 'Send to the client’s portal', when: (r) => r.status === 'Draft', run: (ui, r) => { ui.store.update('quest', r.id, { status: 'Sent', sent: ui.D.today }); ui.toast('Questionnaire sent to the client’s portal.'); } }],
        panel: { label: 'Review answers', html: reviewHtml } },
    form: { one: 'Form', many: 'Smart forms', icon: 'file', title: (r, q) => `${r.form} · ${q.title('contact', r.contact)}`, cols: ['matter', 'contact', 'status', 'prepared'], pills: ['status'], track: ['status'], defaults: () => ({ status: 'Draft', prepared: 'Me (VA)' }),
        fields: [F('form', 'Form', 's', FORMS, '*'), F('matter', 'Matter', 'r', 'matter', '*'), F('contact', 'Filled from profile of', 'r', 'contact', '*'), F('status', 'Status', 's', ['Draft', 'Ready for review', 'Approved for filing', 'Filed']), F('prepared', 'Prepared by', 's', STAFF)],
        panel: { label: 'Form preview', html: formHtml } },
    receipt: { one: 'Receipt', many: 'Receipts', icon: 'inbox', title: (r) => r.number, cols: ['matter', 'form', 'received', 'status'], pills: ['status'], track: ['status'], defaults: () => ({ status: 'Received' }),
        fields: [F('number', 'Receipt number', 't', 0, '*'), F('matter', 'Matter', 'r', 'matter', '*'), F('form', 'Form', 's', FORMS, '*'), F('received', 'Received date', 'd', 0, '*'), F('status', 'Case status', 's', ['Received', 'Biometrics scheduled', 'RFE issued', 'Interview scheduled', 'Approved', 'Denied'])],
        validate: (r) => /^[A-Z]{3}\d{10}$/.test(String(r.number || '').trim()) ? '' : 'A receipt number is 3 capital letters and 10 digits, with no spaces or dashes.' },
    doc: { one: 'Document', many: 'Documents', icon: 'folder', title: (r) => r.name, cols: ['matter', 'status', 'due', 'notes'], pills: ['status'], defaults: () => ({ status: 'Requested' }),
        fields: [F('name', 'Document', 't', 0, '*'), F('matter', 'Matter', 'r', 'matter', '*'), F('status', 'Status', 's', ['Requested', 'Received', 'Rejected', 'Approved']), F('due', 'Due from client', 'd'), F('notes', 'What it says / notes', 'a')],
        views: [['All', () => true], ['Outstanding', (r) => r.status === 'Requested'], ['Received', (r) => r.status === 'Received']] },
    event: { one: 'Event', many: 'Events', icon: 'calendar', title: (r) => r.title, cols: ['kind', 'date', 'time', 'matter', 'reminder'], pills: ['kind'], defaults: () => ({ dur: 30, reminder: '1 day before' }),
        fields: [F('title', 'Title', 't', 0, '*'), F('kind', 'Type', 's', ['Consultation', 'Biometrics', 'USCIS interview', 'RFE deadline', 'Internal deadline', 'Expiry reminder', 'Internal'], '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h'), F('dur', 'Minutes', 'n'), F('location', 'Location'), F('matter', 'Matter', 'r', 'matter'), F('contact', 'Contact', 'r', 'contact'), F('reminder', 'Reminder', 's', ['None', '1 day before', '3 days before', '1 week before', '2 weeks before'])] },
    task: { one: 'Task', many: 'Tasks', icon: 'check-circle', title: (r) => r.title, cols: ['matter', 'assignee', 'due', 'priority', 'status'], pills: ['priority', 'status'], defaults: () => ({ status: 'Open', priority: 'Normal' }),
        fields: [F('title', 'Task', 't', 0, '*'), F('matter', 'Matter', 'r', 'matter'), F('contact', 'Contact', 'r', 'contact'), F('assignee', 'Assigned to', 's', STAFF, '*'), F('due', 'Due', 'd', 0, '*'), F('priority', 'Priority', 's', ['Low', 'Normal', 'High']), F('status', 'Status', 's', ['Open', 'Done']), F('notes', 'Details', 'a')],
        views: [['Open', (r) => r.status !== 'Done'], ['All', () => true]] }
};

// The questionnaire's answers beside the profile: accept one at a time, as the real software does.
function reviewHtml(ui, r) {
    if (!r.answers) return `<p class="cc-empty">${r.status === 'Sent' ? 'Waiting for the client. Answers show here once the client submits them.' : 'Nothing to review: this questionnaire has not come back.'}</p>`;
    const c = ui.store.get('contact', r.contact), by = objects.contact.by;
    return `<p class="cc-help">The client’s answers beside the profile on file. Accept an answer only when you are satisfied it is right; an accepted answer replaces the profile.</p><div class="cc-scroll"><table class="cc-table"><thead><tr><th>Field</th><th>On file</th><th>Client’s answer</th><th></th></tr></thead><tbody>${Object.entries(r.answers).map(([k, v]) => {
        const same = H.eq(c[k], v), f = by[k];
        return `<tr class="${same ? '' : 'cc-diff'}"><td>${ui.esc(f.label)}</td><td>${ui.val(f, c[k])}</td><td>${ui.val(f, v)}</td><td>${same ? '<span class="cc-same">Match</span>' : `<button class="cc-btn sm" data-act="acceptAnswer" data-id="${r.id}" data-k="${k}">Accept</button>`}</td></tr>`; }).join('')}</tbody></table></div>
        ${r.status === 'Submitted' ? `<button class="cc-btn primary" data-act="reviewed" data-id="${r.id}">Mark reviewed</button>` : ''}`;
}
function formHtml(ui, r) {
    const c = ui.store.get('contact', r.contact); if (!c) return '<p class="cc-empty">Choose whose profile fills this form.</p>';
    const idx = NEEDS[r.form] || [0, 1, 2, 3, 5, 6, 7], miss = idx.filter((i) => !MAP[i][1](c)).length;
    return `<div class="cc-form-page"><div class="cc-form-head"><b>Form ${ui.esc(r.form)}</b><span>Training preview, not an official form</span></div>
        <p class="${miss ? 'cc-warn' : 'cc-good'}">${miss ? `${miss} required ${miss === 1 ? 'field is' : 'fields are'} blank on the profile.` : 'Every field on this preview is filled. Compare each one with the documents before review.'}</p>
        <dl>${idx.map((i) => { const [l, get, k] = MAP[i], v = get(c); return `<div class="${v ? '' : 'miss'}"><dt>${l}</dt><dd>${v ? ui.val({ type: /exp|dob|arrival/.test(k) ? 'd' : 't' }, v) : 'Missing'}</dd></div>`; }).join('')}</dl>
        <button class="cc-btn" data-act="open" data-obj="contact" data-id="${c.id}">Open the profile to correct it</button></div>`;
}

const S = (q) => q.all('contact');
const byName = (q, f, l) => q.added('contact', (c) => H.eq(c.first, f) && H.eq(c.last, l));
const tasks = [
    { id: 1, level: 'Starter', title: 'Open a new naturalization file', from: 'Atty. Marisol Vega', skill: 'Contacts and matters',
        brief: () => `We signed a new client this morning. Please add them and open the matter.\n\n• Amara Osei, born April 12, 1987 in Ghana (citizen of Ghana)\n• Permanent resident, A-Number A212-604-977\n• (555) 010-4120, amara.osei@example.com\n• 215 Chestnut St, Riverton, NJ 07011. Prefers English\n\nThe matter is a Naturalization (N-400) case, with me as the attorney. It stays at Intake. Add a short note on the matter that the retainer was signed today.`,
        checks: [
            [10, 'Amara Osei is added as a contact', (q) => byName(q, 'Amara', 'Osei').length > 0, 'Contacts → New contact.'],
            [10, 'Date of birth and country of birth are right', (q) => byName(q, 'Amara', 'Osei').some((c) => c.dob === '1987-04-12' && H.eq(c.birth, 'Ghana')), 'April 12, 1987; Ghana.'],
            [10, 'The A-Number is exact', (q) => byName(q, 'Amara', 'Osei').some((c) => String(c.anum || '').replace(/\D/g, '') === '212604977'), 'One wrong digit in an A-Number points to another person’s file.'],
            [10, 'Phone and email are right', (q) => byName(q, 'Amara', 'Osei').some((c) => H.phone(c.phone, '5550104120') && H.eq(c.email, 'amara.osei@example.com')), ''],
            [5, 'The status is Permanent resident and the address is on file', (q) => byName(q, 'Amara', 'Osei').some((c) => c.status === 'Permanent resident' && H.has(c.address, /215 chestnut/i)), ''],
            [20, 'A Naturalization (N-400) matter is linked to Amara', (q) => q.added('matter', (m) => m.type === TYPES[0] && byName(q, 'Amara', 'Osei').some((c) => c.id === m.client)).length > 0, 'Open the contact, then Matters → Add, so the client is linked for you.'],
            [10, 'Atty. Vega is the attorney and the stage is Intake', (q) => q.added('matter', (m) => m.attorney === ATTY[0] && m.stage === 'Intake').length > 0, ''],
            [15, 'A note on the matter says the retainer was signed', (q) => q.added('matter').some((m) => H.has(H.text(q.logged('matter', m.id)), /retainer/i)), 'Log it on the matter, not only on the contact.'],
            [10, 'Only one contact and one matter were created', (q) => byName(q, 'Amara', 'Osei').length === 1 && q.added('contact').length === 1 && q.added('matter').length === 1, 'Delete the extra one.', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Send the questionnaire and request documents', from: 'Owen Hart, Paralegal', skill: 'Questionnaires and checklists',
        brief: (D) => `Daniel Kowalczyk’s N-400 is still at Intake. Please get it moving:\n\n1. Send Daniel the N-400 client questionnaire. Check the profile for the language Daniel prefers.\n2. Request three documents on the matter, all due ${D.long(D.wd(10))}: green card (front and back), passport travel pages, and tax transcripts for the last 5 years.\n3. Move the matter to Gathering documents.\n4. Email Daniel from the matter: tell them the questionnaire is in the portal, list the three documents, and give the due date.`,
        checks: [
            [20, 'The N-400 questionnaire is linked to Daniel and sent', (q) => q.added('quest', (x) => x.contact === 'c1' && /^N-400/.test(x.template) && x.status === 'Sent').length > 0, 'A Draft has not reached the client: open it and press Send.'],
            [10, 'It went out in Polish', (q) => q.added('quest', (x) => x.contact === 'c1' && x.lang === 'Polish').length > 0, 'The preferred language is on the contact’s profile.'],
            [10, 'Green card requested', (q) => q.added('doc', (d) => d.matter === 'm1' && /green card/i.test(d.name) && d.status === 'Requested').length > 0, ''],
            [10, 'Passport pages requested', (q) => q.added('doc', (d) => d.matter === 'm1' && /passport/i.test(d.name) && d.status === 'Requested').length > 0, ''],
            [10, 'Tax transcripts requested', (q) => q.added('doc', (d) => d.matter === 'm1' && /tax/i.test(d.name) && d.status === 'Requested').length > 0, ''],
            [10, 'All three carry the right due date', (q, D) => { const d = q.added('doc', (x) => x.matter === 'm1'); return d.length >= 3 && d.every((x) => x.due === D.wd(10)); }, (D) => `Due ${D.long(D.wd(10))}.`],
            [10, 'The matter is at Gathering documents', (q) => q.get('matter', 'm1').stage === 'Gathering documents', ''],
            [15, 'The email names the questionnaire and the documents', (q) => { const t = H.text(q.logged('matter', 'm1', 'email')); return /questionnaire/i.test(t) && /green card/i.test(t) && /passport/i.test(t) && /tax/i.test(t); }, 'Send it from the matter so it stays on the file.'],
            [5, 'No other matter was changed', (q) => q.untouched('matter', ['m1']), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Review a returned questionnaire', from: 'Owen Hart, Paralegal', skill: 'Verifying client answers',
        brief: (D) => `Lucía Herrera’s N-400 questionnaire came back yesterday. Please review the answers against the profile.\n\n• Lucía moved and got a new phone and got married, so accept those answers.\n• Check the A-Number against the green card in the matter’s documents before you touch it. If the client’s answer is wrong, leave our number alone.\n• Mark the questionnaire reviewed.\n• Put a note on the matter saying what you updated and what didn’t match.\n• Give me a task, due ${D.long(D.wd(1))}, to confirm the A-Number with Lucía.`,
        checks: [
            [12, 'The new address is on the profile', (q) => H.has(q.get('contact', 'c2').address, /260 garden/i), 'Questionnaires → open it → Review answers → Accept.'],
            [10, 'The new phone is on the profile', (q) => H.phone(q.get('contact', 'c2').phone, '5550104177'), ''],
            [8, 'Marital status is Married', (q) => q.get('contact', 'c2').marital === 'Married', ''],
            [20, 'The wrong A-Number was not accepted', (q) => q.get('contact', 'c2').anum === 'A209-443-871', 'The card reads A209-443-871. The client swapped the last two digits.', 'g'],
            [15, 'The questionnaire is marked Reviewed', (q) => q.get('quest', 'q1').status === 'Reviewed', ''],
            [15, 'The matter note reports the A-Number mismatch', (q) => H.has(H.text(q.logged('matter', 'm2', 'note')), /a[\s-]?(number|num|#|no)|alien/i), 'Say what the client wrote and what the card says.'],
            [15, 'Owen has a task about the A-Number on this matter', (q) => q.added('task', (t) => t.matter === 'm2' && /Owen/.test(t.assignee) && H.has(t.title + ' ' + (t.notes || ''), /a[\s-]?(number|num|#|no)|alien/i)).length > 0, ''],
            [5, 'The task is due the next business day', (q, D) => q.added('task', (t) => t.matter === 'm2' && t.due === D.wd(1)).length > 0, (D) => D.long(D.wd(1))]
        ] },
    { id: 4, level: 'Core', title: 'Log a receipt and a biometrics notice', from: 'Atty. Marisol Vega', skill: 'USCIS notices',
        brief: (D) => `Two notices came for Samuel Adeyemi’s N-400.\n\nNOTICE 1 · Receipt notice\nReceipt number: IOE 09 2417 3380\nForm: N-400 · Received date: ${D.us(D.add(-9))}\n\nNOTICE 2 · Biometrics appointment\n${D.long(D.wd(12))} at 9:00 AM\nApplication Support Center, 1200 Route 46, Elm Grove, NJ\n\nPlease log the receipt, put the appointment on the calendar with a 1 week reminder, and set the case status on the receipt to Biometrics scheduled. Then email Samuel the date, time and place, and remind them to bring the notice and a photo ID.`,
        checks: [
            [25, 'The receipt number is logged exactly, without spaces', (q) => q.added('receipt', (r) => String(r.number).trim() === 'IOE0924173380' && r.matter === 'm8').length > 0, 'IOE0924173380: three letters, ten digits, on the Adeyemi matter.'],
            [10, 'Form N-400 with the right received date', (q, D) => q.added('receipt', (r) => r.form === 'N-400' && r.received === D.add(-9)).length > 0, 'Use the received date on the notice, not today’s date.'],
            [10, 'The case status is Biometrics scheduled', (q) => q.added('receipt', (r) => r.status === 'Biometrics scheduled').length > 0, ''],
            [20, 'Biometrics is on the calendar at the right date and time', (q, D) => q.added('event', (e) => e.kind === 'Biometrics' && e.date === D.wd(12) && H.mins(e.time) === 540).length > 0, (D) => `${D.long(D.wd(12))}, 9:00 AM.`],
            [10, 'The event is linked to the matter and has the address', (q) => q.added('event', (e) => e.matter === 'm8' && /1200|route 46|elm grove/i.test(e.location || '')).length > 0, ''],
            [5, 'It has a 1 week reminder', (q) => q.added('event', (e) => e.reminder === '1 week before').length > 0, ''],
            [15, 'Samuel was emailed the time and what to bring', (q) => { const t = H.text([...q.logged('matter', 'm8', 'email'), ...q.logged('contact', 'c12', 'email')]); return /\b9(:00)?\s*(a\.?m|(o.clock )?in the morning)/i.test(t) && /\bid\b|identification|green card|passport|license/i.test(t) && /notice/i.test(t); }, 'Date, 9:00 AM, the place, the notice and a photo ID.'],
            [5, 'No other receipt or event was changed', (q) => q.untouched('receipt', [], true) && q.untouched('event', [], true), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Handle a Request for Evidence', from: 'Atty. Theo Lindqvist', skill: 'RFE deadlines',
        brief: (D) => `USCIS sent a Request for Evidence on Colette Mbarga’s case (receipt ZNK2190448137).\n\nThe notice says: “Your response must be received by ${D.long(D.add(60))}.” They want (1) a certified translation of the police report and (2) an updated country conditions report.\n\nPlease:\n• Move the matter to RFE received and set the receipt’s status to RFE issued.\n• Calendar the RFE deadline on the date in the notice, with a 2 weeks reminder.\n• Calendar an internal deadline 14 calendar days before it.\n• Add both items to the documents list as requested, due on the internal deadline.\n• Assign Owen a High priority task to draft the response, due on the internal deadline.\n• Email Colette that we received the request and what we need. Don’t predict the outcome; I’ll cover that.`,
        checks: [
            [8, 'The matter is at RFE received', (q) => q.get('matter', 'm4').stage === 'RFE received', ''],
            [7, 'The receipt’s status is RFE issued', (q) => q.get('receipt', 'rc1').status === 'RFE issued', 'Update the receipt that is there; don’t add a second one.'],
            [20, 'The RFE deadline is on the date in the notice', (q, D) => q.added('event', (e) => e.kind === 'RFE deadline' && e.date === D.add(60) && e.matter === 'm4').length > 0, (D) => D.long(D.add(60))],
            [5, 'It has a 2 weeks reminder', (q) => q.added('event', (e) => e.kind === 'RFE deadline' && e.reminder === '2 weeks before').length > 0, ''],
            [15, 'The internal deadline is 14 calendar days earlier', (q, D) => q.added('event', (e) => e.kind === 'Internal deadline' && e.date === D.add(46) && e.matter === 'm4').length > 0, (D) => D.long(D.add(46))],
            [15, 'Both items are requested, due on the internal deadline', (q, D) => { const d = q.added('doc', (x) => x.matter === 'm4' && x.status === 'Requested' && x.due === D.add(46)); return d.some((x) => /translat|police/i.test(x.name)) && d.some((x) => /country/i.test(x.name)); }, ''],
            [15, 'Owen has the High priority task on time', (q, D) => q.added('task', (t) => t.matter === 'm4' && /Owen/.test(t.assignee) && t.priority === 'High' && t.due === D.add(46)).length > 0, ''],
            [15, 'Colette was emailed what is needed, with no prediction', (q) => { const t = H.text([...q.logged('matter', 'm4', 'email'), ...q.logged('contact', 'c6', 'email')]); return /translat/i.test(t) && /country/i.test(t) && !/will be approved|guarantee|will win|high chance/i.test(H.claims(t)) && !/don.?t worry/i.test(t); }, 'Name both items. Leave the outlook to the attorney.']
        ] },
    { id: 6, level: 'Core', title: 'Link a spouse to a family petition', from: 'Atty. Theo Lindqvist', skill: 'Family relationships',
        brief: () => `Minh Tran is petitioning for their spouse, Linh Pham. Linh is already in our contacts, so please don’t add them twice.\n\n• Link the two as spouses.\n• Set Linh as the beneficiary on the I-130 matter.\n• Start an I-130 form on the matter, filled from the petitioner’s profile (that’s Minh, the US citizen). Leave it as a Draft.\n• Move the matter to Preparing forms.\n• Add a note asking Minh for the marriage certificate, and request that document on the matter.`,
        checks: [
            [20, 'Minh and Linh are linked as spouses', (q) => q.added('relation', (r) => r.kind === 'Spouse' && [r.contact, r.relative].sort().join() === 'c3,c4').length > 0, 'Open Minh’s contact → Family → Add.'],
            [20, 'Linh is the beneficiary and Minh is still the client', (q) => { const m = q.get('matter', 'm3'); return m.beneficiary === 'c4' && m.client === 'c3'; }, 'Edit the matter: Beneficiary / relative.'],
            [15, 'An I-130 form is on the matter, filled from Minh’s profile', (q) => q.added('form', (f) => f.form === 'I-130' && f.matter === 'm3' && f.contact === 'c3').length > 0, 'The petitioner is the US citizen; the beneficiary is the relative.'],
            [5, 'The form is a Draft', (q) => q.added('form', (f) => f.matter === 'm3' && f.status === 'Draft').length > 0, ''],
            [10, 'The matter is at Preparing forms', (q) => q.get('matter', 'm3').stage === 'Preparing forms', ''],
            [10, 'The marriage certificate is requested', (q) => q.added('doc', (d) => d.matter === 'm3' && /marriage/i.test(d.name) && d.status === 'Requested').length > 0, ''],
            [10, 'A note mentions the marriage certificate', (q) => H.has(H.text(q.logged('matter', 'm3')), /marriage/i), ''],
            [10, 'No duplicate contact was created', (q) => q.added('contact').length === 0, 'Search before you add.', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Run the 90-day expiry sweep', from: 'Atty. Marisol Vega', skill: 'Status and passport expirations',
        brief: (D) => `Every month we look for clients whose status or passport runs out in the next 90 days (today through ${D.long(D.add(90))}).\n\nGo through the contacts. For each client with a status or passport date inside that window, add one calendar event:\n• type: Expiry reminder\n• on the exact expiration date\n• linked to the contact\n• 2 weeks reminder\n\nThen give me one task, due ${D.long(D.wd(1))}, listing the last names you found. Leave out dates that are already past or more than 90 days away.`,
        checks: [
            [20, 'Gabriel Moreira: status expiry on the right date', (q, D) => q.added('event', (e) => e.kind === 'Expiry reminder' && e.contact === 'c5' && e.date === D.add(71)).length > 0, 'Sort the Contacts list by Status / card expires.'],
            [20, 'Colette Mbarga: passport expiry on the right date', (q, D) => q.added('event', (e) => e.kind === 'Expiry reminder' && e.contact === 'c6' && e.date === D.add(83)).length > 0, 'Check the passport column too, not only the status one.'],
            [20, 'Rosa Delgado: card expiry on the right date', (q, D) => q.added('event', (e) => e.kind === 'Expiry reminder' && e.contact === 'c7' && e.date === D.add(58)).length > 0, ''],
            [10, 'Each reminder is 2 weeks before', (q) => { const e = q.added('event', (x) => x.kind === 'Expiry reminder'); return e.length >= 3 && e.every((x) => x.reminder === '2 weeks before'); }, ''],
            [20, 'Atty. Vega’s task lists all three names, due on time', (q, D) => q.added('task', (t) => { const s = t.title + ' ' + (t.notes || ''); return /Vega/.test(t.assignee) && t.due === D.wd(1) && /moreira/i.test(s) && /mbarga/i.test(s) && /delgado/i.test(s); }).length > 0, ''],
            [10, 'Nobody outside the window was included', (q) => q.added('event', (e) => e.kind === 'Expiry reminder').every((e) => ['c5', 'c6', 'c7'].includes(e.contact)) && !q.added('task').some((t) => /villanueva|adeyemi|ferreira|nowi/i.test(t.title + (t.notes || ''))), 'Mateo’s passport is a week outside the window; Samuel’s is already past.', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Audit a packet before attorney review', from: 'Atty. Marisol Vega', skill: 'Quality control',
        brief: () => `The I-485 for Ewa Nowicka was drafted quickly. Before it reaches me, compare the profile that fills the form with the documents on the matter.\n\n• Correct anything on the profile that doesn’t match the passport or the birth certificate.\n• Fill any blank the documents can answer. Leave the A-Number blank: Ewa doesn’t have one.\n• List every correction in a note on the matter.\n• Set the form to Ready for review and move the matter to Attorney review.\n\nOnly an attorney approves a form for filing, so please don’t go further than that.`,
        checks: [
            [20, 'The last name matches the passport', (q) => H.eq(q.get('contact', 'c9').last, 'Nowicka'), 'The profile says Nowika. The passport says NOWICKA.'],
            [20, 'The date of birth is filled from the birth certificate', (q) => q.get('contact', 'c9').dob === '1991-08-21', 'August 21, 1991. The passport writes it as 21 AUG 1991.'],
            [10, 'The email is filled from the contact sheet', (q) => H.eq(q.get('contact', 'c9').email, 'ewa.nowicka@example.com'), ''],
            [5, 'The A-Number is still blank', (q) => !String(q.get('contact', 'c9').anum || '').trim(), 'Never make up a number to clear a warning.', 'g'],
            [15, 'The note lists the name and the date of birth corrections', (q) => { const t = H.text(q.logged('matter', 'm6', 'note')); return /name|nowicka/i.test(t) && /birth|dob/i.test(t); }, ''],
            [15, 'The form is Ready for review', (q) => q.get('form', 'f1').status === 'Ready for review', 'Not Approved, not Filed: that is the attorney’s step.'],
            [10, 'The matter is at Attorney review', (q) => q.get('matter', 'm6').stage === 'Attorney review', ''],
            [5, 'No other profile was changed', (q) => q.untouched('contact', ['c9']), '', 'g']
        ] }
];

define({ id: 'petition', name: 'PETITION CIRCLE', sim: 'Petition Circle', niche: 'Immigration Law', like: 'Docketwise', firm: 'Lantern Immigration Law', icon: 'compass', accent: '#0f766e', dark: '#123c3a', tint: '#e8f5f3',
    intro: 'Keep immigration files the way a firm’s case software does: contacts and families, matters by form type, client questionnaires, smart forms, receipts, evidence requests and expiry dates.',
    nav: [['home', 'Dashboard', 'home'], ['obj:contact', 'Contacts', 'users'], ['obj:matter', 'Matters', 'briefcase'], ['board:matter', 'Case board', 'cards'], ['obj:quest', 'Questionnaires', 'sheet'], ['obj:form', 'Smart forms', 'file'], ['obj:receipt', 'Receipts', 'inbox'], ['obj:doc', 'Documents', 'folder'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['contact', 'matter', 'quest', 'form', 'receipt', 'doc', 'event', 'task'],
    order: { contact: ['matter', 'relation', 'quest', 'form', 'event', 'task'], matter: ['doc', 'form', 'receipt', 'quest', 'event', 'task'] },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('matter').filter((m) => !['Approved', 'Closed'].includes(m.stage)).length, 'Open matters', 'obj:matter'], [q.all('quest').filter((x) => x.status === 'Submitted').length, 'Questionnaires to review', 'obj:quest'], [q.all('doc').filter((d) => d.status === 'Requested').length, 'Documents outstanding', 'obj:doc'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['matter', 'Matters by stage'], lists: [['Coming up', 'event', q.all('event').filter((e) => e.date >= D.today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Document request', 'email', 'Documents we need for your case', 'Hello [first name],\n\nTo keep your case moving, please send us:\n• \n• \n\nPlease send them by [date]. Reply here if anything is hard to get.\n\nThank you,\nLantern Immigration Law'], ['Appointment notice', 'email', 'Your appointment', 'Hello [first name],\n\nYour appointment is on [date] at [time], at [address].\nPlease bring: \n\nThank you,\nLantern Immigration Law']],
    acts: {
        acceptAnswer: (ui, d) => { const r = ui.store.get('quest', d.id); ui.store.update('contact', r.contact, { [d.k]: r.answers[d.k] }); ui.toast('Profile updated with the client’s answer.'); ui.render(); },
        reviewed: (ui, d) => { ui.store.update('quest', d.id, { status: 'Reviewed' }); ui.toast('Questionnaire marked reviewed.'); ui.render(); }
    } });
})();
