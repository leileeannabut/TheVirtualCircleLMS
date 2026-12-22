/* LEAD CIRCLE — reception and intake pipeline (prepares trainees for Lawmatics / Clio Grow-type systems). Every person is fictional. */
(function () {
const { define, F, H } = CMSCore;
const ATTY = ['Atty. Dana Whitlock', 'Atty. Rafael Sorel', 'Atty. June Park'], STAFF = ['Me (VA)', 'Nia Coleman (Intake lead)', ...ATTY];
const AREAS = ['Personal Injury', 'Family Law', 'Estate Planning', 'Employment', 'Criminal Defense', 'Other'];
const STAGES = ['New lead', 'Contacted', 'Consult booked', 'Agreement sent', 'Hired', 'Not hired'];
const name = (r) => [r.first, r.last].filter(Boolean).join(' ');
const mk = (id, first, last, phone, email, area, source, stage, made, summary, x) => Object.assign({ id, first, last, phone, email, area, source, stage, made, summary, state: 'Georgia', priority: '', assigned: '', conflict: 'Not run', opposing: '', incident: '', followup: 'None', lost: '', lang: 'English', referred: '' }, x);

function seed(D) {
    return {
        lead: [
            mk('l1', 'Renata', 'Flores', '(555) 010-5201', 'renata.flores@example.com', 'Personal Injury', 'Google Ads', 'Contacted', D.add(-1), 'Struck by a delivery van in a crosswalk. Treating at Northside ER.', { opposing: 'Harmon Logistics', incident: D.add(-12), assigned: ATTY[0] }),
            mk('l2', 'Curtis', 'Bell', '(555) 010-5202', 'curtis.bell@example.com', 'Family Law', 'Referral', 'Contacted', D.add(-2), 'Divorce with two children. Wants a consultation. Free Monday to Friday, 1:00 PM to 4:00 PM only. Prefers video.', { referred: 'Marla Quinn', opposing: 'Janelle Bell', assigned: ATTY[1], conflict: 'Clear' }),
            mk('l3', 'Imani', 'Rhodes', '(555) 010-5203', 'imani.rhodes@example.com', 'Employment', 'Website form', 'Consult booked', D.add(-6), 'Let go two weeks after reporting safety problems.', { opposing: 'Brightline Foods', incident: D.add(-30), assigned: ATTY[2], conflict: 'Clear' }),
            mk('l4', 'Tobias', 'Granger', '(555) 010-5204', 'tobias.granger@example.com', 'Personal Injury', 'Facebook', 'Contacted', D.add(-4), 'Rear-end collision, neck pain.', { opposing: 'Unknown driver', incident: D.add(-21), assigned: ATTY[0], conflict: 'Clear' }),
            mk('l5', 'Toby', 'Granger', '(555) 010-5244', 'tobias.granger@example.com', 'Personal Injury', 'Website form', 'New lead', D.today, 'Form text: “I called last week about my car accident. New number, please use this one.”', {}),
            mk('l6', 'Helen', 'Marsh', '(555) 010-5206', 'helen.marsh@example.com', 'Estate Planning', 'Returning client', 'Consult booked', D.add(-9), 'Wants a will and a healthcare directive. Consultation done; ready to sign.', { assigned: ATTY[1], conflict: 'Clear' }),
            mk('l7', 'Devon', 'Achebe', '(555) 010-5207', 'devon.achebe@example.com', 'Personal Injury', 'Google Ads', 'Agreement sent', D.add(-8), 'Slip and fall at a grocery store. Agreement sent for signature.', { opposing: 'FreshWay Markets', incident: D.add(-40), assigned: ATTY[0], conflict: 'Clear' }),
            mk('l8', 'Paula', 'Strand', '(555) 010-5208', 'paula.strand@example.com', 'Other', 'Google Ads', 'Contacted', D.add(-1), 'Patent for a kitchen gadget. Lives and works in Oregon.', { state: 'Oregon' }),
            mk('l9', 'Victor', 'Osman', '(555) 010-5209', 'victor.osman@example.com', 'Personal Injury', 'Website form', 'New lead', D.today, `Form text: “Truck hit me on ${D.us(D.add(9, D.years(-2)))}. Another firm dropped my case. I heard there is a two-year limit.”`, { incident: D.add(9, D.years(-2)) }),
            mk('l10', 'Sofia', 'Lindgren', '(555) 010-5210', 'sofia.lindgren@example.com', 'Estate Planning', 'Referral', 'New lead', D.today, 'Form text: “I would like to update my will sometime in the next few months. No rush.”', { referred: 'Helen Marsh' }),
            mk('l11', 'Andre', 'Kimball', '(555) 010-5211', 'andre.kimball@example.com', 'Criminal Defense', 'Walk-in', 'New lead', D.today, `Brother was arrested last night. First court appearance is tomorrow, ${D.short(D.add(1))}.`, {}),
            mk('l12', 'Grace', 'Tolliver', '(555) 010-5212', 'grace.tolliver@example.com', 'Family Law', 'Google Ads', 'New lead', D.today, 'Form text: “Thinking about a prenup, the wedding is in five months.”', {})
        ],
        party: [
            ['Harmon Logistics, Inc.', 'Current client', 'Harmon Logistics – vendor contract', 'Atty. June Park'], ['Marla Quinn', 'Former client', 'Quinn – divorce (closed)', 'Atty. Rafael Sorel'], ['Brightline Foods', 'Adverse party', 'Rhodes – employment', 'Atty. June Park'], ['FreshWay Markets', 'Adverse party', 'Achebe – premises liability', 'Atty. Dana Whitlock'],
            ['Helen Marsh', 'Former client', 'Marsh – home purchase (closed)', 'Atty. Rafael Sorel'], ['Harmon Dental Group', 'Adverse party', 'Yates – employment (closed)', 'Atty. June Park'], ['Rennie Flores', 'Witness', 'Dalton – auto (closed)', 'Atty. Dana Whitlock'], ['Kelvin Granger', 'Adverse party', 'Moss – auto (closed)', 'Atty. Dana Whitlock']
        ].map(([n, role, matter, attorney], i) => ({ id: 'p' + i, name: n, role, matter, attorney })),
        appt: [
            { id: 'ap1', title: 'Consult: Imani Rhodes', lead: 'l3', kind: 'Phone consult', attorney: ATTY[2], date: D.wd(-1), time: '11:00', dur: 30, status: 'Scheduled', location: 'Firm calls the client' },
            { id: 'ap2', title: 'Deposition: Quinn', lead: '', kind: 'Attorney busy', attorney: ATTY[1], date: D.wd(1), time: '09:00', dur: 480, status: 'Confirmed', location: 'Courthouse' },
            { id: 'ap3', title: 'Mediation', lead: '', kind: 'Attorney busy', attorney: ATTY[1], date: D.wd(2), time: '13:00', dur: 90, status: 'Confirmed', location: 'Office' },
            { id: 'ap4', title: 'Client meeting', lead: '', kind: 'Attorney busy', attorney: ATTY[1], date: D.wd(2), time: '15:30', dur: 60, status: 'Confirmed', location: 'Office' },
            { id: 'ap5', title: 'Hearing', lead: '', kind: 'Attorney busy', attorney: ATTY[1], date: D.wd(3), time: '13:00', dur: 180, status: 'Confirmed', location: 'Courthouse' }
        ],
        agree: [{ id: 'g1', title: 'Contingency fee agreement', lead: 'l7', signer: 'devon.achebe@example.com', status: 'Signed', sent: D.add(-2), signed: D.today }],
        task: [{ id: 't1', title: 'Order new intake brochures', lead: '', assignee: STAFF[1], due: D.wd(4), priority: 'Low', status: 'Open' }],
        activity: [
            { id: 'a1', obj: 'lead', rid: 'l1', type: 'call', subject: 'Inbound call', body: 'Caller asked for a consultation this week. The van belongs to Harmon Logistics.', date: D.add(-1) },
            { id: 'a2', obj: 'lead', rid: 'l4', type: 'call', subject: 'Inbound call', body: 'Took first details. Will send photos of the car.', date: D.add(-4) },
            { id: 'a3', obj: 'lead', rid: 'l6', type: 'note', body: 'Atty. Sorel met Helen. Flat fee agreed: $1,200.', date: D.add(-1) },
            { id: 'a4', obj: 'lead', rid: 'l3', type: 'note', body: 'Atty. Park called at 11:00 and 11:10. No answer, voicemail left.', date: D.wd(-1) }
        ]
    };
}

const objects = {
    lead: { one: 'Lead', many: 'Leads', icon: 'user-plus', title: name, layout: 'split', acts: ['note', 'call', 'email', 'text'], board: 'stage', track: ['stage', 'conflict'], mergeable: true, pills: ['stage', 'priority', 'conflict'],
        cols: ['area', 'stage', 'priority', 'source', 'assigned', 'conflict', 'made'], card: ['area', 'source'], sub: (r) => [r.area, r.phone].filter(Boolean).join(' · '), defaults: (D) => ({ stage: 'New lead', made: D.today, conflict: 'Not run', followup: 'None', lang: 'English', state: 'Georgia' }),
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('phone', 'Phone', 'p', 0, '*'), F('email', 'Email', 'e'), F('area', 'Practice area', 's', AREAS, '*'), F('stage', 'Stage', 's', STAGES, '*'), F('priority', 'Priority', 's', ['Urgent', 'Normal', 'Low']), F('assigned', 'Attorney', 's', ATTY), F('source', 'Lead source', 's', ['Google Ads', 'Website form', 'Facebook', 'Referral', 'Returning client', 'Walk-in']), F('referred', 'Referred by'), F('state', 'State'), F('lang', 'Language', 's', ['English', 'Spanish', 'Other']), F('incident', 'Incident date', 'd'), F('opposing', 'Other party'), F('conflict', 'Conflict check', 's', ['Not run', 'Clear', 'Possible conflict']), F('followup', 'Follow-up sequence', 's', ['None', 'New lead: 5 touches', 'No-show: 3 touches', 'Unsigned agreement: 3 touches']), F('lost', 'Reason not hired', 's', ['Outside our practice areas', 'Conflict of interest', 'Hired another firm', 'Could not reach', 'No case']), F('made', 'Created', 'd'), F('summary', 'What they need', 'a')],
        views: [['All', () => true], ['New today', (r, q, D) => r.made === D.today], ['Not assigned', (r) => !r.assigned && r.stage !== 'Not hired'], ['Open', (r) => !['Hired', 'Not hired'].includes(r.stage)]] },
    appt: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r) => r.title, cols: ['lead', 'kind', 'attorney', 'date', 'time', 'status'], pills: ['status'], track: ['status'], defaults: () => ({ status: 'Scheduled', dur: 30 }),
        fields: [F('title', 'Title', 't', 0, '*'), F('lead', 'Lead', 'r', 'lead'), F('kind', 'Type', 's', ['Phone consult', 'Video consult', 'In-office consult', 'Attorney busy'], '*'), F('attorney', 'Attorney', 's', ATTY, '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('location', 'Location / link'), F('status', 'Status', 's', ['Scheduled', 'Confirmed', 'Completed', 'No-show', 'Cancelled'])] },
    agree: { one: 'Agreement', many: 'E-signatures', icon: 'pen', title: (r) => r.title, cols: ['lead', 'signer', 'status', 'sent', 'signed'], pills: ['status'], track: ['status'], defaults: () => ({ status: 'Draft' }),
        fields: [F('title', 'Document', 's', ['Contingency fee agreement', 'Flat fee agreement', 'Hourly fee agreement', 'Medical records authorization'], '*'), F('lead', 'Lead', 'r', 'lead', '*'), F('signer', 'Signer’s email', 'e', 0, '*'), F('fee', 'Fee', '$'), F('status', 'Status', 's', ['Draft', 'Sent', 'Signed', 'Declined']), F('sent', 'Sent on', 'd'), F('signed', 'Signed on', 'd')],
        actions: [{ label: 'Send for signature', when: (r) => r.status === 'Draft', run: (ui, r) => { ui.store.update('agree', r.id, { status: 'Sent', sent: ui.D.today }); ui.toast(`Sent to ${r.signer} for signature.`); } }] },
    party: { one: 'Party', many: 'Conflict index', icon: 'shield', title: (r) => r.name, cols: ['role', 'matter', 'attorney'], pills: ['role'], fields: [F('name', 'Name', 't', 0, '*'), F('role', 'Role', 's', ['Current client', 'Former client', 'Adverse party', 'Witness'], '*'), F('matter', 'Matter'), F('attorney', 'Attorney')] },
    task: { one: 'Task', many: 'Tasks', icon: 'check-circle', title: (r) => r.title, cols: ['lead', 'assignee', 'due', 'priority', 'status'], pills: ['priority', 'status'], defaults: () => ({ status: 'Open', priority: 'Normal' }),
        fields: [F('title', 'Task', 't', 0, '*'), F('lead', 'Lead', 'r', 'lead'), F('assignee', 'Assigned to', 's', STAFF, '*'), F('due', 'Due', 'd', 0, '*'), F('priority', 'Priority', 's', ['Low', 'Normal', 'High']), F('status', 'Status', 's', ['Open', 'Done']), F('notes', 'Details', 'a')], views: [['Open', (r) => r.status !== 'Done'], ['All', () => true]] }
};

// Conflict check: search everyone the firm has acted for or against, then record the result on the lead.
function conflictView(ui) {
    const q = ui.U.cq || '', words = H.norm(q).split(' ').filter((w) => w.length > 1);
    const pool = [...ui.store.all('party').map((p) => [p.name, p.role, p.matter, p.attorney]), ...ui.store.all('lead').map((l) => [name(l), 'Lead', l.area + ' · ' + l.stage, l.assigned || 'Not assigned'])];
    const hits = words.length ? pool.filter((p) => words.some((w) => H.norm(p[0]).split(' ').some((x) => x.startsWith(w)))) : [];
    return `<h2 class="cc-h">Conflict check</h2><p class="cc-help">Search the caller <b>and</b> the other party, one at a time. Part of a name is enough. A hit is not always a conflict: read the role and the matter.</p>
        <form class="cc-row" data-submit="conflictSearch"><label class="cc-f grow">Name to search<input name="q" value="${ui.esc(q)}" placeholder="A person or a company" autocomplete="off"></label><button class="cc-btn primary">Search</button></form>
        ${q ? `<div class="cc-scroll"><table class="cc-table"><thead><tr><th>Name</th><th>Role</th><th>Matter</th><th>Attorney</th></tr></thead><tbody>${hits.map((h) => `<tr>${h.map((x) => `<td>${ui.esc(x)}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="4" class="cc-empty">No match in the firm’s records.</td></tr>'}</tbody></table></div>` : ''}
        <h3 class="cc-h3">Record the result</h3><form class="cc-row" data-submit="conflictSave"><label class="cc-f grow">Lead<select name="lead" required><option value="">Choose a lead</option>${ui.store.all('lead').map((l) => `<option value="${l.id}">${ui.esc(name(l))} · ${ui.esc(l.area)}</option>`).join('')}</select></label><label class="cc-f">Result<select name="res"><option>Clear</option><option>Possible conflict</option></select></label><button class="cc-btn primary">Save result</button></form>`;
}

const talk = (q, id, type) => H.text(q.logged('lead', id, type));
const tasks = [
    { id: 1, level: 'Starter', title: 'Log a new phone lead', from: 'Nia Coleman, Intake lead', skill: 'Lead capture',
        brief: (D) => `I just took this call. Please enter it.\n\n“Hi, this is Marcus Ellery, E-L-L-E-R-Y. A forklift hit me at the Dunmore Supply warehouse on ${D.long(D.add(-5))} and my foot is broken. I found you on Google, one of the ads. My number is 555-010-5230 and my email is marcus.ellery@example.com. I’m in Georgia.”\n\nPersonal Injury goes to Atty. Whitlock. I told Marcus we’d call back today, so set the stage to Contacted and log the call with a short summary. The conflict check hasn’t been run yet; leave it that way.`,
        checks: [
            [15, 'Marcus Ellery is entered, spelled right', (q) => q.added('lead', (l) => H.eq(l.first, 'Marcus') && H.eq(l.last, 'Ellery')).length > 0, 'E-L-L-E-R-Y.'],
            [15, 'Phone and email are right', (q) => q.added('lead', (l) => H.phone(l.phone, '5550105230') && H.eq(l.email, 'marcus.ellery@example.com')).length > 0, ''],
            [10, 'Personal Injury, assigned to Atty. Whitlock', (q) => q.added('lead', (l) => l.area === 'Personal Injury' && l.assigned === ATTY[0]).length > 0, ''],
            [10, 'The lead source is Google Ads', (q) => q.added('lead', (l) => l.source === 'Google Ads').length > 0, 'The source tells the firm which marketing works.'],
            [15, 'The incident date is right', (q, D) => q.added('lead', (l) => l.incident === D.add(-5)).length > 0, (D) => D.long(D.add(-5))],
            [10, 'Dunmore Supply is the other party', (q) => q.added('lead', (l) => /dunmore/i.test(l.opposing || '')).length > 0, 'Without it nobody can run the conflict check.'],
            [5, 'The stage is Contacted', (q) => q.added('lead', (l) => l.stage === 'Contacted').length > 0, ''],
            [15, 'The call is logged with what happened', (q) => q.added('lead').some((l) => /forklift|warehouse|foot/i.test(talk(q, l.id, 'call'))), 'Open the lead → Log call.'],
            [5, 'One lead only, conflict check left as Not run', (q) => q.added('lead').length === 1 && q.added('lead')[0].conflict === 'Not run', '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Run a conflict check', from: 'Nia Coleman, Intake lead', skill: 'Conflict screening',
        brief: (D) => `Renata Flores wants a consultation this week. Before anything is booked, run the conflict check on Renata and on the other party.\n\n• Record the result on the lead.\n• If there is a possible conflict: don’t book anything, and don’t tell Renata why. Create a High priority task for Atty. Whitlock, due today (${D.short(D.today)}), naming the party and the matter you found.\n• Add a note on the lead with the names you searched and what came up.`,
        checks: [
            [30, 'The lead is marked Possible conflict', (q) => q.get('lead', 'l1').conflict === 'Possible conflict', 'Harmon Logistics, Inc. is a current client of the firm.'],
            [25, 'Atty. Whitlock has a High priority task today that names Harmon', (q, D) => q.added('task', (t) => t.assignee === ATTY[0] && t.priority === 'High' && t.due === D.today && /harmon/i.test(t.title + ' ' + (t.notes || ''))).length > 0, ''],
            [10, 'The task is linked to Renata’s lead', (q) => q.added('task', (t) => t.lead === 'l1').length > 0, ''],
            [20, 'The note says what was searched and found', (q) => { const t = talk(q, 'l1', 'note'); return /harmon/i.test(t) && /flores|renata/i.test(t); }, 'Name both searches: the caller and the other party.'],
            [10, 'Nothing was booked', (q) => q.added('appt').length === 0, 'No consultation until an attorney clears it.', 'g'],
            [5, 'Renata wasn’t told about the other client', (q) => !/harmon|conflict/i.test(talk(q, 'l1', ['email', 'text'])), 'Who the firm represents is confidential.', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Book a consultation that fits', from: 'Atty. Rafael Sorel', skill: 'Scheduling',
        brief: (D) => `Please book Curtis Bell for a 30-minute consultation with me on ${D.long(D.wd(2))}. Curtis’s available hours and preferred type are on the lead.\n\nLook at my calendar first. I need the slot clear of everything else, with at least 15 minutes free before and after.\n\nThen move Curtis to Consult booked and send a confirmation email with the day, the time and how we’ll meet.`,
        checks: [
            [15, 'A consultation is booked for Curtis with Atty. Sorel', (q) => q.added('appt', (a) => a.lead === 'l2' && a.attorney === ATTY[1]).length > 0, ''],
            [10, 'It is a 30-minute video consult', (q) => q.added('appt', (a) => a.lead === 'l2' && a.kind === 'Video consult' && +a.dur === 30).length > 0, 'Curtis prefers video.'],
            [15, 'It is on the right day, inside Curtis’s hours', (q, D) => q.added('appt', (a) => a.lead === 'l2' && a.date === D.wd(2) && H.mins(a.time) >= 780 && H.mins(a.time) + 30 <= 960).length > 0, (D) => `${D.long(D.wd(2))}, between 1:00 and 4:00 PM.`],
            [30, 'It is clear of the attorney’s calendar, with 15 minutes each side', (q, D) => q.added('appt', (a) => a.lead === 'l2' && a.date === D.wd(2)).some((a) => H.mins(a.time) >= 885 && H.mins(a.time) + (+a.dur || 30) <= 915), 'Mediation ends at 2:30 PM and the next meeting starts at 3:30 PM, so 2:45 PM is the only start that leaves 15 minutes on both sides.'],
            [10, 'Curtis is at Consult booked', (q) => q.get('lead', 'l2').stage === 'Consult booked', ''],
            [15, 'The confirmation has the time and says it is by video', (q) => { const t = talk(q, 'l2', 'email'); return /2:45/.test(t) && /video/i.test(t); }, ''],
            [5, 'The attorney’s own appointments weren’t moved', (q) => q.untouched('appt', [], true), '', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Recover a no-show', from: 'Nia Coleman, Intake lead', skill: 'Follow-up',
        brief: (D) => `Imani Rhodes missed the phone consultation with Atty. Park (see the note on the lead). Let’s try to save it.\n\n• Mark the appointment No-show. Don’t delete it.\n• Move Imani back to Contacted and start the No-show follow-up sequence.\n• Send a kind text: we missed you, and offer to rebook. No blame.\n• Give yourself a task to call Imani on ${D.long(D.wd(1))}.`,
        checks: [
            [20, 'The appointment is marked No-show', (q) => (q.get('appt', 'ap1') || {}).status === 'No-show', 'Deleting it would lose the history.'],
            [15, 'Imani is back at Contacted', (q) => q.get('lead', 'l3').stage === 'Contacted', ''],
            [15, 'The No-show follow-up sequence is on', (q) => /^No-show/.test(q.get('lead', 'l3').followup), ''],
            [20, 'A text offers to rebook', (q) => /re-?book|re-?schedul|(another|new|better|different) (time|date|day)/i.test(talk(q, 'l3', 'text')), ''],
            [10, 'The text doesn’t blame Imani', (q) => { const t = talk(q, 'l3', 'text'); return t.trim() && !/you failed|didn.?t bother|your fault|unacceptable|wasted/i.test(t); }, ''],
            [20, 'You have a call-back task for the next business day', (q, D) => q.added('task', (t) => t.lead === 'l3' && t.assignee === 'Me (VA)' && t.due === D.wd(1)).length > 0, (D) => D.long(D.wd(1))]
        ] },
    { id: 5, level: 'Core', title: 'Merge a duplicate lead', from: 'Nia Coleman, Intake lead', skill: 'Clean data',
        brief: () => `Tobias Granger is in the system twice: once from last week’s call and once from today’s web form, under “Toby”.\n\n• Keep the first record (it has the history) and merge the web form lead into it.\n• The new phone number is the right one. Make sure the kept record has it.\n• Keep the original lead source.\n• Add a note: when the duplicate came in and that the number changed.`,
        checks: [
            [30, 'The duplicate is gone and the first record is kept', (q) => !!q.get('lead', 'l4') && !q.get('lead', 'l5'), 'Open Tobias Granger → More → Merge a duplicate, and choose Toby.'],
            [25, 'The kept record has the new phone number', (q) => !q.get('lead', 'l5') && H.phone((q.get('lead', 'l4') || {}).phone, '5550105244'), 'A merge keeps the first record’s own values, so update the phone yourself: (555) 010-5244.'],
            [15, 'The lead source is still Facebook', (q) => (q.get('lead', 'l4') || {}).source === 'Facebook', '', 'g'],
            [20, 'A note explains the duplicate and the new number', (q) => { const t = talk(q, 'l4', 'note'); return /duplicate|merge|twice|web form/i.test(t) && /phone|number/i.test(t); }, ''],
            [10, 'No other lead was changed', (q) => q.untouched('lead', ['l4', 'l5']), '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Send one agreement, close another', from: 'Atty. Rafael Sorel', skill: 'E-signature',
        brief: (D) => `Two files are ready.\n\n1. Helen Marsh: send the fee agreement for signature. Look at the notes for the kind of fee and the amount. Move Helen to Agreement sent.\n2. Devon Achebe: check whether the agreement came back. If it is signed, move Devon to Hired, email a welcome, and give Atty. Whitlock a task to open the matter, due ${D.long(D.wd(1))}.`,
        checks: [
            [20, 'Helen’s Flat fee agreement was sent', (q) => q.added('agree', (g) => g.lead === 'l6' && g.title === 'Flat fee agreement' && g.status === 'Sent').length > 0, 'Create it, then open it and press Send for signature.'],
            [10, 'The fee is $1,200', (q) => q.added('agree', (g) => g.lead === 'l6' && H.is(g.fee, 1200)).length > 0, 'It is in the note from the consultation.'],
            [10, 'It went to Helen’s email', (q) => q.added('agree', (g) => H.eq(g.signer, 'helen.marsh@example.com')).length > 0, ''],
            [10, 'Helen is at Agreement sent', (q) => q.get('lead', 'l6').stage === 'Agreement sent', ''],
            [15, 'Devon is Hired', (q) => q.get('lead', 'l7').stage === 'Hired', 'E-signatures shows the agreement as Signed.'],
            [15, 'Devon got a welcome email', (q) => /welcome/i.test(talk(q, 'l7', 'email')), ''],
            [15, 'Atty. Whitlock has a task to open the matter, on time', (q, D) => q.added('task', (t) => t.lead === 'l7' && t.assignee === ATTY[0] && t.due === D.wd(1)).length > 0, ''],
            [5, 'Devon’s signed agreement was left as it is', (q) => q.untouched('agree', [], true), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Decline a lead the right way', from: 'Atty. Dana Whitlock', skill: 'Professional decline',
        brief: () => `Paula Strand needs a patent lawyer in Oregon. We don’t do patents and we aren’t licensed there.\n\n• Move Paula to Not hired with the right reason.\n• Send an email that: says clearly that we can’t represent Paula, gives no advice about the patent, warns that legal deadlines may apply so Paula should speak with another lawyer soon, and points to the Oregon State Bar’s lawyer referral service.\n• Add a note that the decline was sent. Make sure no follow-up sequence is running.`,
        checks: [
            [20, 'Paula is at Not hired', (q) => q.get('lead', 'l8').stage === 'Not hired', ''],
            [15, 'The reason is Outside our practice areas', (q) => q.get('lead', 'l8').lost === 'Outside our practice areas', ''],
            [20, 'The email clearly says the firm can’t represent Paula', (q) => /(can.?t|cannot|unable to|not (be )?able to|won.?t be able to|do not|don.?t)\s[^.]{0,40}(represent|take|help|assist|handle|(be|act as) your (lawyer|attorney))/i.test(talk(q, 'l8', 'email')), 'No “maybe later”: a vague answer can leave someone thinking they have a lawyer.'],
            [15, 'It warns about deadlines', (q) => /deadline|time limit/i.test(talk(q, 'l8', 'email')), ''],
            [15, 'It points to the Oregon State Bar', (q) => /oregon state bar/i.test(talk(q, 'l8', 'email')), ''],
            [10, 'A note records the decline', (q) => /declin|not hired|can.?t represent|cannot represent/i.test(talk(q, 'l8', 'note')), ''],
            [5, 'No follow-up sequence and no advice on the patent', (q) => q.get('lead', 'l8').followup === 'None' && !/you should (file|patent|apply)|provisional|patentable/i.test(talk(q, 'l8', 'email')), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Triage the morning’s new leads', from: 'Nia Coleman, Intake lead', skill: 'Prioritizing',
        brief: (D) => `Four new leads are waiting without an attorney: Victor, Sofia, Andre and Grace. (Leave Toby Granger; I’m handling that one.)\n\n1. Set each one’s priority: Urgent when a legal date is days away; Normal when there is a real date months out; Low when they say there is no rush.\n2. Assign them: Personal Injury and Criminal Defense → Atty. Whitlock. Family Law and Estate Planning → Atty. Sorel.\n3. For each Urgent lead, give the attorney a High priority task due today (${D.short(D.today)}) that says what the date is about.\n4. Start the 5-touch new lead sequence for the ones that aren’t urgent.\n\nDon’t tell anyone whether they still have a case. That’s for the attorney.`,
        checks: [
            [12, 'Victor Osman is Urgent', (q) => q.get('lead', 'l9').priority === 'Urgent', 'The two-year date in the message is about a week away.'],
            [12, 'Andre Kimball is Urgent', (q) => q.get('lead', 'l11').priority === 'Urgent', 'A court appearance tomorrow.'],
            [8, 'Grace Tolliver is Normal', (q) => q.get('lead', 'l12').priority === 'Normal', 'The wedding is a real date, five months out.'],
            [8, 'Sofia Lindgren is Low', (q) => q.get('lead', 'l10').priority === 'Low', '“No rush.”'],
            [16, 'All four go to the right attorney', (q) => q.get('lead', 'l9').assigned === ATTY[0] && q.get('lead', 'l11').assigned === ATTY[0] && q.get('lead', 'l10').assigned === ATTY[1] && q.get('lead', 'l12').assigned === ATTY[1], ''],
            [14, 'A High priority task today for Victor, naming the deadline', (q, D) => q.added('task', (t) => t.lead === 'l9' && t.assignee === ATTY[0] && t.priority === 'High' && t.due === D.today && /limit|deadline|two.?year|2.?year|statute|sol\b/i.test(t.title + ' ' + (t.notes || ''))).length > 0, ''],
            [14, 'A High priority task today for Andre, naming the court date', (q, D) => q.added('task', (t) => t.lead === 'l11' && t.assignee === ATTY[0] && t.priority === 'High' && t.due === D.today && /court|appearance|hearing|arraign|arrest/i.test(t.title + ' ' + (t.notes || ''))).length > 0, ''],
            [10, 'The new lead sequence is on for Sofia and Grace', (q) => /^New lead/.test(q.get('lead', 'l10').followup) && /^New lead/.test(q.get('lead', 'l12').followup), ''],
            [6, 'Only these four leads were changed', (q) => q.untouched('lead', ['l9', 'l10', 'l11', 'l12']), '', 'g']
        ] }
];

define({ id: 'lead', name: 'LEAD CIRCLE', sim: 'Lead Circle', niche: 'Reception & Intake', like: 'Lawmatics and Clio Grow', firm: 'Northlight Legal Group', icon: 'user-plus', accent: '#b4350f', dark: '#3b1d16', tint: '#fdf0eb',
    intro: 'Run a law firm’s intake pipeline: capture leads, check conflicts, book consultations, send agreements for signature, follow up, and close each lead as hired or not hired.',
    nav: [['home', 'Dashboard', 'home'], ['board:lead', 'Pipeline', 'cards'], ['obj:lead', 'Leads', 'user-plus'], ['view:conflict', 'Conflict check', 'shield'], ['cal', 'Calendar', 'calendar'], ['obj:appt', 'Appointments', 'clock'], ['obj:agree', 'E-signatures', 'pen'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['lead', 'appt', 'agree', 'task'], views: { conflict: conflictView }, order: { lead: ['appt', 'agree', 'task'] },
    calendar: [{ obj: 'appt', date: 'date', time: 'time', title: (r) => `${r.title} (${String(r.attorney || '').split(' ').pop()})`, when: (r) => r.status !== 'Cancelled' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }],
    dash: (q, D) => ({ tiles: [[q.all('lead').filter((l) => l.made === D.today).length, 'New leads today', 'obj:lead'], [q.all('lead').filter((l) => !l.assigned && l.stage !== 'Not hired').length, 'Not assigned', 'obj:lead'], [q.all('agree').filter((g) => g.status === 'Sent').length, 'Waiting for signature', 'obj:agree'], [q.all('lead').filter((l) => l.stage === 'Hired').length, 'Hired', 'board:lead']], bars: ['lead', 'Leads by stage'], lists: [['Next appointments', 'appt', q.all('appt').filter((a) => a.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Consultation confirmed', 'email', 'Your consultation is confirmed', 'Hello [first name],\n\nYour consultation with [attorney] is confirmed for [day] at [time] by [phone / video].\n\nReply to this message if you need to change it.\n\nNorthlight Legal Group'], ['Missed appointment', 'text', '', 'Hi [first name], this is Northlight Legal Group. '], ['Decline', 'email', 'Your inquiry to Northlight Legal Group', 'Hello [first name],\n\nThank you for contacting us.\n\n']],
    acts: {
        conflictSearch: (ui, d) => { ui.U.cq = d.q.trim(); ui.render(); },
        conflictSave: (ui, d) => { if (!d.lead) return; ui.store.update('lead', d.lead, { conflict: d.res }); ui.toast(`Conflict check saved: ${d.res}.`); ui.render(); }
    } });
})();
