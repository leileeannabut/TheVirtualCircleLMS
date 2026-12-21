/* LIEN CIRCLE — records requests, liens and negotiation on injury cases (prepares trainees for Filevine-type systems). Everything is fictional. */
(function () {
const { define, F, H } = CMSCore;
const STAFF = ['Me (VA)', 'Carla Jimenez (Case manager)', 'Atty. Reuben Stone'];
const PHASES = ['Treating', 'Records & bills', 'Lien verification', 'Negotiation', 'Ready to disburse', 'Closed'];
const usd = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lienDue = (l) => H.num(l.final) >= 0 && String(l.final) !== '' ? H.num(l.final) : String(l.verified || '') !== '' ? H.num(l.verified) : H.num(l.claimed) || 0;
const calc = (q, p) => { const s = H.num(p.settlement) || 0, fee = Math.round(s / 3 * 100) / 100, costs = H.num(p.costs) || 0, liens = q.all('lien').filter((l) => l.project === p.id && l.status !== 'Released').reduce((n, l) => n + lienDue(l), 0); return { s, fee, costs, liens, net: Math.round((s - fee - costs - liens) * 100) / 100 }; };

function seed(D) {
    const p = (id, name, doi, phase, x) => Object.assign({ id, name, doi, phase, dob: '', attorney: STAFF[2], manager: STAFF[1], settlement: '', costs: '', health: '' }, x);
    const v = (id, name, kind, phone, fax, email) => ({ id, name, kind, phone, fax, email });
    const r = (id, project, provider, what, from, to, sent, follow, status, x) => Object.assign({ id, project, provider, what, from, to, method: 'Fax', hipaa: 'Yes', sent, follow, status, notes: '' }, x);
    const l = (id, project, holder, kind, acct, claimed, status, x) => Object.assign({ id, project, holder, kind, acct, claimed, verified: '', final: '', status, letter: 'Yes', notes: '' }, x);
    return {
        project: [
            p('p1', 'Whitaker, Noelle', D.add(-210), 'Records & bills', { dob: '1988-05-14' }), p('p2', 'Abara, Chidi', D.add(-260), 'Records & bills', { dob: '1975-09-30' }), p('p3', 'Lindholm, Kasper', D.add(-330), 'Lien verification', { dob: '1993-01-22', settlement: 31000, costs: 940 }),
            p('p4', 'Vance, Orla', D.add(-400), 'Lien verification', { dob: '1969-11-08', settlement: 27500, costs: 780 }), p('p5', 'Pereira, Tomas', D.add(-420), 'Negotiation', { dob: '1982-07-17', settlement: 36000, costs: 1125 }), p('p6', 'Okafor, Blessing', D.add(-240), 'Records & bills', { dob: '1990-03-03' }),
            p('p7', 'Castellan, Dorothy', D.add(-520), 'Negotiation', { dob: '1951-02-19', settlement: 48000, costs: 1350, health: 'Medicare' }), p('p8', 'Yamada, Kenji', D.add(-480), 'Negotiation', { dob: '1986-12-05', settlement: 24000, costs: 600 }), p('p9', 'Brandt, Lucas', D.add(-60), 'Treating', { dob: '2001-06-11' }),
            p('p10', 'Quimby, Ada', D.add(-45), 'Treating', { dob: '1998-10-27' }), p('p11', 'Sorensen, Pia', D.add(-600), 'Ready to disburse', { dob: '1979-04-09', settlement: 18000, costs: 420 }), p('p12', 'Farouk, Nadia', D.add(-700), 'Closed', { dob: '1984-08-13', settlement: 15000, costs: 300 })
        ],
        provider: [v('v1', 'Eastgate Orthopedics', 'Orthopedic', '(555) 010-7101', '(555) 010-7151', 'records@eastgateortho.example.com'), v('v2', 'Mercy Falls Hospital', 'Hospital', '(555) 010-7102', '(555) 010-7152', 'him@mercyfalls.example.com'), v('v3', 'Blue Heron Physical Therapy', 'Physical therapy', '(555) 010-7103', '(555) 010-7153', 'office@blueheronpt.example.com'), v('v4', 'Summerlin Imaging', 'Imaging', '(555) 010-7104', '(555) 010-7154', 'records@summerlinimaging.example.com'), v('v5', 'Oak Hollow Chiropractic', 'Chiropractic', '(555) 010-7105', '(555) 010-7155', 'front@oakhollow.example.com')],
        request: [
            r('q1', 'p2', 'v2', 'Records and bills', D.add(-260), D.add(-100), D.add(-24), D.add(-10), 'Sent'), r('q2', 'p2', 'v4', 'Records and bills', D.add(-250), D.add(-240), D.add(-22), D.add(-8), 'Sent'), r('q3', 'p2', 'v3', 'Records and bills', D.add(-230), D.add(-110), D.add(-5), D.wd(7), 'Sent'),
            r('q4', 'p6', 'v1', 'Records and bills', D.add(-240), D.add(-60), D.add(-30), D.add(-16), 'Received'), r('q5', 'p6', 'v2', 'Records and bills', D.add(-240), D.add(-239), D.add(-30), D.add(-16), 'Received'), r('q6', 'p6', 'v3', 'Records and bills', D.add(-220), D.add(-70), D.add(-28), D.add(-14), 'Sent', { notes: `Fax received ${D.short(D.add(-1))}: 44 pages of records and the itemized bill. Complete.` })
        ],
        lien: [
            l('l1', 'p4', 'Mercy Falls Hospital', 'Medical provider', 'MF-55210', 4860, 'Verification requested', { notes: `Itemized statement received. ${D.us(D.add(-1400))}: office visit and lab work, $1,120.00 (before the accident). ${D.us(D.add(-400))}: emergency visit, $2,310.00. ${D.us(D.add(-398))}: follow-up and imaging, $1,430.00.` }),
            l('l2', 'p5', 'Eastgate Orthopedics', 'Medical provider', 'EO-3391', 6200, 'Verified', { verified: 6200 }), l('l3', 'p5', 'Blue Heron Physical Therapy', 'Letter of protection', 'BH-804', 2400, 'Agreed', { verified: 2400, final: 1800 }),
            l('l4', 'p7', 'Eastgate Orthopedics', 'Medical provider', 'EO-2874', 5100, 'Agreed', { verified: 5100, final: 3740 }), l('l5', 'p7', 'Summerlin Imaging', 'Medical provider', 'SI-1180', 2900, 'Agreed', { verified: 2900, final: 1900 }), l('l6', 'p7', 'Medicare', 'Medicare', 'Case 2026-MC-4471', 3215.4, 'Asserted', { notes: 'Conditional payment letter only. This is not the final demand; the amount can still change.' }),
            l('l7', 'p8', 'Mercy Falls Hospital', 'Medical provider', 'MF-60034', 3900, 'Agreed', { verified: 3900, final: 2600 }), l('l8', 'p8', 'Keystone Collections', 'Medical provider', 'MF-60034', 3900, 'Asserted', { notes: 'Collection letter for Mercy Falls Hospital, account MF-60034.' }), l('l9', 'p8', 'Oak Hollow Chiropractic', 'Letter of protection', 'OH-227', 2150, 'Agreed', { verified: 1950, final: 2150, notes: 'Agreement letter on file: Oak Hollow accepts $1,450.00 in full.' }),
            l('l10', 'p11', 'Blue Heron Physical Therapy', 'Letter of protection', 'BH-655', 2000, 'Agreed', { verified: 2000, final: 1500 })
        ],
        offer: [{ id: 'o1', lien: 'l2', date: D.add(-9), side: 'Our offer', amount: 3000, who: 'Trent, billing manager', notes: 'Limited settlement; client’s share is small.' }, { id: 'o2', lien: 'l3', date: D.add(-15), side: 'Agreed', amount: 1800, who: 'Office manager', notes: 'Signed letter on file.' }],
        doc: [
            { id: 'd1', project: 'p1', name: 'Treatment log', kind: 'Client', notes: `Eastgate Orthopedics: first visit ${D.short(D.add(-203))}, last visit ${D.short(D.add(-35))}, released from care.` }, { id: 'd2', project: 'p1', name: 'HIPAA authorization, signed', kind: 'Authorization', notes: `Signed ${D.short(D.add(-20))}. Valid for one year.` },
            { id: 'd3', project: 'p2', name: 'HIPAA authorization, signed', kind: 'Authorization', notes: 'Valid for one year from the date signed.' },
            { id: 'd4', project: 'p3', name: `Letter: Harborview Health Plan, ${D.short(D.add(-2))}`, kind: 'Lien letter', notes: 'Notice of subrogation. Member: Kasper Lindholm. Claim no. HHP-778120. Amount paid to date: $5,384.16.' }, { id: 'd5', project: 'p3', name: `Letter: Summerlin Imaging, ${D.short(D.add(-2))}`, kind: 'Lien letter', notes: 'Notice of lien. Patient: Kasper Lindholm. Account SI-1407. Balance due: $1,275.00.' }
        ],
        task: [{ id: 't1', title: 'Check in with client about treatment', project: 'p9', assignee: STAFF[1], due: D.wd(2), priority: 'Normal', status: 'Open' }],
        activity: [{ id: 'a1', obj: 'project', rid: 'p7', type: 'note', body: 'Both provider reductions are signed. Medicare is still open. #liens', date: D.add(-4) }, { id: 'a2', obj: 'project', rid: 'p2', type: 'note', body: 'Records requests faxed to all three providers. #records', date: D.add(-5) }]
    };
}

const objects = {
    project: { one: 'Project', many: 'Projects', icon: 'briefcase', title: (r) => r.name, layout: 'sections', acts: ['note', 'call', 'email', 'text'], board: 'phase', track: ['phase'], pills: ['phase'], cols: ['phase', 'doi', 'manager', 'settlement'], card: ['doi', 'manager'],
        defaults: () => ({ phase: 'Treating', attorney: STAFF[2], manager: STAFF[1] }), stats: (r, q) => { const c = calc(q, r); return [['Open requests', q.all('request').filter((x) => x.project === r.id && !['Received', 'Cancelled'].includes(x.status)).length], ['Liens', usd(c.liens)], ['Settlement', c.s ? usd(c.s) : 'None yet']]; },
        fields: [F('name', 'Client (Last, First)', 't', 0, '*'), F('dob', 'Date of birth', 'd'), F('doi', 'Date of incident', 'd', 0, '*'), F('phase', 'Phase', 's', PHASES, '*'), F('attorney', 'Attorney', 's', [STAFF[2]]), F('manager', 'Case manager', 's', [STAFF[1]]), F('health', 'Health coverage'), F('settlement', 'Settlement', '$'), F('costs', 'Case costs', '$')],
        views: [['Active', (r) => r.phase !== 'Closed'], ['All', () => true]],
        panel: { label: 'Settlement breakdown', html: (ui, r) => { const c = calc(ui.store, r), ls = ui.store.all('lien').filter((l) => l.project === r.id && l.status !== 'Released'); if (!c.s) return '<p class="cc-empty">No settlement on this project yet.</p>';
            const open = ls.filter((l) => l.status !== 'Agreed' && l.status !== 'Paid');
            return `<p class="cc-help">Worked out from the settlement, a one-third fee, the case costs and each lien (the agreed amount if there is one, then the verified, then the claimed).</p><table class="cc-table cc-sum"><tbody><tr><td>Settlement</td><td class="num">${usd(c.s)}</td></tr><tr><td>Attorney’s fee (one third)</td><td class="num">− ${usd(c.fee)}</td></tr><tr><td>Case costs</td><td class="num">− ${usd(c.costs)}</td></tr>${ls.map((l) => `<tr><td>${ui.esc(l.holder)} <span class="cc-mute">${ui.esc(l.acct)} · ${ui.esc(l.status)}</span></td><td class="num">− ${usd(lienDue(l))}</td></tr>`).join('')}<tr class="tot"><td>Net to client</td><td class="num">${usd(c.net)}</td></tr></tbody></table>
                <p class="${open.length ? 'cc-warn' : 'cc-good'}">${open.length ? `Not final: ${open.map((l) => ui.esc(l.holder)).join(', ')} ${open.length === 1 ? 'is' : 'are'} still open.` : 'Every lien has an agreed amount.'}</p>`; } } },
    request: { one: 'Records request', many: 'Records requests', icon: 'inbox', title: (r, q) => `${q.title('provider', r.provider)} · ${r.what || ''}`, cols: ['project', 'provider', 'sent', 'follow', 'status'], pills: ['status'], track: ['status'], acts: ['call', 'note'], defaults: () => ({ status: 'Draft', method: 'Fax', hipaa: 'No' }),
        fields: [F('project', 'Project', 'r', 'project', '*'), F('provider', 'Provider', 'r', 'provider', '*'), F('what', 'Asking for', 's', ['Records', 'Bills', 'Records and bills'], '*'), F('from', 'Dates of service from', 'd', 0, '*'), F('to', 'Dates of service to', 'd', 0, '*'), F('method', 'Send by', 's', ['Fax', 'Email', 'Mail', 'Portal']), F('hipaa', 'HIPAA authorization attached', 's', ['Yes', 'No']), F('status', 'Status', 's', ['Draft', 'Sent', 'Rejected', 'Received', 'Cancelled']), F('sent', 'Sent on', 'd'), F('follow', 'Next follow-up', 'd'), F('notes', 'Notes', 'a')],
        actions: [{ label: 'Send request', when: (r) => r.status === 'Draft', run: (ui, r) => { if (r.hipaa !== 'Yes') return ui.toast('Attach the HIPAA authorization first (Edit).', true); ui.store.update('request', r.id, { status: 'Sent', sent: ui.D.today }); ui.toast('Request sent.'); } }],
        views: [['All', () => true], ['Follow-up overdue', (r, q, D) => r.status === 'Sent' && r.follow && r.follow < D.today], ['Received', (r) => r.status === 'Received']] },
    lien: { one: 'Lien', many: 'Liens', icon: 'scale', title: (r) => `${r.holder} · ${r.acct}`, cols: ['project', 'kind', 'claimed', 'verified', 'final', 'status'], pills: ['status'], track: ['status'], acts: ['call', 'note', 'email'], board: 'status', card: ['project', 'claimed'], defaults: () => ({ status: 'Asserted', letter: 'No' }),
        fields: [F('project', 'Project', 'r', 'project', '*'), F('holder', 'Lien holder', 't', 0, '*'), F('kind', 'Type', 's', ['Medical provider', 'Letter of protection', 'Health plan (subrogation)', 'Medicare', 'Medicaid'], '*'), F('acct', 'Account / claim number', 't', 0, '*'), F('claimed', 'Amount claimed', '$', 0, '*'), F('verified', 'Verified amount', '$'), F('final', 'Agreed amount', '$'), F('status', 'Status', 's', ['Asserted', 'Verification requested', 'Verified', 'Negotiating', 'Agreed', 'Paid', 'Released']), F('letter', 'Letter on file', 's', ['Yes', 'No']), F('notes', 'Notes', 'a')],
        views: [['All', () => true], ['Not agreed', (r) => !['Agreed', 'Paid', 'Released'].includes(r.status)]] },
    offer: { one: 'Negotiation entry', many: 'Negotiation log', icon: 'message', title: (r) => `${r.side} · ${usd(r.amount)}`, cols: ['lien', 'date', 'side', 'amount', 'who'], pills: ['side'], defaults: (D) => ({ date: D.today }),
        fields: [F('lien', 'Lien', 'r', 'lien', '*'), F('date', 'Date', 'd', 0, '*'), F('side', 'Entry', 's', ['Our offer', 'Their counter', 'Agreed', 'Refused'], '*'), F('amount', 'Amount', '$', 0, '*'), F('who', 'Spoke with'), F('notes', 'Notes', 'a')] },
    provider: { one: 'Provider', many: 'Providers', icon: 'book', title: (r) => r.name, cols: ['kind', 'phone', 'fax', 'email'], fields: [F('name', 'Name', 't', 0, '*'), F('kind', 'Type'), F('phone', 'Phone', 'p'), F('fax', 'Fax', 'p'), F('email', 'Records email', 'e')] },
    doc: { one: 'Document', many: 'Documents', icon: 'folder', title: (r) => r.name, cols: ['project', 'kind', 'notes'], pills: ['kind'], fields: [F('name', 'Document', 't', 0, '*'), F('project', 'Project', 'r', 'project', '*'), F('kind', 'Type', 's', ['Client', 'Authorization', 'Lien letter', 'Records', 'Bill', 'Agreement']), F('notes', 'What it says', 'a')] },
    task: { one: 'Task', many: 'Tasks', icon: 'check-circle', title: (r) => r.title, cols: ['project', 'assignee', 'due', 'priority', 'status'], pills: ['priority', 'status'], defaults: () => ({ status: 'Open', priority: 'Normal' }), fields: [F('title', 'Task', 't', 0, '*'), F('project', 'Project', 'r', 'project'), F('assignee', 'Assigned to', 's', STAFF, '*'), F('due', 'Due', 'd', 0, '*'), F('priority', 'Priority', 's', ['Low', 'Normal', 'High']), F('status', 'Status', 's', ['Open', 'Done']), F('notes', 'Details', 'a')], views: [['Open', (r) => r.status !== 'Done'], ['All', () => true]] }
};

const feed = (q, p, type) => H.text(q.logged('project', p, type));
const tasks = [
    { id: 1, level: 'Starter', title: 'Request records and bills', from: 'Carla Jimenez, Case manager', skill: 'Records requests',
        brief: (D) => `Noelle Whitaker has finished treating at Eastgate Orthopedics. Please request everything.\n\n• Ask for records and bills.\n• Dates of service: from the date of the incident to the last visit. The last visit is on the treatment log in the project’s documents.\n• Send it by fax, with the HIPAA authorization attached. Check that the one on file is signed and still valid.\n• Set the next follow-up 10 business days from today (${D.short(D.wd(10))}).\n• Note it in the project’s feed.`,
        checks: [
            [15, 'A request to Eastgate Orthopedics is on Noelle’s project', (q) => q.added('request', (r) => r.project === 'p1' && r.provider === 'v1').length > 0, ''],
            [10, 'It asks for records and bills', (q) => q.added('request', (r) => r.what === 'Records and bills').length > 0, 'Records alone won’t show what the treatment cost.'],
            [15, 'The dates start at the incident', (q, D) => q.added('request', (r) => r.from === D.add(-210)).length > 0, (D) => `${D.long(D.add(-210))}, the date of the incident, not the first visit.`],
            [15, 'The dates end at the last visit', (q, D) => q.added('request', (r) => r.to === D.add(-35)).length > 0, (D) => D.long(D.add(-35))],
            [10, 'The HIPAA authorization is attached', (q) => q.added('request', (r) => r.hipaa === 'Yes').length > 0, 'Without it the provider must refuse.'],
            [15, 'It was sent today, by fax', (q, D) => q.added('request', (r) => r.status === 'Sent' && r.sent === D.today && r.method === 'Fax').length > 0, 'A Draft isn’t sent: open it and press Send request.'],
            [10, 'The follow-up is in 10 business days', (q, D) => q.added('request', (r) => r.follow === D.wd(10)).length > 0, (D) => D.long(D.wd(10))],
            [10, 'The feed says it was requested', (q) => /eastgate/i.test(feed(q, 'p1')), '']
        ] },
    { id: 2, level: 'Starter', title: 'Work the overdue follow-ups', from: 'Carla Jimenez, Case manager', skill: 'Provider follow-up',
        brief: (D) => `Chidi Abara has records requests that are overdue for a follow-up. Find them (there is an “overdue” view under Records requests). You called both providers today:\n\n• Mercy Falls Hospital: spoke with Dina in HIM. It is in the queue and ships within the week. Next follow-up: ${D.long(D.wd(5))}.\n• Summerlin Imaging: spoke with Paul. They refused it because the authorization page was missing from the fax. Mark it Rejected. Next follow-up: ${D.long(D.wd(2))}. Give yourself a High priority task, due today, to resend it with the authorization.\n\nLog each call on its own request, with who you spoke to. Leave the request that isn’t overdue alone.`,
        checks: [
            [20, 'The Mercy Falls call is logged with who you spoke to', (q) => /dina/i.test(H.text(q.logged('request', 'q1'))), 'Open the request → Log call.'],
            [10, 'Mercy Falls’ next follow-up is right, and it is still Sent', (q, D) => q.get('request', 'q1').follow === D.wd(5) && q.get('request', 'q1').status === 'Sent', (D) => D.long(D.wd(5))],
            [20, 'The Summerlin call is logged with the reason', (q) => { const t = H.text(q.logged('request', 'q2')); return /paul/i.test(t) && /authoriz|hipaa/i.test(t); }, 'Who, and why they refused.'],
            [15, 'The Summerlin request is Rejected', (q) => q.get('request', 'q2').status === 'Rejected', ''],
            [10, 'Summerlin’s next follow-up is right', (q, D) => q.get('request', 'q2').follow === D.wd(2), (D) => D.long(D.wd(2))],
            [15, 'You have a High priority task today to resend it', (q, D) => q.added('task', (t) => t.project === 'p2' && t.assignee === 'Me (VA)' && t.priority === 'High' && t.due === D.today && /resend|re-send|send|authoriz|hipaa|summerlin/i.test(t.title)).length > 0, ''],
            [10, 'The Blue Heron request wasn’t touched', (q) => q.untouched('request', ['q1', 'q2']) && !q.logged('request', 'q3').length, 'Its follow-up date is still ahead.', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Log liens from the mail', from: 'Carla Jimenez, Case manager', skill: 'Lien intake',
        brief: () => `Two lien letters came in for Kasper Lindholm. They’re scanned in the project’s documents.\n\n• Log each one as its own lien: holder, type, account or claim number, and the exact amount claimed. The letter is on file for both.\n• We haven’t confirmed either amount. Leave the verified and agreed amounts blank and set the status to Verification requested.\n• Log an email on each lien asking for an itemized statement.\n• Add up the two and put the total in the project’s feed.`,
        checks: [
            [20, 'Harborview Health Plan is logged with the exact amount', (q) => q.added('lien', (l) => l.project === 'p3' && /harborview/i.test(l.holder) && H.is(l.claimed, 5384.16)).length > 0, '$5,384.16, cents included.'],
            [10, 'Its type is Health plan and the claim number is right', (q) => q.added('lien', (l) => l.kind === 'Health plan (subrogation)' && /HHP-?\s?778120/i.test(l.acct)).length > 0, 'A health plan asking to be paid back is subrogation, not a provider’s lien.'],
            [20, 'Summerlin Imaging is logged with the amount and account', (q) => q.added('lien', (l) => l.project === 'p3' && /summerlin/i.test(l.holder) && l.kind === 'Medical provider' && H.is(l.claimed, 1275) && /SI-?\s?1407/i.test(l.acct)).length > 0, ''],
            [10, 'Both are Verification requested, with the letter on file', (q) => q.added('lien', (l) => l.status === 'Verification requested' && l.letter === 'Yes').length === 2, ''],
            [10, 'The verified and agreed amounts are blank', (q) => { const l = q.added('lien'); return l.length > 0 && l.every((x) => !String(x.verified || '') && !String(x.final || '')); }, 'A claim isn’t verified just because it is in a letter.', 'g'],
            [15, 'An email on each lien asks for an itemized statement', (q) => q.added('lien', (l) => /itemi[sz]/i.test(H.text(q.logged('lien', l.id, 'email')))).length === 2, ''],
            [15, 'The feed has the right total', (q) => H.money(feed(q, 'p3'), 6659.16), '$5,384.16 + $1,275.00 = $6,659.16.']
        ] },
    { id: 4, level: 'Core', title: 'Verify a lien', from: 'Atty. Reuben Stone', skill: 'Lien verification',
        brief: () => `Mercy Falls claims $4,860.00 on Orla Vance’s case, and the itemized statement is in the notes on the lien.\n\nCompare each date with the date of the incident. We only pay for treatment from this accident.\n\n• Enter the verified amount: the claim less anything unrelated.\n• Set the lien to Verified.\n• Log an email to the hospital that disputes the unrelated charge, with its amount and the reason.\n• Note in the project’s feed what was claimed, what was removed and what is verified.`,
        checks: [
            [35, 'The verified amount is $3,740.00', (q) => H.is(q.get('lien', 'l1').verified, 3740), '$4,860.00 less the $1,120.00 from years before the accident.'],
            [15, 'The lien is Verified', (q) => q.get('lien', 'l1').status === 'Verified', ''],
            [10, 'The claimed amount was left as it is', (q) => H.is(q.get('lien', 'l1').claimed, 4860), 'Keep what they claimed: it is the history of the lien.', 'g'],
            [20, 'The email disputes $1,120.00 and says why', (q) => { const t = H.text(q.logged('lien', 'l1', 'email')); return H.money(t, 1120) && /before|prior|unrelated|not related|pre-?dat/i.test(t); }, ''],
            [15, 'The feed has the claimed and the verified amounts', (q) => { const t = feed(q, 'p4'); return H.money(t, 4860) && H.money(t, 3740); }, ''],
            [5, 'No agreed amount was entered', (q) => !String(q.get('lien', 'l1').final || ''), 'Verified isn’t agreed. Negotiation comes next.', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Record a negotiation', from: 'Atty. Reuben Stone', skill: 'Negotiation log',
        brief: (D) => `I negotiated the Eastgate Orthopedics lien on Tomas Pereira’s case today with Trent, their billing manager. Please record it:\n\n1. Trent countered our $3,000 with $4,650.\n2. I offered $3,900.\n3. Trent agreed to $3,900.\n\nLog all three steps. Trent will send the signed letter, but we don’t have it yet, so:\n• enter the agreed amount, but keep the lien at Negotiating until the letter arrives\n• give yourself a task, due ${D.long(D.wd(3))}, to get the signed letter\n• note the saving in the project’s feed: the verified amount less the agreed amount`,
        checks: [
            [15, 'Their counter of $4,650 is logged', (q) => q.added('offer', (o) => o.lien === 'l2' && o.side === 'Their counter' && H.is(o.amount, 4650)).length > 0, 'Open the lien → Negotiation log → Add.'],
            [15, 'Our offer of $3,900 is logged', (q) => q.added('offer', (o) => o.lien === 'l2' && o.side === 'Our offer' && H.is(o.amount, 3900)).length > 0, ''],
            [15, 'The agreement at $3,900 is logged', (q) => q.added('offer', (o) => o.lien === 'l2' && o.side === 'Agreed' && H.is(o.amount, 3900)).length > 0, ''],
            [5, 'Trent is named', (q) => q.added('offer', (o) => /trent/i.test(o.who || '')).length > 0, ''],
            [15, 'The agreed amount on the lien is $3,900', (q) => H.is(q.get('lien', 'l2').final, 3900), ''],
            [15, 'The lien is Negotiating, not Agreed', (q) => q.get('lien', 'l2').status === 'Negotiating', 'A phone call can be denied later. The signed letter makes it final.'],
            [10, 'You have a task for the signed letter, on time', (q, D) => q.added('task', (t) => t.project === 'p5' && t.assignee === 'Me (VA)' && t.due === D.wd(3) && /letter|sign|confirm/i.test(t.title)).length > 0, ''],
            [10, 'The feed has the $2,300 saving', (q) => H.money(feed(q, 'p5'), 2300), '$6,200 less $3,900.']
        ] },
    { id: 6, level: 'Core', title: 'Hand a case to the next phase', from: 'Carla Jimenez, Case manager', skill: 'Phase hand-off',
        brief: (D) => `Blessing Okafor’s file may be ready to move on.\n\n• Check every records request on the project. One of them has arrived but was never marked. Read its notes, then mark it Received.\n• When all three are in, move the project to Lien verification.\n• Give Carla (that’s me) a task, due ${D.long(D.wd(2))}, to review the records and list the liens.\n• Write a hand-off note in the feed that names all three providers and says the records are complete.`,
        checks: [
            [25, 'The Blue Heron request is Received', (q) => q.get('request', 'q6').status === 'Received', 'The notes say the records and the itemized bill came by fax.'],
            [25, 'The project is at Lien verification', (q) => q.get('project', 'p6').phase === 'Lien verification', ''],
            [20, 'Carla has the review task, on time', (q, D) => q.added('task', (t) => t.project === 'p6' && /Carla/.test(t.assignee) && t.due === D.wd(2)).length > 0, (D) => D.long(D.wd(2))],
            [25, 'The hand-off note names all three providers', (q) => { const t = feed(q, 'p6'); return /eastgate/i.test(t) && /mercy/i.test(t) && /blue heron/i.test(t); }, 'Eastgate Orthopedics, Mercy Falls Hospital and Blue Heron Physical Therapy.'],
            [5, 'No other project was moved', (q) => q.untouched('project', ['p6']), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Stop a disbursement that isn’t ready', from: 'Atty. Reuben Stone', skill: 'Disbursement check',
        brief: (D) => `I’d like to pay out Dorothy Castellan’s settlement this week. Please check that every lien is final.\n\n• If all of them are, move the project to Ready to disburse.\n• If one isn’t, leave the project where it is. Set that lien to Verification requested, log an email on it asking for the final demand, and give me a High priority task, due ${D.long(D.wd(1))}, that says what is holding us up.\n• Either way, put the net to client as it stands today in the feed (see Settlement breakdown), and say whether that number is final.`,
        checks: [
            [25, 'The project was not moved to Ready to disburse', (q) => q.get('project', 'p7').phase === 'Negotiation', 'Medicare’s letter is a conditional payment letter, not the final demand.', 'g'],
            [15, 'The Medicare lien is at Verification requested', (q) => q.get('lien', 'l6').status === 'Verification requested', ''],
            [15, 'An email on that lien asks for the final demand', (q) => /final demand/i.test(H.text(q.logged('lien', 'l6', 'email'))), ''],
            [20, 'Atty. Stone has a High priority task about Medicare, on time', (q, D) => q.added('task', (t) => t.project === 'p7' && /Stone/.test(t.assignee) && t.priority === 'High' && t.due === D.wd(1) && /medicare/i.test(t.title + ' ' + (t.notes || ''))).length > 0, ''],
            [15, 'The feed has today’s net to client', (q) => H.money(feed(q, 'p7'), 21794.6), '$48,000 − $16,000 − $1,350 − $3,740 − $1,900 − $3,215.40 = $21,794.60.'],
            [10, 'It says the number isn’t final', (q) => /not (yet )?(final|confirmed)|isn.?t (yet )?final|estimate|pending|may change|can (still )?change|not a final|subject to/i.test(feed(q, 'p7')), '']
        ] },
    { id: 8, level: 'Advanced', title: 'Reconcile a lien ledger', from: 'Atty. Reuben Stone', skill: 'Lien audit',
        brief: () => `Kenji Yamada’s net to client looks too low to me. Something in the lien list is wrong. Please audit all three liens and fix them.\n\n• If the same account is listed twice, keep the original and set the copy to Released with the reason in its notes. Don’t delete it: we need the trail.\n• Compare each agreed amount with the notes and correct any that don’t match.\n• When the list is right, move the project to Ready to disburse.\n• Post the corrected net to client in the feed, with what you changed.`,
        checks: [
            [25, 'The Keystone copy is Released', (q) => (q.get('lien', 'l8') || {}).status === 'Released', 'Keystone is collecting on Mercy Falls account MF-60034, which is already on the list and agreed.'],
            [10, 'Its notes say why', (q) => { const n = (q.get('lien', 'l8') || {}).notes || '', was = q.was('lien', 'l8').notes; return n !== was && /duplicate|same account|already|copy|listed twice/i.test(n); }, ''],
            [25, 'Oak Hollow’s agreed amount is $1,450.00', (q) => H.is(q.get('lien', 'l9').final, 1450), 'The agreement letter in its notes says $1,450.00.'],
            [10, 'The Mercy Falls lien is unchanged', (q) => q.untouched('lien', ['l8', 'l9']), '', 'g'],
            [10, 'The project is at Ready to disburse', (q) => q.get('project', 'p8').phase === 'Ready to disburse', ''],
            [20, 'The feed has the corrected net to client', (q) => H.money(feed(q, 'p8'), 11350), '$24,000 − $8,000 − $600 − $2,600 − $1,450 = $11,350.00.']
        ] }
];

define({ id: 'lien', name: 'LIEN CIRCLE', sim: 'Lien Circle', niche: 'Liens & Medical Records', like: 'Filevine', firm: 'Riverbend Injury Law', icon: 'scale', accent: '#6d3bb8', dark: '#2b1d47', tint: '#f3edfb',
    intro: 'Move injury cases from records to payout: request records and bills, chase providers, log and verify liens, record negotiations, and check a settlement before anyone is paid.',
    nav: [['home', 'Dashboard', 'home'], ['board:project', 'Phase board', 'cards'], ['obj:project', 'Projects', 'briefcase'], ['obj:request', 'Records requests', 'inbox'], ['obj:lien', 'Liens', 'scale'], ['obj:offer', 'Negotiation log', 'message'], ['obj:provider', 'Providers', 'book'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['project', 'request', 'lien', 'offer', 'doc', 'task'], order: { project: ['request', 'lien', 'doc', 'task'], lien: ['offer'], provider: ['request'] },
    calendar: [{ obj: 'request', date: 'follow', title: (r, q) => 'Follow up: ' + q.title('provider', r.provider), when: (r) => r.status === 'Sent' || r.status === 'Rejected' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('request').filter((r) => r.status === 'Sent' && r.follow && r.follow < D.today).length, 'Follow-ups overdue', 'obj:request'], [q.all('lien').filter((l) => !['Agreed', 'Paid', 'Released'].includes(l.status)).length, 'Liens not agreed', 'obj:lien'], [q.all('project').filter((p) => p.phase === 'Ready to disburse').length, 'Ready to disburse', 'board:project'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['project', 'Projects by phase'], lists: [['Next provider follow-ups', 'request', q.all('request').filter((r) => ['Sent', 'Rejected'].includes(r.status)).sort((a, b) => String(a.follow).localeCompare(b.follow)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Itemized statement request', 'email', 'Itemized statement needed', 'Hello,\n\nWe represent [client], account [number]. Please send an itemized statement with each date of service and charge.\n\nRiverbend Injury Law'], ['Dispute a charge', 'email', 'Disputed charge on account [number]', 'Hello,\n\nWe reviewed the itemized statement for [client]. \n\nRiverbend Injury Law']], acts: {} });
})();
