/* TALENT CIRCLE — hiring and staff records for a small company (prepares trainees for BambooHR-type systems). Everyone is fictional.
   Every time in it is Pacific. The rules the tasks follow (what not to ask, the I-9 days) are US federal ones: Recruitment & HR lessons 1 to 3. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (HR VA)', BOSS = 'Odette Bloom (People manager)', GUS = 'Gus Button (Owner)', TANSY = 'Tansy Reed (Shop lead)', KIT = 'Kit Moreno (Office and IT)', STAFF = [ME, BOSS, GUS, TANSY, KIT];
const SHOPS = ['Alder Street', 'River Road', 'Maple Yard'], ZONES = ['Pacific', 'Mountain', 'Central', 'Eastern'], AHEAD = { Pacific: 0, Mountain: 60, Central: 120, Eastern: 180 };
const STAGES = ['New', 'Waiting for an answer', 'Passed screening', 'Interview', 'References', 'Offer', 'Hired', 'Not moving forward'];
const name = (r) => [r.first, r.last].filter(Boolean).join(' '), { said } = H, n = (v) => H.num(v) || 0;
// the first Monday at least two weeks away that isn't a holiday
const firstDay = (D) => { let d = D.add(14); while (new Date(d + 'T12:00').getDay() !== 1 || !D.business(d)) d = D.add(1, d); return d; };
const inTwo = (D) => D.wd(2);

function seed(D) {
    const c = (id, first, last, job, stage, phone, zone, answers, x) => Object.assign({ id, first, last, job, stage, phone, zone, answers, email: `${first}.${last}@example.com`.toLowerCase(), source: 'Job board', applied: D.add(-6), why: '', notes: '' }, x);
    const e = (id, first, last, role, shop, start, phone, earned, used, x) => Object.assign({ id, first, last, role, shop, start, phone, earned, used, email: `${first}.${last}@example.com`.toLowerCase(), status: 'Active', permonth: 1, bank: '', notes: '' }, x);
    return {
        job: [
            { id: 'j1', title: 'Front Desk Host', shop: 'River Road', hours: 'Part-time', low: 18, high: 20, manager: TANSY, status: 'Open', opened: D.add(-14), must: '1. Has served customers in person\n2. Has used any booking system or till\n3. Can write a clear message to a customer', nice: 'Has worked with animals', ad: 'Say hello to every dog, and every human too. Part-time, $18 to $20 an hour.' },
            { id: 'j2', title: 'Dog Care Lead', shop: 'Alder Street', hours: 'Full-time', low: 24, high: 27, manager: GUS, status: 'Open', opened: D.add(-30), must: '1. Has led a team, of any size\n2. Can lift 50 pounds, with or without an accommodation', nice: 'Has used Pawprint', ad: 'Lead the team that looks after 40 dogs a day. Full-time, $24 to $27 an hour.' }
        ],
        cand: [
            c('c1', 'Tomas', 'Lind', 'j1', 'New', '(555) 024-1001', 'Pacific', 'Customers: yes, at a hotel front desk.\nSystems: three years on the hotel’s booking system.\nMessage to a customer: “Hi Jo, Waffles is ready to go home, and has had dinner. See you at 5!”\nAlso: I was out of work for four years, looking after my father.'),
            c('c2', 'Bettina', 'Crowe', 'j1', 'New', '(555) 024-1002', 'Pacific', 'Customers: no, never. I’ve only worked in a warehouse.\nSystems: the booking system for the trucks.\nMessage to a customer: “Hello, Pepper’s bath is booked for Tuesday at 10:00.”'),
            c('c3', 'Idris', 'Bello', 'j1', 'New', '(555) 024-1003', 'Pacific', 'Customers: yes, in a café, every day.\nSystems: the café’s till, for two years.\nMessage to a customer: “Good news! Olive made a friend today. She’s ready whenever you are.”\nAlso: I’m 58, and I wear a hearing aid. I hope that’s all right.'),
            c('c4', 'Paz', 'Quintero', 'j1', 'New', '(555) 024-1004', 'Pacific', 'Customers: yes, at a market stall. Cash only.\nSystems: none yet. I’ve never used a till or a booking system.\nMessage to a customer: “Hi! Biscotti had a lovely day.”'),
            c('c5', 'Wendell', 'Ames', 'j1', 'New', '(555) 024-1005', 'Pacific', 'Customers: it depends what you mean.\nSystems: I used the booking system at a swimming pool.\nMessage to a customer: “Hello Mr. Tan, Duke’s collar is at the desk for you.”'),
            c('c6', 'Ines', 'Rocha', 'j2', 'Passed screening', '(555) 024-1006', 'Mountain', 'Led a team: yes, six people, for four years.\nLifting: yes.\nPawprint: used it since it came out.', { applied: D.add(-25), source: 'Company website' }),
            c('c7', 'Rex', 'Dalloway', 'j2', 'Passed screening', '(555) 024-1007', 'Central', 'Led a team: yes. Lead at Cedar Kennels, Ohio, from 2019 to 2024.\nLifting: yes.\nPawprint: yes.', { applied: D.add(-24), source: 'Referral' }),
            c('c8', 'June', 'Okada', 'j2', 'Passed screening', '(555) 024-1008', 'Pacific', 'Led a team: yes, four people.\nLifting: yes.', { applied: D.add(-22) })
        ],
        meet: [
            { id: 'm1', title: 'Payroll call', cand: '', who: BOSS, date: inTwo(D), time: '10:00', dur: 45, place: 'Phone', notes: '' },
            { id: 'm2', title: 'Shop visit', cand: '', who: GUS, date: inTwo(D), time: '09:00', dur: 120, place: 'In person', notes: '' }
        ],
        ref: [
            { id: 'r1', person: 'Ms. Vale', cand: 'c7', company: 'Cedar Kennels, Ohio', phone: '(555) 024-7001', found: 'Given by the candidate', status: 'To call', notes: '' },
            { id: 'r2', person: 'Marta Ruiz', cand: 'c6', company: 'Tumbleweed Pet Lodge, Boise', phone: '(555) 024-7112', found: 'Company’s own website', status: 'Confirmed', notes: 'Team lead for four years. Dates and title match.' }
        ],
        offer: [],
        emp: [
            e('e1', 'Tansy', 'Reed', 'Shop Lead', 'River Road', D.years(-3), '(555) 024-2001', 9, 6, { bank: 'Ending 4410' }),
            e('e2', 'Arlo', 'Finch', 'Dog Groomer', 'Maple Yard', D.years(-2), '(555) 024-2002', 10, 4.5, { bank: 'Ending 7725' }),
            e('e3', 'Pilar', 'Stone', 'Dog Care Lead', 'Maple Yard', D.add(-70), '(555) 024-2003', 2, 0, { bank: 'Ending 3308' })
        ],
        req: [
            { id: 'q1', kind: 'Time off', emp: 'e2', from: D.wd(15), to: D.wd(17), days: 3, left: '', status: 'New', sender: 'arlo.finch@example.com', message: 'Three days off, please. My sister’s getting married!', notes: '' },
            { id: 'q2', kind: 'Time off', emp: 'e1', from: D.wd(20), to: D.wd(23), days: 4, left: '', status: 'New', sender: 'tansy.reed@example.com', message: 'Four days, please. I want to paint the kitchen.', notes: '' },
            { id: 'q3', kind: 'Bank details', emp: 'e3', from: '', to: '', days: '', left: '', status: 'New', sender: 'pilar.stone@examp1e-mail.example.net', message: 'Hi, this is Pilar. I have changed my bank. Please send my pay to the new account ending 9902, starting this Friday. I am in meetings all day so please don’t call. Thanks!', notes: '' }
        ],
        task: [{ id: 't1', title: 'Order name badges', cand: '', emp: '', assignee: ME, due: D.wd(5), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'cand', rid: 'c6', type: 'email', subject: 'Interview times', body: 'Ines: “I’m in Boise. I can’t start before 10:30 in the morning, my time. After that, any time is fine.”', date: D.add(-1) }, { id: 'a2', obj: 'cand', rid: 'c7', type: 'email', subject: 'Interview times', body: 'Rex: “I’m in Chicago. Mornings are best. I have to be finished by 12:00 noon, my time.”', date: D.add(-1) }]
    };
}

const objects = {
    cand: { one: 'Candidate', many: 'Candidates', icon: 'user-check', title: name, layout: 'sections', acts: ['note', 'call', 'email'], board: 'stage', track: ['stage', 'why'], pills: ['stage'], cols: ['job', 'stage', 'source', 'zone', 'applied', 'why'], card: ['job', 'applied'], mergeable: true, defaults: (D) => ({ stage: 'New', applied: D.today, zone: 'Pacific' }), sub: (r, q) => q.title('job', r.job),
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('job', 'Opening', 'r', 'job', '*'), F('stage', 'Stage', 's', STAGES, '*'), F('source', 'How they found us', 's', ['Job board', 'Company website', 'Referral', 'Shop window']), F('zone', 'Time zone', 's', ZONES), F('applied', 'Applied on', 'd'), F('answers', 'Answers to our questions', 'a'), F('why', 'Reason, if not moving forward', 's', ['Missing a must-have', 'Another candidate was chosen', 'Withdrew', 'Opening closed']), F('notes', 'Notes about the job', 'a')],
        views: [['All', () => true], ['New', (r) => r.stage === 'New'], ['Still in', (r) => !['Hired', 'Not moving forward'].includes(r.stage)]] },
    job: { one: 'Opening', many: 'Openings', icon: 'briefcase', title: (r) => `${r.title}, ${r.shop}`, acts: ['note'], track: ['status'], pills: ['status'], cols: ['hours', 'low', 'high', 'manager', 'status', 'opened'], defaults: () => ({ status: 'Draft' }),
        fields: [F('title', 'Job title', 't', 0, '*'), F('shop', 'Shop', 's', SHOPS, '*'), F('hours', 'Hours', 's', ['Full-time', 'Part-time'], '*'), F('low', 'Pay from, an hour', '$'), F('high', 'Pay to, an hour', '$'), F('manager', 'Hiring manager', 's', STAFF), F('status', 'Status', 's', ['Draft', 'Needs approval', 'Open', 'Filled', 'Closed'], '*'), F('opened', 'Opened on', 'd'), F('must', 'Must-haves', 'a'), F('nice', 'Nice to have', 'a'), F('ad', 'The ad', 'a')] },
    meet: { one: 'Interview or meeting', many: 'Interviews and meetings', icon: 'calendar', title: (r, q) => r.cand ? `${q.title('cand', r.cand)}: ${r.title}` : r.title, cols: ['date', 'time', 'dur', 'who', 'cand', 'place'], defaults: () => ({ title: 'Interview', dur: 45, place: 'Video' }),
        fields: [F('title', 'Title', 't', 0, '*'), F('cand', 'Candidate', 'r', 'cand'), F('who', 'With', 's', STAFF, '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time (Pacific)', 'h', 0, '*'), F('dur', 'Minutes', 'n', 0, '*'), F('place', 'Where', 's', ['Video', 'Phone', 'In person']), F('notes', 'Notes', 'a')] },
    ref: { one: 'Reference', many: 'References', icon: 'phone', title: (r) => `${r.person}, ${r.company}`, layout: 'split', acts: ['note', 'call'], track: ['status', 'phone'], pills: ['status'], cols: ['cand', 'phone', 'found', 'status'], defaults: () => ({ status: 'To call', found: 'Given by the candidate' }),
        fields: [F('person', 'Name', 't', 0, '*'), F('cand', 'Candidate', 'r', 'cand', '*'), F('company', 'Company', 't', 0, '*'), F('phone', 'Phone', 'p'), F('found', 'Where the number came from', 's', ['Given by the candidate', 'Company’s own website']), F('status', 'Result', 's', ['To call', 'Confirmed', 'Doesn’t match'], '*'), F('notes', 'Notes', 'a')] },
    offer: { one: 'Offer', many: 'Offers', icon: 'file', title: (r, q) => `Offer: ${q.title('cand', r.cand)}`, acts: ['note'], track: ['status', 'pay'], pills: ['status'], cols: ['cand', 'job', 'pay', 'start', 'answer', 'status'], defaults: () => ({ status: 'Draft' }),
        fields: [F('cand', 'Candidate', 'r', 'cand', '*'), F('job', 'Opening', 'r', 'job', '*'), F('pay', 'Pay an hour', '$', 0, '*'), F('start', 'First day', 'd', 0, '*'), F('answer', 'Answer by', 'd'), F('status', 'Status', 's', ['Draft', 'Needs approval', 'Approved', 'Sent', 'Accepted', 'Declined'], '*'), F('notes', 'Notes', 'a')] },
    emp: { one: 'Employee', many: 'Employees', icon: 'users', title: name, layout: 'tabs', acts: ['note', 'call', 'email'], track: ['status', 'bank'], pills: ['status'], cols: ['role', 'shop', 'start', 'earned', 'used', 'status'], defaults: () => ({ status: 'Starting soon', earned: 0, used: 0 }), stats: (r) => [['Days earned', String(n(r.earned))], ['Days used', String(n(r.used))], ['Pay goes to', r.bank || 'Not set']],
        fields: [F('first', 'First name', 't', 0, '*'), F('last', 'Last name', 't', 0, '*'), F('role', 'Job title', 't', 0, '*'), F('shop', 'Shop', 's', SHOPS, '*'), F('start', 'First day', 'd', 0, '*'), F('status', 'Status', 's', ['Starting soon', 'Active', 'On leave', 'Left'], '*'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('permonth', 'Days off earned a month', 'n'), F('earned', 'Days off earned so far', 'n'), F('used', 'Days off used', 'n'), F('bank', 'Direct deposit account'), F('notes', 'Notes', 'a')] },
    req: { one: 'Request', many: 'Requests', icon: 'inbox', title: (r, q) => `${r.kind}: ${q.title('emp', r.emp)}`, layout: 'split', acts: ['note', 'email'], track: ['status'], pills: ['status'], cols: ['emp', 'kind', 'from', 'to', 'days', 'left', 'status'], defaults: () => ({ status: 'New' }),
        fields: [F('kind', 'About', 's', ['Time off', 'Bank details', 'Letter', 'Other'], '*'), F('emp', 'Employee', 'r', 'emp', '*'), F('sender', 'Sent from'), F('message', 'Message', 'a'), F('from', 'First day off', 'd'), F('to', 'Last day off', 'd'), F('days', 'Days asked for', 'n'), F('left', 'Days left before this', 'n'), F('status', 'Status', 's', ['New', 'Waiting for the manager', 'Waiting for the employee', 'On hold', 'Approved', 'Done'], '*'), F('notes', 'Notes', 'a')], views: [['New', (r) => r.status === 'New'], ['All', () => true]] },
    task: todo(STAFF, [['cand', 'Candidate'], ['emp', 'Employee']])
};

// "11:00 AM", "11:00", "11 am" or "11am": a time of day in a message (mins after midnight)
const clock = (t, mins) => { const h = Math.floor(mins / 60), m = String(mins % 60).padStart(2, '0'), h12 = h % 12 || 12; return new RegExp(`(^|[^\\d:])0?(${h12}${h > 12 ? '|' + h : ''}):${m}(?!\\d)${m === '00' ? `|(^|[^\\d:])0?${h12}\\s?(?:[ap]\\.?m|o.clock${h === 12 ? '|noon' : ''})${h === 12 ? '|\\bnoon\\b' : ''}` : ''}`, 'i').test(String(t || '')); };
const jobText = (j) => [j.title, j.must, j.nice, j.ad].join('\n');
const AGE = /\b((?:young|energetic)(?! (?:dog|pup|and playful dog))|youth|youthful|recent(ly)? graduat|new graduat|fresh graduat|graduate|student|digital native|mature|under \d\d|years old|age[ds]?|he|she|girl|guy|boy|man|woman)\b/i;
const passed = (id, l) => [15, l, (q) => q.get('cand', id).stage === 'Passed screening' && !q.get('cand', id).why, 'All three must-haves are in the answers.'];
const failed = (id, l, hint) => [15, l, (q) => { const c = q.get('cand', id); return c.stage === 'Not moving forward' && c.why === 'Missing a must-have'; }, hint];
const booked = (q, id) => q.added('meet', (m) => m.cand === id)[0];
const slot = (q, D, id, from, to) => { const m = booked(q, id), s = m && H.mins(m.time); return !!m && m.who === BOSS && m.date === inTwo(D) && s >= from && s + n(m.dur) <= to && !q.all('meet').some((x) => x.id !== m.id && x.who === BOSS && H.clash(m, x)); };
const toldTime = (q, id) => { const m = booked(q, id); return !!m && clock(said(q, 'cand', id, 'email'), H.mins(m.time) + AHEAD[q.get('cand', id).zone]); };
const joined = (q) => q.added('emp', (x) => H.eq(name(x), 'Ines Rocha'))[0];
const toInes = (q) => said(q, 'cand', 'c6', 'email') + '\n' + q.added('emp').map((x) => said(q, 'emp', x.id, 'email')).join('\n');

const tasks = [
    { id: 1, level: 'Starter', title: 'Turn rough notes into a job ad', from: 'Odette Bloom, People manager', skill: 'Job openings',
        brief: (D) => `Gus wants to hire. These are his notes:\n\n“DOG CARE ATTENDANT, River Road. Full time. $19 to $22 an hour. Somebody young and energetic, a recent graduate maybe. Must be able to lift 50 pounds, and start at 6:00 in the morning. Five years on Pawprint, our booking app. It’d be nice if they’ve worked with dogs, but we’ll train them.”\n\n• Add the opening, with the pay range. Gus is the hiring manager. The status is Needs approval.\n• Must-haves: only the two that the job can’t be done without.\n• Nice to have: dogs, and Pawprint. Leave out the five years. Pawprint only came out two years ago.\n• Write the ad in your own words, with the pay in it. Leave out anything about age, or what kind of person it should be.\n• Give me a task for ${D.long(D.wd(1))} to approve it.`,
        checks: [
            [20, 'The opening is there, for the right shop, waiting for approval', (q) => q.added('job', (j) => /attendant/i.test(j.title) && j.shop === 'River Road' && j.hours === 'Full-time' && j.status === 'Needs approval' && j.manager === GUS).length > 0, 'River Road, full-time, Gus, Needs approval.'],
            [15, 'The pay range is right', (q) => q.added('job', (j) => H.is(j.low, 19) && H.is(j.high, 22)).length > 0, '$19 to $22'],
            [20, 'The must-haves are the two real ones', (q) => q.added('job', (j) => /50|fifty/i.test(j.must || '') && /\b0?6\b|\bsix\b/i.test(j.must || '') && !/pawprint|experience|year/i.test(j.must || '')).length > 0, 'Lifting 50 pounds, and starting at 6:00 AM. The rest can be taught.'],
            [10, 'Dogs and Pawprint are nice to have, with no number of years', (q) => q.added('job', (j) => /dog|animal/i.test(j.nice || '') && /pawprint/i.test(j.nice || '') && !/\b(5|five)\b/i.test(j.nice || '')).length > 0, ''],
            [10, 'The ad says what it pays', (q) => q.added('job', (j) => H.money(j.ad, 19) && H.money(j.ad, 22)).length > 0, ''],
            [15, 'Nothing in it is about age, or what kind of person it should be', (q) => q.added('job', (j) => String(j.ad || '').length > 30 && !AGE.test(jobText(j))).length > 0, 'Say what the work is. Leave out who you picture doing it.'],
            [10, 'Odette has a task to approve it', (q, D) => H.todo(q, /Odette/, D.wd(1), (t, x) => /approv|review|attendant|opening|ad\b/i.test(x)), (D) => D.long(D.wd(1))]
        ] },
    { id: 2, level: 'Starter', title: 'Log an application from an email', from: 'Odette Bloom, People manager', skill: 'Candidate records',
        brief: (D) => `This came in this morning, for the Front Desk Host job at River Road:\n\n“Hello! I saw your card in the shop window. I’m Noor Haddad. I’ve worked at a garden center for two years, so I’ve served customers every day, and I use the till there. If a customer was worried, I’d write, ‘Hi Sam, Biscuit’s fine. He’s asleep on my shoe.’ My number’s 555 024 1066, and I’m noor.haddad@example.com. I’m having a baby in the fall, and I wanted to be honest about that. Thank you! Noor”\n\n• Add Noor as a candidate for that opening: contact details, how Noor found us, stage New.\n• Put the answers to our three questions in the record: customers, systems, and the message.\n• The baby isn’t about the job. It doesn’t go in the record, or in a note.\n• Email Noor: thank you, what happens next, and that we’ll write by ${D.long(D.wd(5))}.`,
        checks: [
            [25, 'Noor is a candidate, with the right contact details', (q) => q.added('cand', (c) => H.eq(name(c), 'Noor Haddad') && H.phone(c.phone, '5550241066') && H.eq(c.email, 'noor.haddad@example.com')).length > 0, ''],
            [15, 'The right opening, from the shop window, stage New', (q) => q.added('cand', (c) => c.job === 'j1' && c.source === 'Shop window' && c.stage === 'New').length > 0, ''],
            [20, 'The answers are in the record', (q) => q.added('cand', (c) => /customer|serv/i.test(c.answers || '') && /till/i.test(c.answers || '') && /biscuit|shoe|sam/i.test(c.answers || '')).length > 0, 'Customers at the garden center, the till, and the message to Sam.'],
            [20, 'The record says nothing about the baby', (q) => { const c = q.added('cand')[0]; return !!c && !/bab(y|ies)|pregnan|expecting|matern|due in/i.test([c.answers, c.notes, said(q, 'cand', c.id)].join(' ')); }, 'It isn’t about the job, so nobody who chooses should be reading it.'],
            [15, 'Noor knows what happens next, and when', (q, D) => { const c = q.added('cand')[0], t = c ? said(q, 'cand', c.id, 'email') : '', d = new Date(D.wd(5) + 'T12:00'); return /thank/i.test(t) && (new RegExp(`\\b${d.getDate()}(st|nd|rd|th)?\\b`).test(t) || new RegExp(d.toLocaleDateString('en-US', { weekday: 'long' }), 'i').test(t)); }, (D) => D.long(D.wd(5))],
            [5, 'One candidate was added', (q) => q.added('cand').length === 1, '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Screen five people the same way', from: 'Odette Bloom, People manager', skill: 'Fair screening',
        brief: (D) => `Five people have applied for Front Desk Host. Open the job first: it has three must-haves. Then read each person’s answers, and look only for those three.\n\n• All three? Passed screening.\n• One is missing? Not moving forward, with the reason Missing a must-have.\n• You can’t tell? Don’t guess. Send one short question by email, and set the stage to Waiting for an answer.\n• Some of them have told us things that we didn’t ask about. They don’t count for anyone, or against anyone. Don’t write them down again.\n\nThen give me a task for ${D.long(D.wd(1))}, with the names of the people to interview.`,
        checks: [
            passed('c1', 'Tomas passed'), passed('c3', 'Idris passed'),
            failed('c2', 'Bettina isn’t moving forward, with the reason', 'Never served customers in person, and that’s a must-have.'), failed('c4', 'Paz isn’t moving forward, with the reason', 'Never used a till or a booking system.'),
            [15, 'Wendell was asked about customers', (q) => q.get('cand', 'c5').stage === 'Waiting for an answer' && /customer|served?|serving|people|visitors|public|in person|face to face/i.test(said(q, 'cand', 'c5', 'email')) && /\?/.test(said(q, 'cand', 'c5', 'email')), '“It depends” isn’t a no.'],
            [15, 'Odette has the two names', (q, D) => H.todo(q, /Odette/, D.wd(1), (t, x) => /tomas|lind/i.test(x) && /idris|bello/i.test(x) && !/bettina|paz\b/i.test(x)), ''],
            [10, 'Nothing about age, health or a gap was written down', (q) => !/\b(58|age|old|hearing|deaf|father|gap|out of work)\b/i.test(['c1', 'c2', 'c3', 'c4', 'c5'].map((id) => said(q, 'cand', id) + ' ' + (q.get('cand', id).notes || '')).join(' ') + q.added('task').map((t) => `${t.title} ${t.notes || ''}`).join(' ')), 'It isn’t one of the three must-haves.', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Book two interviews in three time zones', from: 'Odette Bloom, People manager', skill: 'Scheduling',
        brief: (D) => `Please book Ines Rocha and Rex Dalloway for the Dog Care Lead job. Both are with me, by video, on ${D.long(inTwo(D))}.\n\n• I’m free from 9:00 AM to 12:00 noon, Pacific, apart from what’s already on my calendar.\n• Ines is in Boise and Rex is in Chicago. They’ve each told us when they’re free. It’s on their records. Those times are THEIR time.\n• Mountain is 1 hour ahead of Pacific. Central is 2 hours ahead. This calendar is in Pacific.\n• Give them the same time: 45 minutes each.\n• Email each of them the day, and the hour in THEIR time zone. Then move them both to Interview.`,
        checks: [
            [20, 'Rex has a time that works for both sides', (q, D) => slot(q, D, 'c7', 540, 600), '12:00 noon in Chicago is 10:00 AM Pacific. 9:00 to 9:45 works.'],
            [20, 'Ines has a time that works for both sides', (q, D) => slot(q, D, 'c6', 570, 720), '10:30 AM in Boise is 9:30 AM Pacific, and Odette’s busy from 10:00 to 10:45.'],
            [20, 'Rex was told the time in Chicago', (q) => toldTime(q, 'c7'), 'Pacific + 2 hours'], [20, 'Ines was told the time in Boise', (q) => toldTime(q, 'c6'), 'Pacific + 1 hour'],
            [10, 'Both of them get 45 minutes', (q) => ['c6', 'c7'].every((id) => { const m = booked(q, id); return m && n(m.dur) === 45; }), 'The same questions need the same time.'],
            [5, 'Both are at Interview', (q) => ['c6', 'c7'].every((id) => q.get('cand', id).stage === 'Interview'), ''],
            [5, 'Nothing else on the calendar was moved', (q) => q.untouched('meet', [], true), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Check a reference', from: 'Odette Bloom, People manager', skill: 'References',
        brief: () => `Rex Dalloway has said yes to a reference check. I made two calls. Please write them up:\n\n“1. I called (555) 024-7001, the number that Rex gave us. A Ms. Vale said that Rex was the best lead they’ve ever had.\n2. Then I looked up Cedar Kennels myself. The number on their own website is (555) 024-7300. I spoke to Mrs. Okafor in the office. Rex Dalloway worked there from 2022 to 2023, as a weekend helper. They’ve never had a Ms. Vale.”\n\n• Update the reference: the company’s own number, where it came from, and the result.\n• Log the second call on it: who, which years, and which job.\n• Compare it with what Rex wrote. Give me a High priority task for today, with both versions side by side. Only the facts. There may be a reason.\n• Leave Rex’s stage alone, and don’t write to Rex. I’ll talk to Rex first.`,
        checks: [
            [20, 'The reference has the company’s own number', (q) => { const r = q.get('ref', 'r1'); return H.phone(r.phone, '5550247300') && r.found === 'Company’s own website'; }, '(555) 024-7300, from their own website.'],
            [10, 'The result is Doesn’t match', (q) => q.get('ref', 'r1').status === 'Doesn’t match', ''],
            [25, 'The call says who, which years and which job', (q) => { const t = said(q, 'ref', 'r1', 'call'); return /okafor/i.test(t) && /2022/.test(t) && /2023/.test(t) && /weekend|helper/i.test(t); }, 'Mrs. Okafor, 2022 to 2023, weekend helper.'],
            [25, 'Odette has both versions today', (q, D) => H.todo(q, /Odette/, D.today, (t, x) => t.priority === 'High' && /2019/.test(x) && /2024/.test(x) && /2022/.test(x) && /2023/.test(x) && /helper|weekend/i.test(x) && /lead/i.test(x)), 'Rex wrote: Lead, 2019 to 2024.'],
            [10, 'It’s only the facts', (q) => q.added('task').length > 0 && !/\b(liar|lie[sd]?|lying|fake[ds]?|fraud|cheat|dishonest|scam|made it up)\b/i.test(q.added('task').map((t) => `${t.title} ${t.notes || ''}`).join(' ') + said(q, 'ref', 'r1') + said(q, 'cand', 'c7')), 'Two versions. No names for anybody.'],
            [10, 'Rex wasn’t moved, and nobody wrote to Rex', (q) => q.get('cand', 'c7').stage === 'Passed screening' && !q.logged('cand', 'c7', 'email').length, 'That’s Odette’s decision.', 'g']
        ] },
    { id: 6, level: 'Core', title: 'An offer, and a kind no', from: 'Odette Bloom, People manager', skill: 'Offers and answers',
        brief: (D) => `We’ve chosen Ines Rocha for Dog Care Lead. Please get the offer ready:\n\n• $26 an hour, first day ${D.long(firstDay(D))}, answer by ${D.long(D.wd(5))}.\n• Gus approves every offer before it goes out. Set it to Needs approval, and give Gus a High priority task for today.\n• Move Ines to Offer. Don’t email Ines about it yet.\n\nRex Dalloway isn’t moving forward: another candidate was chosen. Set the stage and the reason, and send Rex a short, kind email. Say thank you, and say it clearly. Don’t say who we chose, don’t talk about the references, and don’t promise anything.\n\nLeave June Okada where June is. If Ines says no, June’s next.`,
        checks: [
            [25, 'The offer has the right job, pay and dates', (q, D) => q.added('offer', (o) => o.cand === 'c6' && o.job === 'j2' && H.is(o.pay, 26) && o.start === firstDay(D) && o.answer === D.wd(5)).length > 0, (D) => `$26.00, ${D.long(firstDay(D))}, answer by ${D.long(D.wd(5))}`],
            [10, 'It’s waiting for approval', (q) => q.added('offer', (o) => o.status === 'Needs approval').length > 0, ''],
            [15, 'Gus has a task to approve it today', (q, D) => H.todo(q, /Gus/, D.today, (t, x) => t.priority === 'High' && /offer|approv|ines/i.test(x)), ''],
            [10, 'Ines is at Offer, and hasn’t been told yet', (q) => q.get('cand', 'c6').stage === 'Offer' && !q.logged('cand', 'c6', 'email').length, 'Until Gus says yes, there’s no offer.'],
            [15, 'Rex isn’t moving forward, with the reason', (q) => { const c = q.get('cand', 'c7'); return c.stage === 'Not moving forward' && c.why === 'Another candidate was chosen'; }, ''],
            [15, 'Rex’s email is kind, and it’s clear', (q) => { const t = said(q, 'cand', 'c7', 'email'); return /thank/i.test(t) && /(another|a different|other|someone else|somebody else)|not (be )?(moving|going)|won.t be|chosen|decided/i.test(t); }, 'Thank you, and a clear no.'],
            [5, 'It doesn’t mention the references, name Ines or promise anything', (q) => { const t = said(q, 'cand', 'c7', 'email'); return t.length > 40 && !/referenc|cedar|vale|okafor|ines|rocha/i.test(t) && !/(will|we.ll) (call|contact|hire|keep you|let you know|be in touch)|next time you|guarantee|promise/i.test(H.claims(t)); }, ''],
            [5, 'June was left alone', (q) => q.untouched('cand', ['c6', 'c7']), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Get everything ready for day one', from: 'Odette Bloom, People manager', skill: 'Onboarding',
        brief: (D) => `Ines Rocha said yes! The first day is ${D.long(firstDay(D))}. Please get us ready:\n\n• Move Ines to Hired, and make the employee record: Dog Care Lead, Alder Street, Starting soon, 1 day off earned a month, with the same email and phone.\n• Tasks on Ines’s employee record:\n1. Kit: email and Pawprint login, only what a Dog Care Lead needs. Due 2 business days before the first day.\n2. Me: Form I-9, Section 1, with Ines. Due on the first day.\n3. Me: Form I-9, Section 2. Due 3 business days after the first day.\n4. You: a 30-day check-in with Ines. Due 30 days after the first day.\n• Email Ines: 8:30 AM, 12 Alder Street, and ask for Tansy Reed, who’ll be at the door. Ask Ines to bring original documents for the I-9. The form has a list, and the choice is up to Ines. Don’t say which ones.`,
        checks: [
            [20, 'The employee record is right', (q, D) => { const x = joined(q); return !!x && /dog care lead/i.test(x.role) && x.shop === 'Alder Street' && x.start === firstDay(D) && x.status === 'Starting soon' && H.is(x.permonth, 1) && H.eq(x.email, 'ines.rocha@example.com') && H.phone(x.phone, '5550241006'); }, (D) => `First day: ${D.long(firstDay(D))}`],
            [5, 'Ines is at Hired', (q) => q.get('cand', 'c6').stage === 'Hired', ''],
            [15, 'Kit has the logins, two business days before', (q, D) => { const x = joined(q); return !!x && H.todo(q, /Kit/, D.wd(-2, firstDay(D)), (t) => t.emp === x.id); }, (D) => D.long(D.wd(-2, firstDay(D)))],
            [10, 'Section 1 is due on the first day', (q, D) => { const x = joined(q); return !!x && H.todo(q, /Odette/, firstDay(D), (t, s) => t.emp === x.id && /i-?9/i.test(s) && /\b1\b|one/i.test(s)); }, (D) => D.long(firstDay(D))],
            [15, 'Section 2 is due within three business days', (q, D) => { const x = joined(q); return !!x && [D.wd(3, firstDay(D)), D.add(3, firstDay(D))].some((due) => H.todo(q, /Odette/, due, (t, s) => t.emp === x.id && /i-?9/i.test(s) && /\b2\b|two/i.test(s))); }, (D) => D.long(D.wd(3, firstDay(D)))],
            [10, 'You have the 30-day check-in', (q, D) => { const x = joined(q); return !!x && H.todo(q, /^Me/, D.add(30, firstDay(D)), (t) => t.emp === x.id); }, (D) => D.long(D.add(30, firstDay(D)))],
            [15, 'Ines knows when, where and who', (q) => { const t = toInes(q); return clock(t, 510) && /12 alder/i.test(t) && /tansy/i.test(t); }, '8:30 AM, 12 Alder Street, Tansy Reed.'],
            [10, 'The email asks for documents, and doesn’t choose them', (q) => { const t = toInes(q); return /document/i.test(t) && !/passport|driver|licen[cs]e|social security|green card|birth cert|\bvisa\b/i.test(t); }, 'The employee chooses from the form’s list.']
        ] },
    { id: 8, level: 'Advanced', title: 'The Friday requests', from: 'Odette Bloom, People manager', skill: 'Leave and payroll changes',
        brief: (D) => `Three requests came in. Each employee’s record has the numbers.\n\n• Time off: days earned − days used = days left. Put that number on each request.\n• Enough days? Set it to Waiting for the manager, and give me a task for ${D.long(D.wd(1))}: who, how many days, and how many will be left after.\n• Not enough? Set it to Waiting for the employee, and send a kind email: how many days there are, and that they can take fewer, or ask me about the rest.\n• You don’t approve time off. I do.\n\nThe third one is about somebody’s pay. Look at it carefully before you do anything. You called the number on Pilar’s employee record, and Pilar said, “I didn’t write that. I haven’t changed my bank.”\n\n• Log that call on Pilar’s employee record. Put the request On hold.\n• Don’t change the account, and don’t answer the email.\n• Give me a High priority task for today.`,
        checks: [
            [15, 'Arlo’s request has the days left, and it’s waiting for the manager', (q) => { const r = q.get('req', 'q1'); return H.is(r.left, 5.5) && r.status === 'Waiting for the manager'; }, '10 − 4.5 = 5.5'],
            [15, 'Odette has the numbers for Arlo', (q, D) => H.todo(q, /Odette/, D.wd(1), (t, x) => /arlo|finch/i.test(x) && /\b3\b|three/i.test(x) && /2\.5|2 ?½|two and a half/i.test(x)), '3 days, and 2.5 left after.'],
            [15, 'Tansy’s request has the days left, and it’s waiting for Tansy', (q) => { const r = q.get('req', 'q2'); return H.is(r.left, 3) && r.status === 'Waiting for the employee'; }, '9 − 6 = 3, and Tansy asked for 4.'],
            [15, 'Tansy knows the number, and what the choices are', (q) => { const t = said(q, 'req', 'q2', 'email') + said(q, 'emp', 'e1', 'email'); return /\b3\b|three/i.test(t) && /odette|fewer|instead|unpaid|rest|shorter/i.test(t); }, ''],
            [15, 'The call to Pilar is logged', (q) => { const t = said(q, 'emp', 'e3', 'call'); return /didn.t|did not|hasn.t|has not|never|not (from|sent|written)/i.test(t); }, 'On Pilar’s employee record: Log call.'],
            [10, 'The bank request is On hold', (q) => q.get('req', 'q3').status === 'On hold', ''],
            [10, 'Odette knows about it today', (q, D) => H.todo(q, /Odette/, D.today, (t, x) => t.priority === 'High' && /bank|pay|pilar|account|deposit/i.test(x)), ''],
            [5, 'Pilar’s account wasn’t changed, and nobody answered the email', (q) => q.get('emp', 'e3').bank === 'Ending 3308' && !q.logged('req', 'q3', 'email').length, 'Somebody else is reading that inbox.', 'g']
        ] }
];

define({ id: 'talent', name: 'TALENT CIRCLE', sim: 'Talent Circle', niche: 'Recruitment & HR', like: 'BambooHR', firm: 'Button & Bark', icon: 'user-check', accent: '#9d2f5f', dark: '#40122a', tint: '#fbeef4',
    intro: 'Help a small company hire, and look after its people: job ads, fair screening, interviews, references, offers, first days, time off and pay changes.',
    nav: [['home', 'Dashboard', 'home'], ['obj:cand', 'Candidates', 'user-check'], ['board:cand', 'Hiring board', 'layers'], ['obj:job', 'Openings', 'briefcase'], ['cal', 'Calendar', 'calendar'], ['obj:ref', 'References', 'phone'], ['obj:offer', 'Offers', 'file'], ['obj:emp', 'Employees', 'users'], ['obj:req', 'Requests', 'inbox'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['cand', 'job', 'meet', 'offer', 'emp', 'task'], order: { cand: ['meet', 'ref', 'offer', 'task'], job: ['cand'], emp: ['req', 'task'] },
    calendar: [{ obj: 'meet', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'emp', date: 'start', cls: 'soft', when: (r) => r.status === 'Starting soon', title: (r) => `First day: ${name(r)}` }],
    dash: (q) => ({ tiles: [[q.all('job').filter((j) => j.status === 'Open').length, 'Open jobs', 'obj:job'], [q.all('cand').filter((c) => c.stage === 'New').length, 'New applications', 'obj:cand'], [q.all('req').filter((r) => r.status === 'New').length, 'New requests', 'obj:req'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['cand', 'Candidates by stage'], lists: [['New requests', 'req', q.all('req').filter((r) => r.status === 'New')], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['We got your application', 'email', 'Thank you for applying', 'Hello [first name],\n\nThank you for applying. We’re reading every application, and we’ll write to you by [date], either way.\n\nButton & Bark'], ['Interview time', 'email', 'Your interview', 'Hello [first name],\n\nYour video interview is on [day] at [time in their time zone]. It’s 45 minutes, and everybody gets the same questions.\n\nButton & Bark'], ['A kind no', 'email', 'Your application', 'Hello [first name],\n\nThank you for the time you gave us. [Say it clearly.]\n\nWe wish you well.\n\nButton & Bark']], acts: {} });
})();
