/* CLIENT CIRCLE — an executive's client relationships and deals (prepares trainees for HubSpot-type systems). Everyone is fictional. */
(function () {
const { define, F, H } = CMSCore;
const BOSS = 'Jordan Ellis (CEO)', STAFF = ['Me (EA)', 'Tara Voss (Sales)', BOSS];
const STAGES = ['Discovery booked', 'Qualified', 'Proposal sent', 'Contract sent', 'Closed won', 'Closed lost'];
const name = (r) => [r.first, r.last].filter(Boolean).join(' ');
const usd = (n) => '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const open = (q) => q.all('deal').filter((d) => !/^Closed/.test(d.stage));
const total = (l) => l.reduce((n, d) => n + (H.num(d.amount) || 0), 0);

function seed(D) {
    const c = (id, first, last, title, company, phone, email, life, x) => Object.assign({ id, first, last, title, company, phone, email, life, owner: STAFF[1], city: '', source: '', notes: '' }, x);
    const d = (id, nm, stage, amount, close, contact, company, x) => Object.assign({ id, name: nm, stage, amount, close, contact, company, owner: STAFF[1], lost: '' }, x);
    return {
        company: [['o1', 'Halden Outdoor', 'haldenoutdoor.example.com', 'Retail', 'Denver, CO'], ['o2', 'Pinecrest Clinics', 'pinecrest.example.com', 'Healthcare', 'Austin, TX'], ['o3', 'Verano Foods', 'veranofoods.example.com', 'Food and drink', 'San Diego, CA'], ['o4', 'Slate & Co. Architects', 'slateco.example.com', 'Architecture', 'Boston, MA'], ['o5', 'Orbit Learning', 'orbitlearning.example.com', 'Education', 'Chicago, IL'], ['o6', 'Juno Travel', 'junotravel.example.com', 'Travel', 'Miami, FL'], ['o7', 'Northbank Credit Union', 'northbank.example.com', 'Finance', 'Seattle, WA'], ['o8', 'Marrow Media', 'marrowmedia.example.com', 'Media', 'New York, NY']].map(([id, nm, domain, industry, city]) => ({ id, name: nm, domain, industry, city })),
        contact: [
            c('c1', 'Astrid', 'Halden', 'Founder', 'o1', '(555) 010-8101', 'astrid@haldenoutdoor.example.com', 'Customer'), c('c2', 'Dr. Leon', 'Pruitt', 'Medical Director', 'o2', '(555) 010-8102', 'lpruitt@pinecrest.example.com', 'Opportunity'), c('c3', 'Camila', 'Duarte', 'VP Marketing', 'o3', '(555) 010-8103', 'camila.duarte@veranofoods.example.com', 'Opportunity', { city: 'San Diego (Pacific time)' }),
            c('c4', 'Winston', 'Slate', 'Partner', 'o4', '(555) 010-8104', 'winston@slateco.example.com', 'Opportunity'), c('c5', 'Farah', 'Idris', 'Head of Programs', 'o5', '(555) 010-8105', 'farah.idris@orbitlearning.example.com', 'Customer', { source: 'Conference', notes: 'Prefers calls before noon.' }), c('c6', 'F.', 'Idris', '', '', '(555) 010-8155', 'farah.idris@orbitlearning.example.com', 'Lead', { source: 'Website form', notes: '' }),
            c('c7', 'Beau', 'Castellano', 'Owner', 'o6', '(555) 010-8107', 'beau@junotravel.example.com', 'Opportunity'), c('c8', 'Ingrid', 'Solberg', 'COO', 'o7', '(555) 010-8108', 'isolberg@northbank.example.com', 'Customer'), c('c9', 'Theo', 'Marrow', 'Publisher', 'o8', '(555) 010-8109', 'theo@marrowmedia.example.com', 'Customer'), c('c10', 'Nadine', 'Okoro', 'Operations Manager', 'o1', '(555) 010-8110', 'nadine@haldenoutdoor.example.com', 'Customer'),
            c('c11', 'Pavel', 'Ruzicka', 'Consultant', '', '(555) 010-8111', 'pavel.r@example.com', 'Lead'), c('c12', 'Simone', 'Achterberg', 'Finance Lead', 'o7', '(555) 010-8112', 'sachterberg@northbank.example.com', 'Customer')
        ],
        deal: [
            d('d1', 'Pinecrest – patient portal', 'Proposal sent', 18500, D.add(-6), 'c2', 'o2'), d('d2', 'Verano Foods – spring campaign', 'Qualified', 12000, D.add(40), 'c3', 'o3'), d('d3', 'Slate & Co. – website rebuild', 'Contract sent', 26000, D.add(-3), 'c4', 'o4'), d('d4', 'Juno Travel – booking site', 'Proposal sent', 9400, D.add(-12), 'c7', 'o6'),
            d('d5', 'Northbank – annual report', 'Contract sent', 14250, D.add(9), 'c8', 'o7'), d('d6', 'Halden Outdoor – photo library', 'Discovery booked', 6800, D.add(55), 'c1', 'o1'), d('d7', 'Marrow Media – newsletter', 'Closed won', 7500, D.add(-30), 'c9', 'o8'), d('d8', 'Orbit Learning – course videos', 'Contract sent', 21300, D.add(16), 'c5', 'o5')
        ],
        ticket: [{ id: 'k1', subject: 'Wrong logo on the March invoice', status: 'Waiting on us', priority: 'Medium', contact: 'c12', company: 'o7', owner: STAFF[1], made: D.add(-2), notes: '' }],
        meeting: [
            { id: 'e1', title: 'Leadership team', date: D.wd(3), time: '09:00', dur: 90, contact: '', location: 'Office', agenda: '' }, { id: 'e2', title: 'Lunch (protected)', date: D.wd(3), time: '12:00', dur: 60, contact: '', location: '', agenda: '' }, { id: 'e3', title: 'Investor call', date: D.wd(3), time: '14:00', dur: 60, contact: '', location: 'Video', agenda: '' },
            { id: 'e4', title: 'Budget review', date: D.wd(2), time: '10:00', dur: 60, contact: '', location: 'Office', agenda: '' }, { id: 'e5', title: 'Contract walk-through: Northbank', date: D.wd(1), time: '15:00', dur: 45, contact: 'c8', location: 'Video', agenda: '' }
        ],
        task: [{ id: 't1', title: 'Book flights for the Denver visit', contact: 'c1', deal: '', assignee: 'Me (EA)', due: D.wd(4), priority: 'Medium', status: 'Open', notes: '' }],
        activity: [
            { id: 'a1', obj: 'contact', rid: 'c5', type: 'call', subject: 'Contract questions', body: 'Farah asked about the payment schedule. Sent the revised version.', date: D.add(-4) }, { id: 'a2', obj: 'contact', rid: 'c6', type: 'email', subject: 'Website form', body: 'New direct line: (555) 010-8155. Please use this one.', date: D.add(-1) },
            { id: 'a3', obj: 'deal', rid: 'd3', type: 'email', subject: 'Re: contract', body: 'Winston: “We’re reading it this week.”', date: D.add(-5) }, { id: 'a4', obj: 'deal', rid: 'd8', type: 'note', body: 'Farah’s board meets before the close date.', date: D.add(-4) }
        ]
    };
}

const objects = {
    contact: { one: 'Contact', many: 'Contacts', icon: 'users', title: name, layout: 'three', acts: ['note', 'call', 'email'], mergeable: true, pills: ['life'], cols: ['title', 'company', 'email', 'phone', 'life'], sub: (r, q) => [r.title, q.title('company', r.company)].filter(Boolean).join(', '), defaults: () => ({ life: 'Lead', owner: 'Me (EA)' }), track: ['life'],
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('title', 'Job title'), F('company', 'Company', 'r', 'company'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('city', 'City / time zone'), F('life', 'Lifecycle stage', 's', ['Lead', 'Opportunity', 'Customer', 'Partner']), F('source', 'Source', 's', ['Conference', 'Website form', 'Referral', 'LinkedIn', 'Other']), F('owner', 'Owner', 's', STAFF), F('notes', 'About', 'a')],
        views: [['All', () => true], ['Customers', (r) => r.life === 'Customer'], ['Leads', (r) => r.life === 'Lead']] },
    company: { one: 'Company', many: 'Companies', icon: 'landmark', title: (r) => r.name, layout: 'three', acts: ['note', 'call', 'email'], cols: ['industry', 'city', 'domain'], sub: (r) => r.domain, fields: [F('name', 'Company name', 't', 0, '*'), F('domain', 'Website domain'), F('industry', 'Industry'), F('city', 'City')] },
    deal: { one: 'Deal', many: 'Deals', icon: 'chart', title: (r) => r.name, layout: 'three', acts: ['note', 'call', 'email'], board: 'stage', sum: 'amount', track: ['stage'], pills: ['stage'], cols: ['stage', 'amount', 'close', 'company', 'owner'], card: ['company', 'amount', 'close'], defaults: () => ({ stage: 'Discovery booked', owner: 'Me (EA)' }), sub: (r) => usd(r.amount),
        fields: [F('name', 'Deal name', 't', 0, '*'), F('stage', 'Stage', 's', STAGES, '*'), F('amount', 'Amount', '$'), F('close', 'Close date', 'd'), F('contact', 'Contact', 'r', 'contact'), F('company', 'Company', 'r', 'company'), F('owner', 'Owner', 's', STAFF), F('lost', 'Reason lost', 's', ['Price', 'Chose a competitor', 'No budget', 'Timing', 'No response'])],
        views: [['Open', (r) => !/^Closed/.test(r.stage)], ['Past close date', (r, q, D) => !/^Closed/.test(r.stage) && r.close && r.close < D.today], ['All', () => true]] },
    ticket: { one: 'Ticket', many: 'Tickets', icon: 'headset', title: (r) => r.subject, layout: 'three', acts: ['note', 'call', 'email'], board: 'status', track: ['status', 'priority'], pills: ['status', 'priority'], cols: ['status', 'priority', 'contact', 'company', 'owner', 'made'], card: ['contact', 'priority'], defaults: (D) => ({ status: 'New', priority: 'Medium', made: D.today, owner: 'Me (EA)' }),
        fields: [F('subject', 'Subject', 't', 0, '*'), F('status', 'Status', 's', ['New', 'Waiting on us', 'Waiting on contact', 'Closed'], '*'), F('priority', 'Priority', 's', ['High', 'Medium', 'Low'], '*'), F('contact', 'Contact', 'r', 'contact'), F('company', 'Company', 'r', 'company'), F('owner', 'Owner', 's', STAFF), F('made', 'Opened', 'd'), F('notes', 'Description', 'a')] },
    meeting: { one: 'Meeting', many: 'Meetings', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'contact', 'location'], defaults: () => ({ dur: 30 }), fields: [F('title', 'Title', 't', 0, '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time (Eastern)', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('contact', 'With', 'r', 'contact'), F('deal', 'Deal', 'r', 'deal'), F('location', 'Location / link'), F('agenda', 'Agenda', 'a')] },
    task: { one: 'Task', many: 'Tasks', icon: 'check-circle', title: (r) => r.title, cols: ['contact', 'deal', 'assignee', 'due', 'priority', 'status'], pills: ['priority', 'status'], defaults: () => ({ status: 'Open', priority: 'Medium' }), fields: [F('title', 'Task', 't', 0, '*'), F('contact', 'Contact', 'r', 'contact'), F('deal', 'Deal', 'r', 'deal'), F('assignee', 'Assigned to', 's', STAFF, '*'), F('due', 'Due', 'd', 0, '*'), F('priority', 'Priority', 's', ['High', 'Medium', 'Low']), F('status', 'Status', 's', ['Open', 'Done']), F('notes', 'Details', 'a')], views: [['Open', (r) => r.status !== 'Done'], ['All', () => true]] }
};

const said = (q, o, id, type) => H.text(q.logged(o, id, type));
const tasks = [
    { id: 1, level: 'Starter', title: 'Add someone from a business card', from: 'Jordan Ellis, CEO', skill: 'Contacts and companies',
        brief: () => `Met someone great at the design conference. The card says:\n\nMAEVE LOCKHART\nDirector of Brand, Copper Finch Coffee\nmaeve@copperfinch.example.com · (555) 010-8120\ncopperfinch.example.com · Portland, OR\n\nPlease add the company (industry: Food and drink) and the contact, and link them. Lifecycle stage Lead, source Conference, and make yourself the owner. Add a note: we talked about packaging for their new cold brew.`,
        checks: [
            [15, 'Copper Finch Coffee is a company', (q) => q.added('company', (c) => /copper finch/i.test(c.name)).length > 0, ''],
            [10, 'The domain, industry and city are filled in', (q) => q.added('company', (c) => /copperfinch\.example\.com/i.test(c.domain || '') && /food/i.test(c.industry || '') && /portland/i.test(c.city || '')).length > 0, ''],
            [15, 'Maeve Lockhart is a contact with the right email and phone', (q) => q.added('contact', (c) => H.eq(c.first, 'Maeve') && H.eq(c.last, 'Lockhart') && H.eq(c.email, 'maeve@copperfinch.example.com') && H.phone(c.phone, '5550108120')).length > 0, ''],
            [10, 'The job title is Director of Brand', (q) => q.added('contact', (c) => H.eq(c.title, 'Director of Brand')).length > 0, ''],
            [20, 'Maeve is linked to Copper Finch Coffee', (q) => q.added('contact', (c) => q.added('company', (o) => o.id === c.company).length > 0).length > 0, 'Add the company first, then choose it on the contact.'],
            [10, 'Lead, from a Conference, owned by you', (q) => q.added('contact', (c) => c.life === 'Lead' && c.source === 'Conference' && c.owner === 'Me (EA)').length > 0, ''],
            [15, 'The note mentions the packaging', (q) => q.added('contact').some((c) => /packag|cold brew/i.test(said(q, 'contact', c.id))), ''],
            [5, 'One contact and one company were created', (q) => q.added('contact').length === 1 && q.added('company').length === 1, '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Create a deal from an email', from: 'Jordan Ellis, CEO', skill: 'Deals',
        brief: (D) => `Please turn this into a deal:\n\n“Jordan, we’d like to go ahead with a proposal for the member app. Our budget is $32,500 and we need to decide by ${D.long(D.add(45))}. — Ingrid Solberg, Northbank Credit Union”\n\nName it “Northbank – member app”. Put it in Qualified, link Ingrid and the company, and make Tara Voss the owner. Then give Tara a High priority task on the deal to send the proposal, due ${D.long(D.wd(5))}.`,
        checks: [
            [15, 'The deal is there, with the name as asked', (q) => q.added('deal', (d) => /northbank.*member app/i.test(d.name)).length > 0, ''],
            [15, 'The amount is $32,500', (q) => q.added('deal', (d) => H.is(d.amount, 32500)).length > 0, ''],
            [10, 'It is in Qualified', (q) => q.added('deal', (d) => d.stage === 'Qualified').length > 0, ''],
            [15, 'The close date is the decision date', (q, D) => q.added('deal', (d) => d.close === D.add(45)).length > 0, (D) => D.long(D.add(45))],
            [15, 'Ingrid and Northbank are linked', (q) => q.added('deal', (d) => d.contact === 'c8' && d.company === 'o7').length > 0, ''],
            [5, 'Tara is the owner', (q) => q.added('deal', (d) => /Tara/.test(d.owner)).length > 0, ''],
            [20, 'Tara has the High priority proposal task on the deal, on time', (q, D) => q.added('task', (t) => /Tara/.test(t.assignee) && t.priority === 'High' && t.due === D.wd(5) && q.added('deal', (d) => d.id === t.deal).length > 0).length > 0, ''],
            [5, 'The other Northbank deal wasn’t changed', (q) => q.untouched('deal', [], true) && q.added('deal').length === 1, '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Log a call and what comes next', from: 'Jordan Ellis, CEO', skill: 'Activity logging',
        brief: (D) => `Just got off the phone with Dr. Leon Pruitt about the Pinecrest patient portal. Please log it on the deal:\n\n• Leon likes the proposal, but the board wants two phases instead of one.\n• Phase 1 is $11,000. Phase 2 is $7,500, next year.\n• Leon needs a revised proposal by ${D.long(D.wd(4))}. The board meets ${D.long(D.add(21))}.\n\nThen update the deal: it’s only worth phase 1 for now, and it closes on the day of the board meeting. Leave the stage. Give Tara a High priority task for the revised proposal, and send Leon a short email that sums up what we agreed.`,
        checks: [
            [20, 'The call is on the deal with both phases', (q) => { const t = said(q, 'deal', 'd1', 'call'); return /phase/i.test(t) && H.money(t, 11000) && H.money(t, 7500); }, 'Open the deal → Log call.'],
            [15, 'The deal is worth $11,000', (q) => H.is(q.get('deal', 'd1').amount, 11000), 'Only what can close now belongs in the forecast.'],
            [15, 'The close date is the board meeting', (q, D) => q.get('deal', 'd1').close === D.add(21), (D) => D.long(D.add(21))],
            [10, 'The stage is still Proposal sent', (q) => q.get('deal', 'd1').stage === 'Proposal sent', '', 'g'],
            [20, 'Tara has the revised proposal task on the deal, on time', (q, D) => q.added('task', (t) => /Tara/.test(t.assignee) && t.priority === 'High' && t.deal === 'd1' && t.due === D.wd(4)).length > 0, (D) => D.long(D.wd(4))],
            [20, 'The email to Leon sums up phase 1 and the revised proposal', (q) => { const t = said(q, 'deal', 'd1', 'email') + said(q, 'contact', 'c2', 'email'); return /phase 1|phase one|first phase/i.test(t) && /proposal/i.test(t); }, '']
        ] },
    { id: 4, level: 'Core', title: 'Schedule across time zones', from: 'Jordan Ellis, CEO', skill: 'Scheduling',
        brief: (D) => `Camila Duarte (Verano Foods) wants 45 minutes with me on ${D.long(D.wd(3))} about the spring campaign. Camila can do any time from 8:00 to 11:00 AM, their time. Check the contact for where Camila is.\n\nMy calendar is in Eastern time. Don’t touch lunch or anything already booked.\n\n• Put the meeting on my calendar, linked to Camila and the deal, as a video call.\n• Add an agenda with at least three points.\n• Email Camila the time in both time zones.`,
        checks: [
            [15, 'A 45-minute meeting is booked with Camila', (q) => q.added('meeting', (m) => m.contact === 'c3' && +m.dur === 45).length > 0, ''],
            [10, 'It is on the right day', (q, D) => q.added('meeting', (m) => m.contact === 'c3' && m.date === D.wd(3)).length > 0, (D) => D.long(D.wd(3))],
            [30, 'The time works for both calendars', (q, D) => q.added('meeting', (m) => m.contact === 'c3' && m.date === D.wd(3)).some((m) => { const s = H.mins(m.time); return s >= 660 && s + 45 <= 840 && !q.all('meeting').some((x) => x.id !== m.id && H.clash(m, x)); }), 'Pacific is 3 hours behind: Camila’s 8:00 to 11:00 AM is 11:00 AM to 2:00 PM Eastern. With lunch protected, start between 11:00 and 11:15 AM or between 1:00 and 1:15 PM Eastern.'],
            [10, 'It is linked to the deal, by video', (q) => q.added('meeting', (m) => m.deal === 'd2' && /video|zoom|meet|teams/i.test(m.location || '')).length > 0, ''],
            [10, 'The agenda has three points or more', (q) => q.added('meeting', (m) => String(m.agenda || '').split(/\n|;|•/).filter((x) => x.trim().length > 3).length >= 3).length > 0, 'One point on each line.'],
            [20, 'The email gives both time zones', (q) => { const t = said(q, 'contact', 'c3', 'email') + said(q, 'deal', 'd2', 'email'); return /pacific|\bP[SD]?T\b/i.test(t) && /eastern|\bE[SD]?T\b/i.test(t) && /\d/.test(t); }, 'For example: 8:00 AM Pacific / 11:00 AM Eastern.'],
            [5, 'Nothing already booked was moved', (q) => q.untouched('meeting', [], true), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Merge a duplicate contact', from: 'Tara Voss, Sales', skill: 'Clean data',
        brief: () => `Farah Idris is in here twice. The second one, “F. Idris”, came from the website form yesterday.\n\n• Keep the full record (it has the title, the company and the history) and merge the other one into it.\n• Read the form’s message on the duplicate before you merge: the number on the kept record is out of date.\n• The kept record should stay a Customer with the source Conference.\n• Add a note that the records were merged and the number was updated.`,
        checks: [
            [30, 'The duplicate is gone and the full record is kept', (q) => !!q.get('contact', 'c5') && !q.get('contact', 'c6'), 'Open Farah Idris → More → Merge a duplicate, and choose F. Idris.'],
            [30, 'The kept record has the new direct line', (q) => !q.get('contact', 'c6') && H.phone((q.get('contact', 'c5') || {}).phone, '5550108155'), 'A merge keeps the first record’s own values. Update the phone to (555) 010-8155.'],
            [10, 'Farah is still a Customer from a Conference', (q) => { const c = q.get('contact', 'c5') || {}; return c.life === 'Customer' && c.source === 'Conference' && c.first === 'Farah'; }, '', 'g'],
            [20, 'A note records the merge and the new number', (q) => { const t = said(q, 'contact', 'c5', 'note'); return /merge|duplicate/i.test(t) && /number|phone|line|8155/i.test(t); }, ''],
            [10, 'No other contact was changed', (q) => q.untouched('contact', ['c5', 'c6']), '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Turn the inbox into tickets', from: 'Tara Voss, Sales', skill: 'Support triage',
        brief: () => `Three client emails came in overnight. Please make a ticket for each, linked to the contact and the company, with you as the owner.\n\n1. Astrid Halden (Halden Outdoor): “Our site is down and we have a sale starting in an hour!”\n2. Theo Marrow (Marrow Media): “Could you resend last month’s newsletter report when you get a chance?”\n3. Simone Achterberg (Northbank): “Any news on the logo on our invoice?”\n\nPriorities: High when a client can’t do business, Medium when something is wrong, Low for simple requests. Look before you add: one of these already has a ticket. For that one, log the email on the ticket and leave it Waiting on us.\n\nReply to Astrid right away from the ticket, and say when they’ll hear from us next.`,
        checks: [
            [20, 'Astrid’s ticket is High priority and linked', (q) => q.added('ticket', (t) => t.contact === 'c1' && t.company === 'o1' && t.priority === 'High').length > 0, ''],
            [15, 'Theo’s ticket is Low priority and linked', (q) => q.added('ticket', (t) => t.contact === 'c9' && t.company === 'o8' && t.priority === 'Low').length > 0, ''],
            [5, 'You own both', (q) => { const t = q.added('ticket'); return t.length >= 2 && t.every((x) => x.owner === 'Me (EA)'); }, ''],
            [20, 'No second ticket for the invoice logo', (q) => !q.added('ticket', (t) => t.contact === 'c12' || t.company === 'o7').length && !!q.get('ticket', 'k1'), 'It was already open.', 'g'],
            [15, 'Simone’s email is on the ticket that was there', (q) => q.logged('ticket', 'k1').length > 0, ''],
            [5, 'That ticket is still Waiting on us', (q) => q.get('ticket', 'k1').status === 'Waiting on us', '', 'g'],
            [20, 'Astrid got a reply that says when they’ll hear next', (q) => q.added('ticket', (t) => t.contact === 'c1').some((t) => /minute|hour|\bby\b|\d\s?(am|pm)|within|before|shortly after/i.test(said(q, 'ticket', t.id, 'email'))), 'Give a time: “I’ll update you within 15 minutes.”']
        ] },
    { id: 7, level: 'Advanced', title: 'Clean up the pipeline', from: 'Jordan Ellis, CEO', skill: 'Pipeline hygiene',
        brief: (D) => `Our forecast is wrong because three open deals are past their close dates. Find them. Here’s what I know:\n\n• Slate & Co.: Winston signed this morning! Close it as won, dated today. Winston is a Customer now.\n• Juno Travel: Beau went with a cheaper agency. Close it as lost, dated today, with the right reason. Send Beau a gracious email that leaves the door open.\n• Pinecrest: still alive, but slow. Move the close date to ${D.long(D.add(30))} and note why on the deal.\n\nThen put a note on the Slate & Co. deal with the total of the open pipeline after your changes.`,
        checks: [
            [18, 'Slate & Co. is Closed won, dated today', (q, D) => { const d = q.get('deal', 'd3'); return d.stage === 'Closed won' && d.close === D.today; }, ''],
            [7, 'Winston is a Customer', (q) => q.get('contact', 'c4').life === 'Customer', ''],
            [15, 'Juno Travel is Closed lost, dated today', (q, D) => { const d = q.get('deal', 'd4'); return d.stage === 'Closed lost' && d.close === D.today; }, ''],
            [10, 'The reason is right', (q) => ['Price', 'Chose a competitor'].includes(q.get('deal', 'd4').lost), 'A cheaper agency: Price or Chose a competitor.'],
            [12, 'Beau got a gracious email', (q) => { const t = said(q, 'deal', 'd4', 'email') + said(q, 'contact', 'c7', 'email'); return /thank/i.test(t) && /future|again|touch|door|down the (road|line)|ever\b|if (things|anything|that|this|your)[^.]{0,30}chang/i.test(t); }, 'Thank them, and leave the door open.'],
            [13, 'Pinecrest’s close date moved, with a note', (q, D) => q.get('deal', 'd1').close === D.add(30) && q.logged('deal', 'd1', 'note').length > 0, (D) => D.long(D.add(30))],
            [20, 'The open pipeline total is $72,850', (q) => H.money(said(q, 'deal', 'd3', 'note'), 72850), 'After the changes: 18,500 + 12,000 + 14,250 + 6,800 + 21,300 = $72,850.'],
            [5, 'No other deal was changed', (q) => q.untouched('deal', ['d1', 'd3', 'd4']), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Brief the CEO before a meeting', from: 'Jordan Ellis, CEO', skill: 'Executive briefing',
        brief: (D) => `I meet Ingrid Solberg from Northbank on ${D.long(D.wd(1))} and I have no time to read everything. Please look through Northbank’s contacts, deals and tickets, then:\n\n1. Write the briefing as the agenda on that meeting: who Ingrid is (job title), the open deal with its amount, stage and close date, and any open problem we should fix first.\n2. Give yourself a High priority task, due today, to get that problem solved before the meeting.\n3. Add a note on Ingrid’s contact: the total of all deals in Contract sent, for every client, so I can see where Northbank fits.`,
        checks: [
            [15, 'The briefing is on the meeting that was there', (q) => String(q.get('meeting', 'e5').agenda || '').trim().length > 60, 'Calendar → Contract walk-through: Northbank → Edit → Agenda.'],
            [10, 'It gives Ingrid’s job title', (q) => /\bCOO\b|chief operating/i.test(q.get('meeting', 'e5').agenda || ''), ''],
            [20, 'It gives the deal’s amount and stage', (q) => { const a = q.get('meeting', 'e5').agenda || ''; return H.money(a, 14250) && /contract sent/i.test(a); }, 'Northbank – annual report: $14,250, Contract sent.'],
            [15, 'It warns about the invoice logo', (q) => /logo|invoice/i.test(q.get('meeting', 'e5').agenda || ''), 'Tickets: Wrong logo on the March invoice.'],
            [20, 'You have a High priority task today for the logo problem', (q, D) => q.added('task', (t) => t.assignee === 'Me (EA)' && t.priority === 'High' && t.due === D.today && /logo|invoice/i.test(t.title + ' ' + (t.notes || ''))).length > 0, ''],
            [15, 'The Contract sent total is $61,550', (q) => H.money(said(q, 'contact', 'c8', 'note'), 61550), 'Slate & Co. 26,000 + Northbank 14,250 + Orbit 21,300.'],
            [5, 'The meeting time wasn’t changed and no deal was edited', (q) => q.get('meeting', 'e5').time === '15:00' && q.untouched('deal') && !q.added('meeting').length, '', 'g']
        ] }
];

define({ id: 'client', name: 'CLIENT CIRCLE', sim: 'Client Circle', niche: 'Executive / Personal Assistant', like: 'HubSpot', firm: 'Fernwood Studio', icon: 'users', accent: '#a3245f', dark: '#3a1730', tint: '#fcedf4',
    intro: 'Keep an executive’s client relationships in order: contacts and companies, a deal pipeline, support tickets, meetings, and a clean record of every conversation.',
    nav: [['home', 'Dashboard', 'home'], ['obj:contact', 'Contacts', 'users'], ['obj:company', 'Companies', 'landmark'], ['board:deal', 'Deal board', 'cards'], ['obj:deal', 'Deals', 'chart'], ['board:ticket', 'Ticket board', 'headset'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['contact', 'company', 'deal', 'ticket', 'meeting', 'task'], order: { contact: ['deal', 'ticket', 'meeting', 'task'], company: ['contact', 'deal', 'ticket'], deal: ['task', 'meeting'] },
    calendar: [{ obj: 'meeting', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'deal', date: 'close', cls: 'soft', title: (r) => 'Close: ' + r.name, when: (r) => !/^Closed/.test(r.stage) }],
    dash: (q, D) => ({ tiles: [[usd(total(open(q))), 'Open pipeline', 'board:deal'], [open(q).filter((d) => d.close && d.close < D.today).length, 'Deals past close date', 'obj:deal'], [q.all('ticket').filter((t) => t.status !== 'Closed').length, 'Open tickets', 'board:ticket'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['deal', 'Deals by stage'], lists: [['Next meetings', 'meeting', q.all('meeting').filter((m) => m.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Meeting confirmed', 'email', 'Confirmed: [topic]', 'Hello [first name],\n\nYou’re confirmed with Jordan on [date] at [time] [their time zone] / [time] Eastern, by video.\n\nBest,\nOffice of Jordan Ellis'], ['Call summary', 'email', 'What we agreed today', 'Hello [first name],\n\nThank you for your time today. To confirm:\n• \n• \n\nBest,\nOffice of Jordan Ellis']], acts: {} });
})();
