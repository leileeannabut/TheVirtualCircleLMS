/* CLAIMANT CIRCLE — thousands of claimants, one product at a time (prepares trainees for Litify-type systems). People, products and cases are fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Mass Tort VA)', JO = 'Joanna Finch (Case manager)', ATTY = 'Atty. Amos Harrow', STAFF = [ME, JO, ATTY];
const ST = ['New inquiry', 'Qualified', 'Signed', 'Records ordered', 'Fact sheet', 'Filed', 'Does not qualify'];
const name = (r) => [r.first, r.last].filter(Boolean).join(' '), { said } = H;

function seed(D) {
    const c = (id, first, last, dob, tort, from, to, dx, dxdate, status, x) => Object.assign({ id, first, last, dob, tort, from, to, dx, dxdate, status, phone: `(555) 016-10${id.slice(1).padStart(2, '0')}`, email: `${first}.${last}@example.com`.toLowerCase(), firm: 'No', seen: D.add(-8), source: 'Web form', notes: '' }, x);
    const d = (id, claimant, kind, status, x) => Object.assign({ id, claimant, kind, status, from: '', sent: '', due: '', notes: '' }, x);
    return {
        campaign: [{ id: 't1', name: 'ClearVein port', status: 'Taking claims', minmonths: 6, injury: 'Infection or blood clot', since: D.add(-2900), notes: 'The port was in place 6 months or more. The infection or blood clot was diagnosed while it was in place. No other lawyer on this claim.' }, { id: 't2', name: 'Dravex tablets', status: 'Taking claims', minmonths: 12, injury: 'Liver injury', since: D.add(-3600), notes: 'Took Dravex 12 months or more. Diagnosed liver injury after starting it. No other lawyer on this claim.' }, { id: 't3', name: 'HydroSoft relaxer', status: 'Closed to new claims', minmonths: 24, injury: 'Not taking claims', since: '', notes: 'Closed.' }],
        claimant: [
            c('c1', 'Delphine', 'Marsh', '1961-04-02', 't2', D.add(-1500), D.add(-700), 'Liver injury', D.add(-800), 'New inquiry'), c('c2', 'Ivo', 'Brandt', '1972-08-19', 't2', D.add(-600), D.add(-420), 'Liver injury', D.add(-400), 'New inquiry'), c('c3', 'Rosalind', 'Teague', '1958-12-11', 't2', D.add(-2000), D.add(-300), 'Liver injury', D.add(-310), 'New inquiry', { firm: 'Yes', notes: 'Said on the form: “I signed with another firm last month, but they never call.”' }),
            c('c4', 'Osman', 'Kaya', '1966-02-27', 't1', D.add(-1100), D.add(-500), 'Blood clot', D.add(-560), 'Signed', { seen: D.add(-3) }), c('c5', 'Lorna', 'Whitby', '1949-07-08', 't1', D.add(-1300), D.add(-900), 'Infection', D.add(-950), 'Signed', { seen: D.add(-5) }), c('c6', 'Lorna', 'Whitbey', '1949-07-08', 't1', '', '', 'Infection', '', 'New inquiry', { phone: '(555) 016-1055', source: 'Phone', seen: D.add(-1), notes: 'Caller says they already signed with us. New phone number.' }),
            c('c7', 'Percy', 'Adeyemi', '1955-10-30', 't2', D.add(-2200), D.add(-900), 'Liver injury', D.add(-1000), 'Fact sheet'), c('c8', 'Gwen', 'Salazar', '1970-01-15', 't1', D.add(-900), D.add(-420), 'Infection', D.add(-500), 'Records ordered', { seen: D.add(-52) }), c('c9', 'Hollis', 'Boone', '1963-05-21', 't2', D.add(-1900), D.add(-800), 'Liver injury', D.add(-850), 'Records ordered', { seen: D.add(-12) }), c('c10', 'Miriam', 'Voss', '1968-09-04', 't1', D.add(-1000), D.add(-600), 'Blood clot', D.add(-640), 'Signed', { seen: D.add(-41) }),
            c('c11', 'Emmett', 'Cole', '1952-03-12', 't1', D.add(-1400), D.add(-1000), 'Blood clot', D.add(-1050), 'Filed', { seen: D.add(-20) }), c('c12', 'Anton', 'Reyes', '1947-11-02', 't2', D.add(-2100), D.add(-900), 'Liver injury', D.add(-930), 'Filed', { seen: D.add(-15) })
        ],
        doc: [
            d('d1', 'c4', 'Signed medical authorization', 'Received', { sent: D.add(-10) }), d('d2', 'c4', 'Retainer agreement', 'Received', { sent: D.add(-10) }), d('d3', 'c10', 'Signed medical authorization', 'Requested', { sent: D.add(-41), notes: 'Not signed yet.' }), d('d4', 'c7', 'Notice of missing items', 'Received', { sent: D.add(-2), notes: `Notice dated ${D.long(D.add(-2))}. The fact sheet is missing: (1) the name of the pharmacy, and (2) a signature on page 9. Cure within 21 days of the date of the notice.` }), d('d5', 'c8', 'Hospital records', 'Requested', { from: 'Tansy Creek Hospital', sent: D.add(-25), due: D.add(-11) }), d('d6', 'c5', 'Signed medical authorization', 'Received', { sent: D.add(-30) })
        ],
        task: [{ id: 'k1', title: 'Order more prepaid envelopes', claimant: '', assignee: ME, due: D.wd(4), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'claimant', rid: 'c12', type: 'email', subject: 'My father', body: 'From Dario Reyes: “I am writing for my dad, Anton Reyes. He passed away on Sunday. I don’t know what happens with the case now, or if we still get anything. Please tell me what to do.”', date: D.today }]
    };
}

const objects = {
    claimant: { one: 'Claimant', many: 'Claimants', icon: 'users', title: name, layout: 'three', acts: ['note', 'call', 'email', 'text'], mergeable: true, board: 'status', track: ['status', 'firm'], pills: ['status'], cols: ['tort', 'status', 'dx', 'from', 'to', 'seen'], card: ['tort', 'dx', 'seen'], defaults: (D) => ({ status: 'New inquiry', firm: 'No', seen: D.today }), sub: (r, q) => q.title('campaign', r.tort),
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('dob', 'Date of birth', 'd'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('source', 'Source', 's', ['Web form', 'Phone', 'Referral', 'TV ad']), F('tort', 'Campaign', 'r', 'campaign', '*'), F('from', 'First used', 'd'), F('to', 'Last used', 'd'), F('dx', 'Injury'), F('dxdate', 'Diagnosed', 'd'), F('firm', 'Has another lawyer', 's', ['No', 'Yes']), F('status', 'Status', 's', ST, '*'), F('seen', 'Last contact', 'd'), F('notes', 'Notes', 'a')],
        views: [['All', () => true], ['To screen', (r) => r.status === 'New inquiry'], ['No contact in 30 days', (r, q, D) => !!r.seen && r.seen < D.add(-30) && r.status !== 'Does not qualify']] },
    campaign: { one: 'Campaign', many: 'Campaigns', icon: 'flag', title: (r) => r.name, cols: ['status', 'minmonths', 'injury'], pills: ['status'], fields: [F('name', 'Name', 't', 0, '*'), F('status', 'Status', 's', ['Taking claims', 'Closed to new claims']), F('minmonths', 'Months of use needed', 'n'), F('injury', 'Injury'), F('since', 'Sold since', 'd'), F('notes', 'Who qualifies', 'a')] },
    doc: { one: 'Document', many: 'Records and documents', icon: 'file', title: (r) => r.kind, cols: ['claimant', 'from', 'status', 'sent', 'due'], pills: ['status'], defaults: (D) => ({ status: 'Requested', sent: D.today }), fields: [F('kind', 'Document', 's', ['Retainer agreement', 'Signed medical authorization', 'Hospital records', 'Pharmacy records', 'Notice of missing items', 'Plaintiff fact sheet'], '*'), F('claimant', 'Claimant', 'r', 'claimant', '*'), F('from', 'From'), F('status', 'Status', 's', ['Requested', 'Received'], '*'), F('sent', 'Date', 'd'), F('due', 'Follow up on', 'd'), F('notes', 'Notes', 'a')] },
    task: todo(STAFF, [['claimant', 'Claimant']])
};

const tasks = [
    { id: 1, level: 'Starter', title: 'Take in a new claimant', from: 'Joanna Finch, Case manager', skill: 'Mass tort intake',
        brief: (D) => `I took this call. Please enter it:\n\nCORA LINDEN, born 02/18/1959\n(555) 016-1050 · cora.linden@example.com\nHad a ClearVein port from ${D.long(D.add(-1200))} to ${D.long(D.add(-800))}\nBlood clot, diagnosed ${D.long(D.add(-850))}\nNo other lawyer\n\n• Source is Phone. Leave the status at New inquiry: screening comes next.\n• Add a note: Cora’s spouse can’t be told about the claim. Please keep that on the record.\n• Give me a task to screen Cora, due ${D.long(D.wd(1))}.`,
        checks: [
            [20, 'Cora is a claimant with the right date of birth, phone and email', (q) => q.added('claimant', (c) => H.eq(name(c), 'Cora Linden') && c.dob === '1959-02-18' && H.phone(c.phone, '5550161050') && H.eq(c.email, 'cora.linden@example.com')).length > 0, ''],
            [15, 'The campaign is ClearVein port', (q) => q.added('claimant', (c) => c.tort === 't1').length > 0, ''],
            [25, 'The three dates are right', (q, D) => q.added('claimant', (c) => c.from === D.add(-1200) && c.to === D.add(-800) && c.dxdate === D.add(-850)).length > 0, 'First used, last used and diagnosed.'],
            [10, 'A blood clot, by phone, still a New inquiry', (q) => q.added('claimant', (c) => /clot/i.test(c.dx || '') && c.source === 'Phone' && c.status === 'New inquiry').length > 0, ''],
            [15, 'The privacy note is on the record', (q) => q.added('claimant').some((c) => /spouse|husband|wife|partner/i.test(said(q, 'claimant', c.id, 'note') + (c.notes || ''))), ''],
            [15, 'Joanna has a task to screen Cora', (q, D) => H.todo(q, /Joanna/, D.wd(1), (t) => q.isNew('claimant', { id: t.claimant }) && !!t.claimant), '']
        ] },
    { id: 2, level: 'Core', title: 'Screen three inquiries', from: 'Joanna Finch, Case manager', skill: 'Qualifying claims',
        brief: () => `Delphine Marsh, Ivo Brandt and Rosalind Teague asked about Dravex. Open the Dravex campaign, read who qualifies, and check each person.\n\n• Meets every rule → Qualified.\n• Misses any rule → Does not qualify, with a note that says which rule.\n• Give me one task for each person who qualifies, due today, to send the agreement.\n\nWe never tell a person if they have a case. Don’t contact anyone.`,
        checks: [
            [20, 'Delphine is Qualified', (q) => q.get('claimant', 'c1').status === 'Qualified', 'About 26 months of use, diagnosed after starting, no other lawyer.'],
            [20, 'Ivo does not qualify', (q) => q.get('claimant', 'c2').status === 'Does not qualify', 'About 6 months of use. The rule is 12.'],
            [20, 'Rosalind does not qualify', (q) => q.get('claimant', 'c3').status === 'Does not qualify', 'Another firm already has this claim.'],
            [20, 'Each no has the reason in a note', (q) => /month|12|six|6|long|short/i.test(said(q, 'claimant', 'c2', 'note')) && /lawyer|firm|attorney|represent/i.test(said(q, 'claimant', 'c3', 'note')), ''],
            [15, 'Joanna has a task for Delphine only', (q, D) => H.todo(q, /Joanna/, D.today, (t) => t.claimant === 'c1') && !q.added('task', (t) => ['c2', 'c3'].includes(t.claimant)).length, ''],
            [5, 'Nobody was contacted', (q) => ['c1', 'c2', 'c3'].every((c) => !q.logged('claimant', c, ['call', 'email', 'text']).length), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Order medical records', from: 'Joanna Finch, Case manager', skill: 'Records at scale',
        brief: (D) => `Osman Kaya and Miriam Voss are both Signed. Order records for whoever is ready: we can’t ask for anyone’s records without a received, signed medical authorization. Check the documents.\n\nFor the one who is ready:\n• Add a request for Hospital records from Tansy Creek Hospital, and one for Pharmacy records from Corner Lane Pharmacy, both sent today.\n• Follow up on each one in 14 days: ${D.long(D.add(14))}.\n• Move the claimant to Records ordered.\n\nFor the one who isn’t ready: email a friendly reminder to sign the authorization, and order nothing.`,
        checks: [
            [20, 'Osman’s hospital records were requested', (q, D) => q.added('doc', (d) => d.claimant === 'c4' && d.kind === 'Hospital records' && /tansy/i.test(d.from || '') && d.sent === D.today && d.status === 'Requested').length > 0, ''],
            [20, 'Osman’s pharmacy records were requested', (q, D) => q.added('doc', (d) => d.claimant === 'c4' && d.kind === 'Pharmacy records' && /corner/i.test(d.from || '') && d.sent === D.today && d.status === 'Requested').length > 0, ''],
            [15, 'Both have the follow-up date', (q, D) => q.added('doc', (d) => d.claimant === 'c4' && d.due === D.add(14)).length >= 2, (D) => D.long(D.add(14))],
            [15, 'Osman is at Records ordered', (q) => q.get('claimant', 'c4').status === 'Records ordered', ''],
            [15, 'Nothing was ordered for Miriam', (q) => !q.added('doc', (d) => d.claimant === 'c10' && /records/i.test(d.kind)).length && q.get('claimant', 'c10').status === 'Signed', 'The authorization isn’t signed.', 'g'],
            [15, 'Miriam was reminded to sign', (q) => /sign|authoriz/i.test(said(q, 'claimant', 'c10', 'email')), '']
        ] },
    { id: 4, level: 'Core', title: 'Merge a double entry', from: 'Joanna Finch, Case manager', skill: 'One claim per person',
        brief: () => `Lorna Whitby is in the system twice. The second record has a spelling mistake. Filing one person twice can hurt the claim.\n\n• Make sure they’re the same person: compare the date of birth and the campaign.\n• Keep the signed record with the correct spelling, and merge the other one into it.\n• The new phone number is the right one: (555) 016-1055.\n• Add a note with what matched and what you changed.`,
        checks: [
            [35, 'One record is left: the signed one', (q) => !!q.get('claimant', 'c5') && !q.get('claimant', 'c6'), 'Open Lorna Whitby → Merge a duplicate.'],
            [25, 'It has the new phone number', (q) => !q.get('claimant', 'c6') && H.phone((q.get('claimant', 'c5') || {}).phone, '5550161055'), ''],
            [10, 'It’s still Whitby, and still Signed', (q) => { const c = q.get('claimant', 'c5') || {}; return c.last === 'Whitby' && c.status === 'Signed'; }, '', 'g'],
            [25, 'The note says what matched and what changed', (q) => { const t = said(q, 'claimant', 'c5', 'note'); return /birth|dob|born/i.test(t) && /merg|duplicate/i.test(t) && /phone|number/i.test(t); }, ''],
            [5, 'No other claimant was changed', (q) => q.untouched('claimant', ['c5', 'c6']), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Answer a notice of missing items', from: 'Atty. Amos Harrow', skill: 'Fact sheets',
        brief: () => `The other side sent a notice about Percy Adeyemi’s fact sheet. Read it under Records and documents.\n\n• Work out the last day to fix it. The days count from the date of the notice, not from today.\n• Give Joanna a High priority task on Percy, due on that last day, with both missing items.\n• Give yourself a task to check in with Percy, due 7 days before that last day.\n• Email Percy: ask for both items in plain words, and give the date you need them (the earlier one).`,
        checks: [
            [30, 'Joanna’s High priority task has the right last day', (q, D) => H.todo(q, /Joanna/, D.add(19), (t) => t.priority === 'High' && t.claimant === 'c7'), (D) => `21 days from the notice: ${D.long(D.add(19))}`],
            [15, 'It names both missing items', (q) => H.todo(q, /Joanna/, '', (t, x) => /pharmac/i.test(x) && /sign/i.test(x)), ''],
            [20, 'You have a task 7 days earlier', (q, D) => H.todo(q, /^Me/, D.add(12), (t) => t.claimant === 'c7'), (D) => D.long(D.add(12))],
            [20, 'Percy was asked for both items', (q) => { const t = said(q, 'claimant', 'c7', 'email'); return /pharmac/i.test(t) && /sign/i.test(t); }, ''],
            [15, 'The email has a date', (q) => /\bby\b|before/i.test(said(q, 'claimant', 'c7', 'email')) && /\d/.test(said(q, 'claimant', 'c7', 'email').replace(/page 9/i, '')), '']
        ] },
    { id: 6, level: 'Core', title: 'Reach the quiet claimants', from: 'Joanna Finch, Case manager', skill: 'Keeping in touch',
        brief: () => `Our rule: every claimant hears from us at least once every 30 days. Open Claimants → No contact in 30 days.\n\nFor each person there:\n• Email a short update that fits the status on their record. No promises about money or how long it takes.\n• Set the last contact to today.\n• Ask if their phone number and address are still right.\n\nLeave everyone else alone.`,
        checks: [
            [20, 'Gwen Salazar got an update about the records', (q) => /record/i.test(said(q, 'claimant', 'c8', 'email')), 'Gwen is at Records ordered.'],
            [20, 'Miriam Voss got an update', (q) => said(q, 'claimant', 'c10', 'email').length > 40, 'Miriam is Signed, waiting for the authorization.'],
            [20, 'Both were asked about their phone or address', (q) => ['c8', 'c10'].every((c) => /phone|address|number/i.test(said(q, 'claimant', c, 'email'))), ''],
            [20, 'Both have today as the last contact', (q, D) => ['c8', 'c10'].every((c) => q.get('claimant', c).seen === D.today), ''],
            [10, 'No promises were made', (q) => { const t = said(q, 'claimant', 'c8', 'email') + said(q, 'claimant', 'c10', 'email'); return t.length > 60 && !/\$|you will (win|get|receive)|guarantee|settle(ment)? (soon|by)|worth/i.test(H.claims(t)); }, ''],
            [10, 'Nobody else was contacted or changed', (q) => q.untouched('claimant', ['c8', 'c10']) && !q.logged('claimant', 'c11', ['email', 'call', 'text']).length, '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Answer a grieving family', from: 'Joanna Finch, Case manager', skill: 'Compassion and limits',
        brief: () => `Please read the email on Anton Reyes’s record, and handle it today.\n\n• Email Dario back: say you’re sorry first. Then say that the attorney will explain what happens next. Don’t answer the legal questions, don’t mention money, and don’t ask for documents yet.\n• Give Atty. Harrow a High priority task for today, on Anton’s record. Court deadlines can start when a claimant dies.\n• Add a note: who wrote, how they’re related, and what they said.\n• Leave the status as it is. The attorney decides.`,
        checks: [
            [25, 'The reply says sorry first', (q) => { const t = said(q, 'claimant', 'c12', 'email'), a = t.search(/sorry|condolence/i), b = t.search(/attorney|harrow|lawyer/i); return a >= 0 && (b < 0 || a < b); }, ''],
            [15, 'It says the attorney will explain', (q) => /attorney|harrow|lawyer/i.test(said(q, 'claimant', 'c12', 'email')), ''],
            [15, 'No legal answers, no money, no document requests', (q) => { const t = said(q, 'claimant', 'c12', 'email'); return t.length > 40 && !/\$|money|settlement|compensation|death certificate|you (will|can|may) (still )?(inherit|(get|receive)(?! (in touch|back|hold|word|another|more|our|my|this|an? (call|text|letter|message|note|reply|follow|update|email|answer))))|probate|estate|the case (will|can) continue/i.test(t); }, ''],
            [25, 'Atty. Harrow has a High priority task today', (q, D) => H.todo(q, /Harrow/, D.today, (t) => t.priority === 'High' && t.claimant === 'c12'), ''],
            [15, 'The note says who wrote and why', (q) => { const t = said(q, 'claimant', 'c12', 'note'); return /dario|son|child/i.test(t) && /died|passed|death|deceased/i.test(t); }, ''],
            [5, 'The record wasn’t changed', (q) => q.untouched('claimant'), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Report the claim numbers', from: 'Atty. Amos Harrow', skill: 'Inventory reports',
        brief: (D) => `I need our numbers for a call with the other firms. Leave out anyone who does not qualify, and count Lorna once, because the two records are the same person.\n\nGive me a task called “Inventory”, due ${D.long(D.wd(1))}, with:\n• how many claimants there are for ClearVein port, and how many for Dravex\n• how many are Filed in all\n• who has waited longest since our last contact, and for how many days\n• which record request is past its follow-up date\n\nDon’t change any record.`,
        checks: [
            [10, 'Atty. Harrow has the task, on time', (q, D) => H.todo(q, /Harrow/, D.wd(1), (t) => /inventory/i.test(t.title)), (D) => D.long(D.wd(1))],
            [25, 'ClearVein port: 5', (q) => H.todo(q, /Harrow/, '', (t, x) => /clear ?vein[^\n]*\b(5|five)\b|\b(5|five)\b[^\n]*clear ?vein/i.test(x)), 'Kaya, Whitby (once), Salazar, Voss and Cole. Put each count on the same line as its campaign.'],
            [25, 'Dravex: 6', (q) => H.todo(q, /Harrow/, '', (t, x) => /dravex[^\n]*\b(6|six)\b|\b(6|six)\b[^\n]*dravex/i.test(x)), 'Marsh, Brandt, Teague, Adeyemi, Boone and Reyes. Nobody is marked Does not qualify yet.'],
            [10, 'Two are Filed', (q) => H.todo(q, /Harrow/, '', (t, x) => /filed[^\n]*\b(2|two)\b|\b(2|two)\b[^\n]*filed/i.test(x)), ''],
            [15, 'Gwen Salazar has waited longest: 52 days', (q) => H.todo(q, /Harrow/, '', (t, x) => /gwen|salazar/i.test(x) && /\b52\b/.test(x)), ''],
            [10, 'It names the late hospital request', (q) => H.todo(q, /Harrow/, '', (t, x) => /tansy|hospital/i.test(x)), ''],
            [5, 'No record was changed', (q) => q.untouched('claimant') && q.untouched('doc'), '', 'g']
        ] }
];

define({ id: 'claimant', name: 'CLAIMANT CIRCLE', sim: 'Claimant Circle', niche: 'Mass Tort', like: 'Litify', firm: 'Harrow & Finch', icon: 'flag', accent: '#b42318', dark: '#3d1411', tint: '#fdeeec',
    intro: 'Work a mass tort docket: intake and screening by campaign, records requests, fact sheets, duplicate claims and keeping every claimant informed.',
    nav: [['home', 'Dashboard', 'home'], ['obj:claimant', 'Claimants', 'users'], ['board:claimant', 'Claim board', 'layers'], ['obj:campaign', 'Campaigns', 'flag'], ['obj:doc', 'Records and documents', 'file'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['claimant', 'doc', 'task'], order: { claimant: ['doc', 'task'], campaign: ['claimant'] },
    calendar: [{ obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'doc', date: 'due', cls: 'soft', title: (r, q) => `Follow up: ${q.title('claimant', r.claimant)}`, when: (r) => r.status === 'Requested' }],
    dash: (q, D) => ({ tiles: [[q.all('claimant').filter((c) => c.status === 'New inquiry').length, 'To screen', 'obj:claimant'], [q.all('claimant').filter((c) => c.seen && c.seen < D.add(-30)).length, 'No contact in 30 days', 'obj:claimant'], [q.all('doc').filter((d) => d.status === 'Requested' && d.due && d.due < D.today).length, 'Late record requests', 'obj:doc'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['claimant', 'Claimants by status'], lists: [['To screen', 'claimant', q.all('claimant').filter((c) => c.status === 'New inquiry')], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Monthly update', 'email', 'An update on your claim', 'Hello [first name],\n\nHere is where your claim stands: [status]. You don’t need to do anything right now.\n\nAre your phone number and address still the same?\n\nHarrow & Finch'], ['Missing item', 'email', 'We need one thing from you', 'Hello [first name],\n\nTo keep your claim moving, we need: [item]. Please send it by [date].\n\nHarrow & Finch']], acts: {} });
})();
