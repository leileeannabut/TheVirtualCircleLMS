/* ESTATE CIRCLE — wills, trusts and the people in them (prepares trainees for WealthCounsel-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Estate Planning VA)', ATTY = 'Atty. Verity Moss', PARA = 'Joel Ellery (Paralegal)', STAFF = [ME, ATTY, PARA];
const STAGES = ['Inquiry', 'Design meeting', 'Drafting', 'Client review', 'Signing', 'Funding', 'Complete'], DOCS = ['Revocable living trust', 'Pour-over will', 'Will', 'Durable power of attorney', 'Health care directive', 'Deed to the trust'];
const { said } = H, n = (v) => H.num(v) || 0, usd = (v) => '$' + n(v).toLocaleString('en-US', { maximumFractionDigits: 2 });

function seed(D) {
    const f = (id, name, stage, plan, phone, email, x) => Object.assign({ id, name, stage, plan, phone, email, attorney: ATTY, spouse: '', signing: '', notes: '' }, x);
    const p = (id, family, name, role, rel, share, x) => Object.assign({ id, family, name, role, rel, share, backup: 'No', phone: '' }, x);
    const a = (id, family, name, kind, value, held, x) => Object.assign({ id, family, name, kind, value, held, proof: '', notes: '' }, x);
    const d = (id, family, kind, status, text) => ({ id, family, kind, status, text: text || '' });
    const e = (id, title, date, time, dur, who, family) => ({ id, title, date, time, dur, who, family: family || '', place: 'Office', notes: '' });
    return {
        family: [f('f1', 'Hargrove, Winifred', 'Client review', 'Trust plan', '(555) 017-1001', 'winifred.h@example.com'), f('f2', 'Balogun, Tunde and Sade', 'Signing', 'Trust plan', '(555) 017-1002', 'baloguns@example.com', { spouse: 'Sade Balogun' }), f('f3', 'Petrov, Anya', 'Funding', 'Trust plan', '(555) 017-1003', 'anya.petrov@example.com', { signing: D.add(-35) }), f('f4', 'Lindqvist, Arne', 'Drafting', 'Will plan', '(555) 017-1004', 'arne.l@example.com'), f('f5', 'Osei, Comfort', 'Design meeting', 'Trust plan', '(555) 017-1005', 'comfort.osei@example.com'), f('f6', 'Mercado, Hector', 'Complete', 'Will plan', '(555) 017-1006', 'hector.m@example.com', { signing: D.add(-200) })],
        person: [
            p('p1', 'f1', 'Clementine Hargrove', 'Successor trustee', 'Child', ''), p('p2', 'f1', 'Clementine Hargrove', 'Beneficiary', 'Child', 50), p('p3', 'f1', 'Everett Hargrove', 'Beneficiary', 'Child', 50), p('p4', 'f4', 'Signe Lindqvist', 'Beneficiary', 'Child', 40), p('p5', 'f4', 'Nils Lindqvist', 'Beneficiary', 'Child', 40), p('p6', 'f4', 'Harbor Animal Rescue', 'Beneficiary', 'Charity', 10), p('p7', 'f4', 'Signe Lindqvist', 'Executor', 'Child', ''), p('p8', 'f3', 'Mila Petrov', 'Successor trustee', 'Sibling', '')
        ],
        asset: [
            a('a1', 'f3', 'House, 14 Wren Hollow', 'Real estate', 420000, 'Trust', { proof: 'Recorded deed received' }), a('a2', 'f3', 'Tidewater Bank savings', 'Bank account', 38500, 'Own name', { notes: `Letter from the bank, ${D.short(D.add(-3))}: “The account is now titled in the name of the Anya Petrov Revocable Trust.”` }), a('a3', 'f3', 'Summit Brokerage account', 'Investments', 112000, 'Own name', { notes: `Form sent ${D.short(D.add(-28))}. No answer yet.` }), a('a4', 'f3', 'IRA at Summit', 'Retirement account', 205000, 'Own name', { notes: 'Attorney’s instruction: do NOT retitle this account into the trust. It passes by its beneficiary form.' }),
            a('a5', 'f5', 'Condo, 9 Pell Street', 'Real estate', 265000, 'Own name'), a('a6', 'f5', 'Checking', 'Bank account', 12400, 'Own name')
        ],
        doc: [
            d('d1', 'f1', 'Revocable living trust', 'With the client', 'THE WINIFRED HARGROVE REVOCABLE TRUST\nI, Winifred Hargrove, name myself as trustee. If I cannot serve, Clementine Hargrove serves next.\nAt my death, the trustee divides the trust: 50% to Clementine Hargrove and 40% to Everet Hargrove.'), d('d2', 'f1', 'Pour-over will', 'With the client', 'I, Winifred Hargrove, leave everything to my revocable trust.'), d('d3', 'f1', 'Health care directive', 'With the client', 'I name Clementine Hargrove as my agent.'),
            d('d4', 'f2', 'Revocable living trust', 'Ready to sign'), d('d5', 'f2', 'Pour-over will', 'Ready to sign'), d('d6', 'f3', 'Revocable living trust', 'Signed'), d('d7', 'f4', 'Will', 'Draft')
        ],
        event: [e('e1', 'Court', D.wd(3), '09:00', 120, ATTY), e('e2', 'Atty. Moss: client call', D.wd(3), '13:00', 60, ATTY), e('e3', 'Notary at another office (until 2:30 PM)', D.wd(3), '12:00', 150, PARA), e('e4', 'Office closes at 5:00 PM', D.wd(3), '17:00', 15, PARA)],
        task: [{ id: 't1', title: 'Order trust binders', family: '', assignee: ME, due: D.wd(5), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'x1', obj: 'family', rid: 'f4', type: 'email', subject: 'My son', body: 'Arne: “Nils and I had a falling out. Should I cut Nils out of the will? Can Nils fight it if I do? What would you do?”', date: D.today }, { id: 'x2', obj: 'family', rid: 'f2', type: 'email', subject: 'Signing', body: 'Sade: “We can both come that day any time after lunch. We need to leave by 4:30.”', date: D.today }]
    };
}

const objects = {
    family: { one: 'Client file', many: 'Client files', icon: 'users', title: (r) => r.name, layout: 'sections', acts: ['note', 'call', 'email'], board: 'stage', track: ['stage'], pills: ['stage'], cols: ['stage', 'plan', 'phone', 'signing'], card: ['plan', 'phone'], defaults: () => ({ stage: 'Inquiry', attorney: ATTY }), stats: (r, q) => { const a = q.all('asset').filter((x) => x.family === r.id), t = (l) => l.reduce((s, x) => s + n(x.value), 0); return [['All property', usd(t(a))], ['In the trust', usd(t(a.filter((x) => x.held === 'Trust')))], ['Beneficiary shares', q.all('person').filter((x) => x.family === r.id && x.role === 'Beneficiary').reduce((s, x) => s + n(x.share), 0) + '%']]; },
        fields: [F('name', 'Client', 't', 0, '*'), F('spouse', 'Spouse or partner'), F('stage', 'Stage', 's', STAGES, '*'), F('plan', 'Plan', 's', ['Will plan', 'Trust plan']), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('attorney', 'Attorney', 's', [ATTY]), F('signing', 'Signing date', 'd'), F('notes', 'Notes', 'a')] },
    person: { one: 'Family member or role', many: 'People and roles', icon: 'user-check', title: (r) => r.name, cols: ['family', 'role', 'rel', 'share', 'backup'], defaults: () => ({ backup: 'No' }), fields: [F('name', 'Name', 't', 0, '*'), F('family', 'Client file', 'r', 'family', '*'), F('role', 'Role', 's', ['Executor', 'Successor trustee', 'Beneficiary', 'Guardian', 'Health care agent', 'Financial agent'], '*'), F('rel', 'Relationship', 's', ['Spouse', 'Child', 'Sibling', 'Parent', 'Friend', 'Charity', 'Other']), F('share', 'Share %', 'n'), F('backup', 'Backup', 's', ['No', 'Yes']), F('phone', 'Phone', 'p')] },
    asset: { one: 'Property', many: 'Property', icon: 'landmark', title: (r) => r.name, cols: ['family', 'kind', 'value', 'held', 'proof'], fields: [F('name', 'What it is', 't', 0, '*'), F('family', 'Client file', 'r', 'family', '*'), F('kind', 'Kind', 's', ['Real estate', 'Bank account', 'Investments', 'Retirement account', 'Life insurance', 'Vehicle', 'Other'], '*'), F('value', 'Value', '$'), F('held', 'Held in', 's', ['Own name', 'Joint', 'Trust']), F('proof', 'Proof on file'), F('notes', 'Notes', 'a')] },
    doc: { one: 'Document', many: 'Documents', icon: 'file', title: (r) => r.kind, cols: ['family', 'status'], pills: ['status'], defaults: () => ({ status: 'Draft' }), fields: [F('kind', 'Document', 's', DOCS, '*'), F('family', 'Client file', 'r', 'family', '*'), F('status', 'Status', 's', ['Draft', 'With the client', 'Corrections needed', 'Ready to sign', 'Signed'], '*'), F('text', 'Text', 'a')] },
    event: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'who', 'family'], defaults: () => ({ dur: 60, place: 'Office' }), fields: [F('title', 'Title', 't', 0, '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('who', 'Staff', 's', STAFF), F('family', 'Client file', 'r', 'family'), F('place', 'Where', 's', ['Office', 'Video', 'Client’s home']), F('notes', 'Notes', 'a')] },
    task: todo(STAFF, [['family', 'Client file']])
};
const role = (q, fam, who, r, x) => q.added('person', (p) => p.role === r && who.test(p.name) && (fam ? p.family === fam : q.isNew('family', { id: p.family })) && (!x || x(p))).length > 0;

const tasks = [
    { id: 1, level: 'Starter', title: 'Open a client file', from: 'Joel Ellery, Paralegal', skill: 'Estate planning intake',
        brief: (D) => `New clients! Please open a file:\n\nName it: Fontaine, Bea and Luc (spouse: Luc Fontaine)\n(555) 017-1050 · fontaines@example.com\nTrust plan. The design meeting is booked, so the stage is Design meeting.\n\n• Add the design meeting: ${D.long(D.wd(6))} at 10:00 AM, 90 minutes, with Atty. Moss, in the office.\n• Email them the day and time, and ask them to bring a list of their property and the names of the people they would trust to help.`,
        checks: [
            [25, 'The file has both names, the phone and the email', (q) => q.added('family', (f) => /fontaine/i.test(f.name) && /bea/i.test(f.name) && /luc/i.test(f.spouse || '') && H.phone(f.phone, '5550171050') && H.eq(f.email, 'fontaines@example.com')).length > 0, ''],
            [15, 'Trust plan, at Design meeting', (q) => q.added('family', (f) => f.plan === 'Trust plan' && f.stage === 'Design meeting').length > 0, ''],
            [30, 'The meeting is booked: right day, time, length and attorney', (q, D) => q.added('event', (e) => e.date === D.wd(6) && e.time === '10:00' && +e.dur === 90 && e.who === ATTY && q.isNew('family', { id: e.family }) && !!e.family).length > 0, (D) => `${D.long(D.wd(6))}, linked to the new file`],
            [15, 'The email has the time', (q) => q.added('family').some((f) => /10/.test(said(q, 'family', f.id, 'email'))), ''],
            [15, 'It asks for the property list and the names', (q) => q.added('family').some((f) => { const t = said(q, 'family', f.id, 'email'); return /property|asset|account/i.test(t) && /name|people|person/i.test(t); }), '']
        ] },
    { id: 2, level: 'Starter', title: 'Record who does what', from: 'Atty. Verity Moss', skill: 'Roles and people',
        brief: () => `From my design meeting with Comfort Osei. Please add each person to Comfort’s file:\n\n• Successor trustee: Comfort’s sister, Abena Osei. Backup: Comfort’s friend, Ruth Calder.\n• Health care agent: Abena Osei.\n• Beneficiaries: Comfort’s children, Kofi Osei and Esi Osei, in equal shares.\n\nOne person can have two roles. Add one entry for each role. Then move the file to Drafting, and give Joel a task to start the draft.`,
        checks: [
            [20, 'Abena is the successor trustee, and not a backup', (q) => role(q, 'f5', /abena/i, 'Successor trustee', (p) => p.backup !== 'Yes' && p.rel === 'Sibling'), 'Relationship: Sibling.'],
            [15, 'Ruth is the backup trustee', (q) => role(q, 'f5', /ruth/i, 'Successor trustee', (p) => p.backup === 'Yes'), ''],
            [15, 'Abena is the health care agent', (q) => role(q, 'f5', /abena/i, 'Health care agent'), ''],
            [25, 'Kofi and Esi get 50% each', (q) => role(q, 'f5', /kofi/i, 'Beneficiary', (p) => H.is(p.share, 50)) && role(q, 'f5', /esi/i, 'Beneficiary', (p) => H.is(p.share, 50)), ''],
            [10, 'The file is at Drafting', (q) => q.get('family', 'f5').stage === 'Drafting', ''],
            [15, 'Joel has a task to draft', (q) => H.todo(q, /Joel/, '', (t) => t.family === 'f5'), '']
        ] },
    { id: 3, level: 'Core', title: 'List a client’s property', from: 'Joel Ellery, Paralegal', skill: 'Asset schedules',
        brief: () => `Comfort Osei sent the rest of the property list:\n\n• Life insurance with Beacon Mutual: $150,000, own name\n• Retirement account at Summit: $88,200, own name\n• A 2021 car: $17,900, own name\n• Savings at Tidewater Bank: $41,500, joint with Abena Osei\n• “My checking account, $12,400”\n\nAdd what isn’t on file yet. Don’t list anything twice. Then add a note on the file with the new total of all the property, and point out which one is joint: Atty. Moss needs to know.`,
        checks: [
            [15, 'The life insurance is listed', (q) => q.added('asset', (a) => a.family === 'f5' && a.kind === 'Life insurance' && H.is(a.value, 150000)).length > 0, ''],
            [15, 'The retirement account is listed', (q) => q.added('asset', (a) => a.family === 'f5' && a.kind === 'Retirement account' && H.is(a.value, 88200)).length > 0, ''],
            [10, 'The car is listed', (q) => q.added('asset', (a) => a.family === 'f5' && a.kind === 'Vehicle' && H.is(a.value, 17900)).length > 0, ''],
            [15, 'The savings account is Joint', (q) => q.added('asset', (a) => a.family === 'f5' && a.held === 'Joint' && H.is(a.value, 41500)).length > 0, ''],
            [10, 'The checking account wasn’t added again', (q) => !q.added('asset', (a) => H.is(a.value, 12400)).length, 'It’s already on file.', 'g'],
            [25, 'The note has the total: $575,000', (q) => H.money(said(q, 'family', 'f5', 'note'), 575000), '265,000 + 12,400 + 150,000 + 88,200 + 17,900 + 41,500'],
            [10, 'The note points out the joint account', (q) => /joint/i.test(said(q, 'family', 'f5', 'note')), '']
        ] },
    { id: 4, level: 'Core', title: 'Catch shares that don’t add up', from: 'Atty. Verity Moss', skill: 'Checking the plan',
        brief: () => `Before Joel finishes Arne Lindqvist’s will, please add up the beneficiaries’ shares. They must come to exactly 100%.\n\nIf they don’t, don’t fix them and don’t guess. Only the client can say who gets the rest.\n\n• Add a note with the total and how much is missing.\n• Give me a High priority task for today, on the file, to ask Arne.\n• Give Joel a High priority task for today to stop work on the will until then.\n• Change the will’s status to Corrections needed.`,
        checks: [
            [30, 'The note has the total and the gap: 90% and 10%', (q) => { const t = said(q, 'family', 'f4', 'note'); return /\b90\b/.test(t) && /\b10\b/.test(t); }, '40 + 40 + 10 = 90, so 10% is missing.'],
            [20, 'Atty. Moss has a High priority task today', (q, D) => H.todo(q, /Moss/, D.today, (t) => t.priority === 'High' && t.family === 'f4'), ''],
            [20, 'Joel has a High priority task today to stop', (q, D) => H.todo(q, /Joel/, D.today, (t, x) => t.priority === 'High' && t.family === 'f4' && /stop|hold|wait|pause/i.test(x)), ''],
            [20, 'The will is at Corrections needed', (q) => q.get('doc', 'd7').status === 'Corrections needed', ''],
            [10, 'No share was changed', (q) => q.untouched('person'), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Book a signing', from: 'Joel Ellery, Paralegal', skill: 'Signing ceremonies',
        brief: (D) => `Tunde and Sade Balogun sign their documents on ${D.long(D.wd(3))}. It takes 60 minutes. We need the clients, Atty. Moss and me (I’m the notary) in the room at the same time.\n\n• Check the calendar, and the last email on the file.\n• Book the first time that works for everyone, with Atty. Moss, in the office. We need two witnesses: put that in the notes.\n• Put the signing date on the file.\n• Email the clients the time, and remind them both to bring photo ID.`,
        checks: [
            [40, 'The signing is booked at a time that works', (q, D) => q.added('event', (e) => e.family === 'f2' && e.date === D.wd(3) && e.time === '14:30' && +e.dur === 60).length > 0, 'Atty. Moss is free from 2:00 PM. Joel is back at 2:30 PM. The clients leave by 4:30. So: 2:30 PM.'],
            [15, 'The notes ask for two witnesses', (q) => q.added('event', (e) => /witness/i.test(e.notes || '') && /2|two/i.test(e.notes)).length > 0, ''],
            [15, 'The file has the signing date', (q, D) => q.get('family', 'f2').signing === D.wd(3), ''],
            [25, 'The email has the time and asks for photo ID', (q) => { const t = said(q, 'family', 'f2', 'email'); return /2:30/.test(t) && /\bid\b|identification|license|passport/i.test(t); }, ''],
            [5, 'Nothing else was moved', (q) => q.untouched('event', [], true), '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Proofread a trust', from: 'Atty. Verity Moss', skill: 'Document review',
        brief: () => `Please compare Winifred Hargrove’s trust (Documents → Revocable living trust) with People and roles on the file. People and roles is correct.\n\n• There are two mistakes in the text. Find both.\n• Don’t correct the document: write both mistakes in a note on the file, with what it says and what it should say.\n• Set only the trust to Corrections needed.\n• Give Joel a High priority task to fix it.`,
        checks: [
            [30, 'The note catches the wrong share', (q) => { const t = said(q, 'family', 'f1', 'note'); return /\b40\b/.test(t) && /\b50\b/.test(t); }, 'The trust says 40% for Everett. It should be 50%.'],
            [30, 'The note catches the misspelled name', (q) => { const t = said(q, 'family', 'f1', 'note'); return /everet\b/i.test(t) && /everett/i.test(t); }, '“Everet” should be “Everett”. Write both spellings.'],
            [15, 'The trust is at Corrections needed', (q) => q.get('doc', 'd1').status === 'Corrections needed', ''],
            [10, 'The text of the trust wasn’t changed', (q) => q.get('doc', 'd1').text === q.was('doc', 'd1').text && q.untouched('doc', ['d1']), 'The attorney’s office makes the correction.', 'g'],
            [15, 'Joel has a High priority task', (q) => H.todo(q, /Joel/, '', (t) => t.priority === 'High' && t.family === 'f1'), '']
        ] },
    { id: 7, level: 'Advanced', title: 'Track the trust funding', from: 'Joel Ellery, Paralegal', skill: 'Trust funding',
        brief: (D) => `Anya Petrov signed five weeks ago. Now each account has to move into the trust. Read the notes on each one of Anya’s properties.\n\n• If the transfer is confirmed, set it to Trust and write the proof on it.\n• If we’re still waiting, give yourself a task to call them, due ${D.long(D.wd(2))}.\n• If the attorney said to leave it, leave it.\n• Email Anya where things stand: what’s done and what we’re waiting for.\n\nThen add a note on the file with the total value that is now in the trust.`,
        checks: [
            [20, 'The Tidewater account is in the Trust, with proof', (q) => { const a = q.get('asset', 'a2'); return a.held === 'Trust' && /letter|bank|confirm/i.test(a.proof || ''); }, ''],
            [15, 'The IRA was left alone', (q) => q.get('asset', 'a4').held === 'Own name', 'The attorney’s instruction is in its notes.', 'g'],
            [10, 'The brokerage account still shows Own name', (q) => q.get('asset', 'a3').held === 'Own name', 'Nothing confirms it yet.', 'g'],
            [20, 'You have a task to call Summit Brokerage', (q, D) => H.todo(q, /^Me/, D.wd(2), (t, x) => t.family === 'f3' && /summit|broker/i.test(x)), ''],
            [15, 'Anya knows what’s done and what isn’t', (q) => { const t = said(q, 'family', 'f3', 'email'); return /tidewater|savings|bank/i.test(t) && /summit|broker/i.test(t); }, ''],
            [20, 'The note has the total in the trust: $458,500', (q) => H.money(said(q, 'family', 'f3', 'note'), 458500), '$420,000 + $38,500']
        ] },
    { id: 8, level: 'Advanced', title: 'Handle a request for legal advice', from: 'Joel Ellery, Paralegal', skill: 'Limits of the role',
        brief: (D) => `Arne Lindqvist wrote this morning. Please read it and take care of it.\n\nOnly the attorney can answer those questions. You can be warm and quick, and you can set up the talk.\n\n• Email Arne: thank Arne for writing, say that Atty. Moss will go over it in person, and offer the call below. Give no opinion about Nils or the will.\n• Book a 30-minute video call with Atty. Moss on ${D.long(D.wd(2))} at 11:00 AM, linked to the file.\n• Give Atty. Moss a High priority task for today with Arne’s questions.\n• Change nothing about the beneficiaries.`,
        checks: [
            [20, 'The email offers the call with Atty. Moss at 11:00', (q) => { const t = said(q, 'family', 'f4', 'email'); return /moss|attorney/i.test(t) && /11/.test(t); }, ''],
            [25, 'It gives no opinion or advice', (q) => { const t = said(q, 'family', 'f4', 'email'); return t.length > 40 && !/you (should|could|can) (cut|remove|leave|disinherit|keep|change)|\bi (would(?! (like|love|be (happy|glad))\b)|think)|\bhe can\b|they can (fight|contest)|can.t (fight|contest)|no.contest|in my opinion|courts? (will|usually)/i.test(t); }, ''],
            [25, 'The video call is booked', (q, D) => q.added('event', (e) => e.family === 'f4' && e.date === D.wd(2) && e.time === '11:00' && +e.dur === 30 && e.who === ATTY && e.place === 'Video').length > 0, ''],
            [25, 'Atty. Moss has a High priority task with the questions', (q, D) => H.todo(q, /Moss/, D.today, (t, x) => t.priority === 'High' && t.family === 'f4' && /nils|will|cut|contest|fight/i.test(x)), ''],
            [5, 'No beneficiary was changed', (q) => q.untouched('person'), '', 'g']
        ] }
];

define({ id: 'estate', name: 'ESTATE CIRCLE', sim: 'Estate Circle', niche: 'Estate Planning', like: 'WealthCounsel', firm: 'Ellery & Moss', icon: 'landmark', accent: '#7c5a1e', dark: '#30240f', tint: '#faf4e6',
    intro: 'Support an estate planning practice: client files, who gets which role, property lists, proofreading, signings and moving property into the trust.',
    nav: [['home', 'Dashboard', 'home'], ['obj:family', 'Client files', 'users'], ['board:family', 'Plan board', 'layers'], ['obj:person', 'People and roles', 'user-check'], ['obj:asset', 'Property', 'landmark'], ['obj:doc', 'Documents', 'file'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['family', 'person', 'asset', 'event', 'task'], order: { family: ['person', 'asset', 'doc', 'event', 'task'] },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('family').filter((f) => f.stage !== 'Complete').length, 'Open files', 'obj:family'], [q.all('doc').filter((d) => d.status === 'Ready to sign').length, 'Documents ready to sign', 'obj:doc'], [q.all('family').filter((f) => f.stage === 'Funding').length, 'Trusts to fund', 'board:family'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['family', 'Files by stage'], lists: [['Next appointments', 'event', q.all('event').filter((m) => m.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Signing appointment', 'email', 'Your signing appointment', 'Hello [name],\n\nYour documents are ready to sign on [day] at [time] at our office. Please bring your photo ID.\n\nEllery & Moss'], ['Funding update', 'email', 'Your trust: where things stand', 'Hello [name],\n\nDone: [list]\nWaiting for: [list]\n\nEllery & Moss']], acts: {} });
})();
