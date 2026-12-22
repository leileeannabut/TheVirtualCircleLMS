/* REALTY CIRCLE — a real estate team's leads, showings and deals (prepares trainees for Follow Up Boss-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Real Estate VA)', NORTH = 'Marisa Quill (Agent, north side)', SOUTH = 'Dev Anand (Agent, south side)', LEAD = 'Colette Bray (Team lead)', STAFF = [ME, NORTH, SOUTH, LEAD];
const STAGES = ['New lead', 'Contacted', 'Hot prospect', 'Active client', 'Under contract', 'Closed', 'Nurture'], PLANS = ['None', 'New buyer: 7 touches in 10 days', 'New seller: 5 touches in 7 days', 'Long-term nurture'];
const name = (r) => [r.first, r.last].filter(Boolean).join(' ');
const { said } = H;

function seed(D) {
    const p = (id, first, last, kind, stage, agent, phone, email, x) => Object.assign({ id, first, last, kind, stage, agent, phone, email, source: 'Property website', area: '', budget: '', prefs: '', plan: 'None', dnc: 'No', made: D.add(-20), seen: D.add(-6), notes: '' }, x);
    const e = (id, title, agent, date, time, dur, x) => Object.assign({ id, title, agent, date, time, dur, person: '', listing: '', kind: 'Other', notes: '' }, x);
    return {
        person: [
            p('p1', 'Harriet', 'Bloom', 'Buyer', 'Contacted', NORTH, '(555) 012-1001', 'harriet.bloom@example.com', { area: '40215 (north)' }), p('p2', 'Owen', 'Castile', 'Buyer', 'Hot prospect', SOUTH, '(555) 012-1002', 'owen.castile@example.com', { budget: 410000, area: '40302 (south)' }), p('p3', 'Yara', 'Nasser', 'Buyer', 'Under contract', NORTH, '(555) 012-1003', 'yara.nasser@example.com', { budget: 365000 }), p('p4', 'Philippa', 'Stone', 'Seller', 'Active client', SOUTH, '(555) 012-1004', 'philippa.stone@example.com', { source: 'Referral', notes: 'Referred by the Garza family.', seen: D.add(-2) }), p('p5', 'Pippa', 'Stone', 'Seller', 'New lead', '', '(555) 012-1044', 'philippa.stone@example.com', { source: 'Open house', made: D.today, seen: '' }),
            p('p6', 'Marcus', 'Teller', 'Buyer', 'New lead', '', '(555) 012-1006', 'marcus.teller@example.com', { made: D.today, seen: '', area: '40221 (north)' }), p('p7', 'Ines', 'Okafor', 'Seller', 'New lead', '', '(555) 012-1007', 'ines.okafor@example.com', { made: D.today, seen: '', area: '40310 (south)' }), p('p8', 'Rory', 'Finch', 'Buyer', 'New lead', '', '(555) 012-1008', 'rory.finch@example.com', { made: D.today, seen: '', area: '40305 (south)', dnc: 'Yes', notes: 'Asked on the form to be contacted by email only.' }), p('p9', 'Theresa', 'Wynn', 'Buyer', 'Active client', NORTH, '(555) 012-1009', 'theresa.wynn@example.com', { budget: 520000, area: '40215 (north)' }), p('p10', 'Gus', 'Moreau', 'Seller', 'Closed', NORTH, '(555) 012-1010', 'gus.moreau@example.com')
        ],
        listing: [{ id: 'h1', address: '18 Larkspur Ct', zip: '40302', price: 398000, beds: 3, baths: 2, status: 'Active', agent: SOUTH, notes: 'Owner needs 2 hours’ notice. Lockbox at the side door. Dog in the yard until 11 AM.' }, { id: 'h2', address: '7 Millrace Rd', zip: '40215', price: 365000, beds: 3, baths: 2, status: 'Under contract', agent: NORTH, notes: '' }, { id: 'h3', address: '240 Orchard Hill', zip: '40215', price: 515000, beds: 4, baths: 3, status: 'Active', agent: NORTH, notes: '' }, { id: 'h4', address: '91 Foundry St', zip: '40310', price: 289000, beds: 2, baths: 1, status: 'Coming soon', agent: SOUTH, notes: '' }],
        deal: [
            { id: 'd1', name: 'Nasser – 7 Millrace Rd', person: 'p3', listing: 'h2', stage: 'Offer accepted', price: 365000, rate: 3, close: '', agent: NORTH }, { id: 'd2', name: 'Moreau – 12 Canal St', person: 'p10', listing: '', stage: 'Closed', price: 310000, rate: 3, close: D.add(-18), agent: NORTH }, { id: 'd3', name: 'Stone – 55 Verbena Way', person: 'p4', listing: '', stage: 'Clear to close', price: 442000, rate: 2.5, close: D.add(12), agent: SOUTH }, { id: 'd4', name: 'Wynn – 240 Orchard Hill', person: 'p9', listing: 'h3', stage: 'Inspection', price: 508000, rate: 3, close: D.add(27), agent: NORTH }, { id: 'd5', name: 'Castile – 63 Alder Row', person: 'p2', listing: '', stage: 'Fell through', price: 392000, rate: 3, close: D.add(20), agent: SOUTH }
        ],
        event: [e('e1', 'Listing photos: 91 Foundry St', SOUTH, D.wd(2), '09:00', 90), e('e2', 'Showing: 91 Foundry St', SOUTH, D.wd(2), '12:30', 60, { kind: 'Showing' }), e('e3', 'Closing table', SOUTH, D.wd(2), '15:30', 90), e('e4', 'Team meeting', NORTH, D.wd(1), '09:00', 60)],
        task: [{ id: 't1', title: 'Order the yard sign for 91 Foundry St', person: '', deal: '', assignee: ME, due: D.wd(3), priority: 'Normal', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'person', rid: 'p1', type: 'email', subject: 'Question', body: 'Harriet: “We love 240 Orchard Hill! Is it a safe area? And what kind of families live there? We want to be around people like us.”', date: D.today }, { id: 'a2', obj: 'person', rid: 'p5', type: 'note', body: 'Open house sign-in sheet. “Please use this new cell number.”', date: D.today }, { id: 'a3', obj: 'person', rid: 'p2', type: 'text', body: 'Owen: “I can do any time after 11:30. I just need to be done by 3.”', date: D.today }]
    };
}

const objects = {
    person: { one: 'Person', many: 'People', icon: 'users', title: name, layout: 'three', acts: ['note', 'call', 'email', 'text'], mergeable: true, board: 'stage', track: ['stage', 'agent', 'plan'], pills: ['stage'], cols: ['kind', 'stage', 'agent', 'area', 'budget', 'plan', 'seen'], card: ['kind', 'area', 'agent'], defaults: (D) => ({ stage: 'New lead', made: D.today, plan: 'None', dnc: 'No' }), sub: (r) => [r.kind, r.area].filter(Boolean).join(', '),
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name'), F('kind', 'Type', 's', ['Buyer', 'Seller', 'Buyer and seller', 'Renter'], '*'), F('stage', 'Stage', 's', STAGES, '*'), F('agent', 'Assigned agent', 's', STAFF.slice(1)), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('source', 'Source', 's', ['Property website', 'Open house', 'Referral', 'Sign call', 'Social media']), F('area', 'ZIP code / area'), F('budget', 'Price or budget', '$'), F('prefs', 'What they want', 'a'), F('plan', 'Action plan', 's', PLANS), F('dnc', 'Do not call or text', 's', ['No', 'Yes']), F('made', 'Added', 'd'), F('seen', 'Last contact', 'd'), F('notes', 'Background', 'a')],
        views: [['All', () => true], ['New today', (r, q, D) => r.made === D.today], ['No agent', (r) => !r.agent]] },
    listing: { one: 'Listing', many: 'Listings', icon: 'home', title: (r) => r.address, cols: ['zip', 'price', 'beds', 'baths', 'status', 'agent'], pills: ['status'], fields: [F('address', 'Address', 't', 0, '*'), F('zip', 'ZIP code'), F('price', 'List price', '$'), F('beds', 'Bedrooms', 'n'), F('baths', 'Bathrooms', 'n'), F('status', 'Status', 's', ['Coming soon', 'Active', 'Under contract', 'Sold']), F('agent', 'Listing agent', 's', STAFF.slice(1)), F('notes', 'Showing instructions', 'a')] },
    deal: { one: 'Deal', many: 'Deals', icon: 'chart', title: (r) => r.name, layout: 'split', acts: ['note', 'call', 'email'], board: 'stage', sum: 'price', track: ['stage'], pills: ['stage'], cols: ['person', 'stage', 'price', 'rate', 'close', 'agent'], card: ['person', 'price', 'close'], defaults: () => ({ stage: 'Offer accepted', rate: '3' }), fields: [F('name', 'Deal', 't', 0, '*'), F('person', 'Client', 'r', 'person', '*'), F('listing', 'Listing', 'r', 'listing'), F('stage', 'Stage', 's', ['Offer accepted', 'Inspection', 'Appraisal and loan', 'Clear to close', 'Closed', 'Fell through'], '*'), F('price', 'Contract price', '$'), F('rate', 'Commission %', 'n'), F('close', 'Closing date', 'd'), F('agent', 'Agent', 's', STAFF.slice(1))], views: [['All', () => true], ['Pending', (r) => !['Closed', 'Fell through'].includes(r.stage)]] },
    event: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'kind', 'agent', 'person'], defaults: () => ({ dur: 60 }), fields: [F('title', 'Title', 't', 0, '*'), F('kind', 'Type', 's', ['Showing', 'Contract deadline', 'Closing', 'Call', 'Other'], '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h'), F('dur', 'Minutes', 'n'), F('agent', 'Agent', 's', STAFF.slice(1)), F('person', 'Person', 'r', 'person'), F('listing', 'Listing', 'r', 'listing'), F('deal', 'Deal', 'r', 'deal'), F('notes', 'Notes', 'a')] },
    task: todo(STAFF, [['person', 'Person'], ['deal', 'Deal']])
};

const deadline = (q, date, re) => q.added('event', (e) => e.kind === 'Contract deadline' && e.deal === 'd1' && e.date === date && re.test(e.title)).length > 0;
const tasks = [
    { id: 1, level: 'Starter', title: 'Add a new buyer and route them', from: 'Colette Bray, Team lead', skill: 'Lead entry and routing',
        brief: () => `A sign call just came in at 91 Foundry St:\n\nBEATRIX HOLM, buyer\n(555) 012-1050 · beatrix.holm@example.com\nLooking in 40310, up to $310,000. Wants two bedrooms and a garage.\n\n• Add Beatrix with everything above, source Sign call.\n• Assign the agent by ZIP code: 402xx is the north side (Marisa), 403xx is the south side (Dev).\n• Start the new buyer action plan.\n• Give that agent a High priority task, due today, to call Beatrix.`,
        checks: [
            [20, 'Beatrix is a buyer with the right phone and email', (q) => q.added('person', (p) => H.eq(name(p), 'Beatrix Holm') && p.kind === 'Buyer' && H.phone(p.phone, '5550121050') && H.eq(p.email, 'beatrix.holm@example.com')).length > 0, ''],
            [15, 'The budget and the area are filled in', (q) => q.added('person', (p) => H.is(p.budget, 310000) && /40310/.test(p.area || '')).length > 0, ''],
            [10, 'What they want is written down, with the source', (q) => q.added('person', (p) => /garage/i.test((p.prefs || '') + (p.notes || '')) && p.source === 'Sign call').length > 0, ''],
            [20, 'Dev Anand is the agent', (q) => q.added('person', (p) => p.agent === SOUTH).length > 0, '40310 is on the south side.'],
            [15, 'The new buyer plan is on', (q) => q.added('person', (p) => /^New buyer/.test(p.plan)).length > 0, ''],
            [20, 'Dev has a High priority call task today', (q, D) => H.todo(q, /Dev/, D.today, (t) => t.priority === 'High' && q.isNew('person', { id: t.person }) && !!t.person), 'Link the task to Beatrix.']
        ] },
    { id: 2, level: 'Starter', title: 'Log a buyer call', from: 'Marisa Quill, Agent', skill: 'Call notes that update the record',
        brief: (D) => `I just spoke with Harriet Bloom. Please log the call and update the record:\n\n• Pre-approved for $540,000 with Lakeside Credit Union.\n• Wants 4 bedrooms, a yard for two dogs, and to move by June.\n• Must stay in 40215.\n• Ready to see houses this week, so this is a Hot prospect now.\n• I promised listings by ${D.long(D.wd(1))}. Give me a task for that.\n\nSet the last contact date to today.`,
        checks: [
            [25, 'The call is logged with the pre-approval and what Harriet wants', (q) => { const t = said(q, 'person', 'p1', 'call'); return (H.money(t, 540000) || /\b540 ?k\b/i.test(t)) && /bed|dog|yard/i.test(t); }, ''],
            [15, 'The budget is $540,000', (q) => H.is(q.get('person', 'p1').budget, 540000), ''],
            [15, 'The wish list is on the record', (q) => { const t = q.get('person', 'p1').prefs || ''; return /4|four/i.test(t) && /dog|yard/i.test(t); }, 'What they want: 4 bedrooms, a yard, by June.'],
            [15, 'Harriet is a Hot prospect', (q) => q.get('person', 'p1').stage === 'Hot prospect', ''],
            [10, 'The last contact is today', (q, D) => q.get('person', 'p1').seen === D.today, ''],
            [20, 'Marisa has the task for the listings, on time', (q, D) => H.todo(q, /Marisa/, D.wd(1), (t) => t.person === 'p1'), (D) => D.long(D.wd(1))]
        ] },
    { id: 3, level: 'Core', title: 'Book a showing', from: 'Dev Anand, Agent', skill: 'Showings and calendars',
        brief: (D) => `Owen Castile wants to see 18 Larkspur Ct on ${D.long(D.wd(2))}. A showing takes 45 minutes, and I need 30 minutes to drive between any two places.\n\n• Check my calendar, Owen’s last text and the showing instructions on the listing.\n• Book the first time that works for everyone, linked to Owen and the listing.\n• Put how to get in (the lockbox) in the appointment’s notes.\n• Text Owen the day, time and address.`,
        checks: [
            [15, 'A 45-minute showing is booked for Owen at 18 Larkspur Ct', (q) => q.added('event', (e) => e.kind === 'Showing' && e.person === 'p2' && e.listing === 'h1' && +e.dur === 45).length > 0, ''],
            [10, 'It is on the right day, on Dev’s calendar', (q, D) => q.added('event', (e) => e.date === D.wd(2) && e.agent === SOUTH).length > 0, (D) => D.long(D.wd(2))],
            [35, 'The time works for everyone', (q, D) => q.added('event', (e) => e.person === 'p2' && e.date === D.wd(2) && e.time === '14:00').length > 0, 'Owen is free from 11:30. A showing at 11:30 ends at 12:15, too late to drive to the 12:30. That one ends at 1:30, plus 30 minutes to drive: 2:00 PM. It ends at 2:45, before Owen’s 3:00 and in time for the 3:30.'],
            [15, 'The lockbox is in the notes', (q) => q.added('event', (e) => /lockbox|side door/i.test(e.notes || '')).length > 0, ''],
            [20, 'Owen got a text with the time and the address', (q) => { const t = said(q, 'person', 'p2', 'text'); return /larkspur/i.test(t) && /\d:\d\d|\d ?(am|pm)/i.test(t); }, ''],
            [5, 'Nothing else on the calendar was moved', (q) => q.untouched('event', [], true), '', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Set the contract deadlines', from: 'Marisa Quill, Agent', skill: 'Transaction coordination',
        brief: (D) => `Yara Nasser’s offer on 7 Millrace Rd was accepted today (${D.long(D.today)}). The contract counts calendar days from today:\n\n• Inspection: 10 days\n• Appraisal: 17 days\n• Loan approval: 21 days\n• Closing: 45 days\n\nAdd each one as a Contract deadline on the Nasser deal, with me as the agent. Fill in the closing date on the deal and move it to Inspection. Then email Yara the four dates in order, and say which one comes first.`,
        checks: [
            [15, 'The inspection deadline is right', (q, D) => deadline(q, D.add(10), /inspect/i), (D) => D.long(D.add(10))],
            [15, 'The appraisal deadline is right', (q, D) => deadline(q, D.add(17), /apprais/i), (D) => D.long(D.add(17))],
            [15, 'The loan approval deadline is right', (q, D) => deadline(q, D.add(21), /loan|financ|mortgage/i), (D) => D.long(D.add(21))],
            [15, 'The closing is on the calendar', (q, D) => deadline(q, D.add(45), /clos/i), (D) => D.long(D.add(45))],
            [10, 'The deal has the closing date', (q, D) => q.get('deal', 'd1').close === D.add(45), ''],
            [10, 'The deal is in Inspection', (q) => q.get('deal', 'd1').stage === 'Inspection', ''],
            [20, 'Yara got all four dates', (q) => { const t = said(q, 'person', 'p3', 'email') + said(q, 'deal', 'd1', 'email'); return /inspect/i.test(t) && /apprais/i.test(t) && /loan|financ/i.test(t) && /clos/i.test(t) && (t.match(/\d/g) || []).length >= 4; }, '']
        ] },
    { id: 5, level: 'Core', title: 'Merge a duplicate seller', from: 'Dev Anand, Agent', skill: 'Clean data',
        brief: () => `Philippa Stone signed in at our open house today as “Pippa”, so there are two records now.\n\n• Keep the first record: it has the history, the deal and the referral source.\n• Merge “Pippa” into it.\n• Read the note on the duplicate first. The phone number should be the new one.\n• Philippa stays an Active client with me.\n• Add a note about the merge and the number.`,
        checks: [
            [30, 'One record is left, and it’s the first one', (q) => !!q.get('person', 'p4') && !q.get('person', 'p5'), 'Open Philippa Stone → Merge a duplicate.'],
            [30, 'It has the new cell number', (q) => !q.get('person', 'p5') && H.phone((q.get('person', 'p4') || {}).phone, '5550121044'), 'A merge keeps the first record’s own number. Edit it to (555) 012-1044.'],
            [15, 'Philippa is still an Active client from a Referral, with Dev', (q) => { const p = q.get('person', 'p4') || {}; return p.stage === 'Active client' && p.source === 'Referral' && p.agent === SOUTH; }, '', 'g'],
            [20, 'A note records the merge and the number', (q) => { const t = said(q, 'person', 'p4', 'note'); return /merge|duplicate/i.test(t) && /phone|number|cell/i.test(t); }, ''],
            [5, 'No other person was changed', (q) => q.untouched('person', ['p4', 'p5']), '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Answer a question the law limits', from: 'Colette Bray, Team lead', skill: 'Fair housing',
        brief: (D) => `Harriet Bloom sent an email this morning. Please read it and answer it for us.\n\nFair housing law matters here. We never describe who lives in an area, and we never call an area safe or unsafe. We point people to public sources and let them decide.\n\n• Email Harriet: friendly, no opinion on either question, at least one public source they can check, and an offer to show 240 Orchard Hill.\n• Give Marisa a High priority task for today so the agent knows about the question.\n• Add a note saying what was asked and how you answered. Don’t change anything else on the record.`,
        checks: [
            [25, 'The email points to a public source', (q) => /police|crime (map|data|stat)|census|public (record|source|data)|city website|school (district|report)|visit the (area|neighbo)/i.test(said(q, 'person', 'p1', 'email')), 'For example, the local police department’s crime map or census data.'],
            [25, 'It gives no opinion about safety or who lives there', (q) => { const t = said(q, 'person', 'p1', 'email'); return t.length > 40 && !/(very|is|it.s|quite|perfectly|pretty) safe|unsafe|dangerous|good (area|neighbou?rhood)|bad (area|neighbou?rhood)|(young|christian|white|black|asian|hispanic|jewish|muslim|professional|nice|quiet) (families|people|couples)|people like you|mostly (families|couples|retire)/i.test(H.claims(t)); }, ''],
            [15, 'It offers to show the house', (q) => /show|tour|see (it|the|\d+|orchard)|visit|walk/i.test(said(q, 'person', 'p1', 'email')) && /orchard/i.test(said(q, 'person', 'p1', 'email')), ''],
            [20, 'Marisa has a High priority task today', (q, D) => H.todo(q, /Marisa/, D.today, (t) => t.priority === 'High' && t.person === 'p1'), ''],
            [10, 'A note records the question and the answer', (q) => said(q, 'person', 'p1', 'note').length > 20, ''],
            [5, 'The record wasn’t changed', (q) => q.untouched('person'), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Work through today’s new leads', from: 'Colette Bray, Team lead', skill: 'Speed to lead',
        brief: () => `Marcus Teller, Ines Okafor and Rory Finch came in today, and nobody has them yet. (Leave Pippa Stone: Dev is on that one.)\n\nFor each of the three:\n• Assign the agent by ZIP code: 402xx is Marisa, 403xx is Dev.\n• Start the right action plan, buyer or seller.\n• Contact them once, set the last contact to today, and move them to Contacted.\n\nCheck each record before you reach out: someone has asked not to be called or texted. Our plans send texts, so that person gets no plan.`,
        checks: [
            [15, 'The agents follow the ZIP codes', (q) => q.get('person', 'p6').agent === NORTH && q.get('person', 'p7').agent === SOUTH && q.get('person', 'p8').agent === SOUTH, 'Marcus is north. Ines and Rory are south.'],
            [15, 'Marcus is on the buyer plan and Ines is on the seller plan', (q) => /^New buyer/.test(q.get('person', 'p6').plan) && /^New seller/.test(q.get('person', 'p7').plan), ''],
            [15, 'Rory has no action plan', (q) => q.get('person', 'p8').plan === 'None', 'The plans send texts.', 'g'],
            [20, 'All three were contacted', (q) => ['p6', 'p7', 'p8'].every((p) => q.logged('person', p, ['call', 'text', 'email']).length > 0), ''],
            [15, 'Rory was contacted by email only', (q) => q.logged('person', 'p8', 'email').length > 0 && !q.logged('person', 'p8', ['call', 'text']).length, ''],
            [15, 'All three are Contacted, with today’s date', (q, D) => ['p6', 'p7', 'p8'].every((p) => q.get('person', p).stage === 'Contacted' && q.get('person', p).seen === D.today), ''],
            [5, 'Nobody else was changed', (q) => q.untouched('person', ['p6', 'p7', 'p8']), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Report the pending deals', from: 'Colette Bray, Team lead', skill: 'Pipeline and commission',
        brief: (D) => `I need the numbers for the owners’ meeting. A pending deal is one that hasn’t closed and hasn’t fallen through.\n\nGive me a High priority task called “Pending deals”, due ${D.long(D.wd(1))}. In the details:\n• how many deals are pending\n• the total of their contract prices\n• the commission we expect on them in all (price × commission %, for each deal)\n• which pending deal has no closing date\n\nThen add a note on that deal asking Marisa for the date.`,
        checks: [
            [15, 'Colette has the task, High priority and on time', (q, D) => H.todo(q, /Colette/, D.wd(1), (t) => t.priority === 'High' && /pending/i.test(t.title)), (D) => D.long(D.wd(1))],
            [10, 'Three deals are pending', (q) => H.todo(q, /Colette/, '', (t, x) => /\b3\b|three/i.test(x)), 'Nasser, Stone and Wynn'],
            [20, 'The total price is $1,315,000', (q) => H.todo(q, /Colette/, '', (t, x) => H.money(x, 1315000)), '365,000 + 442,000 + 508,000'],
            [25, 'The expected commission is $37,240', (q) => H.todo(q, /Colette/, '', (t, x) => H.money(x, 37240)), '10,950 + 11,050 + 15,240. The Stone deal is at 2.5%.'],
            [15, 'It names the deal with no closing date', (q) => H.todo(q, /Colette/, '', (t, x) => /nasser|millrace/i.test(x)), ''],
            [10, 'A note on the Nasser deal asks for the date', (q) => /clos|date/i.test(said(q, 'deal', 'd1', 'note')), ''],
            [5, 'No deal was changed', (q) => q.untouched('deal'), '', 'g']
        ] }
];

define({ id: 'realty', name: 'REALTY CIRCLE', sim: 'Realty Circle', niche: 'Real Estate', like: 'Follow Up Boss', firm: 'Quill & Bray Homes', icon: 'home', accent: '#b45309', dark: '#3b2410', tint: '#fef4e6',
    intro: 'Support a busy real estate team: catch and route new leads, log calls, book showings, track contract deadlines and keep every client moving.',
    nav: [['home', 'Dashboard', 'home'], ['obj:person', 'People', 'users'], ['board:person', 'Lead board', 'cards'], ['obj:listing', 'Listings', 'landmark'], ['board:deal', 'Deal board', 'layers'], ['obj:deal', 'Deals', 'chart'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['person', 'event', 'deal', 'listing', 'task'], order: { person: ['deal', 'event', 'task'], listing: ['event', 'deal'], deal: ['event', 'task'] },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'deal', date: 'close', cls: 'soft', title: (r) => 'Closing: ' + r.name, when: (r) => !['Closed', 'Fell through'].includes(r.stage) }],
    dash: (q, D) => ({ tiles: [[q.all('person').filter((p) => p.made === D.today).length, 'New leads today', 'obj:person'], [q.all('person').filter((p) => !p.agent).length, 'With no agent', 'obj:person'], [q.all('deal').filter((d) => !['Closed', 'Fell through'].includes(d.stage)).length, 'Pending deals', 'board:deal'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['person', 'People by stage'], lists: [['Next appointments', 'event', q.all('event').filter((m) => m.date >= D.today).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Showing confirmed', 'text', '', 'Hi [first name], you’re confirmed to see [address] on [day] at [time]. Text me here if anything changes.'], ['New lead hello', 'email', 'Your home search', 'Hello [first name],\n\nThank you for reaching out to Quill & Bray Homes. [Agent] covers your area and will help you. When is a good time to talk?\n\nQuill & Bray Homes']], acts: {} });
})();
