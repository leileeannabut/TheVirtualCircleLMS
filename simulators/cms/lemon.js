/* LEMON CIRCLE — lemon law cases and repair orders (prepares trainees for the case systems lemon law firms use). Everyone is fictional.
   One repair-order page can hold several lines, so a "Repair visit" here is one problem on one visit. Days count the day in and the day out. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Lemon Law VA)', ATTY = 'Atty. Ruth Calloway', PARA = 'Theo Marsh (Paralegal)', STAFF = [ME, ATTY, PARA];
const STAGES = ['New inquiry', 'Collecting records', 'Attorney review', 'Demand sent', 'Offer received', 'Closed'];
const { said } = H, n = (v) => H.num(v) || 0, usd = (v) => '$' + n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const daysIn = (D, v) => v.dout && v.din ? D.diff(v.dout, v.din) + 1 : 0;

function seed(D) {
    const c = (id, client, car, vin, bought, price, stage, x) => Object.assign({ id, client, email: `${client.split(' ')[0]}@example.com`.toLowerCase(), phone: '', car, vin, state: 'California', deal: 'New', bought, price, milesat: 12, dealer: 'Pinecrest Corvane', maker: 'Corvane Motors', stage, notes: '' }, x);
    const v = (id, kase, ro, problem, din, dout, min, mout, said, cause, fix, repaired, x) => Object.assign({ id, case: kase, ro, problem, din, dout, min, mout, complaint: said, cause, fix, repaired, pay: 'Warranty', check: '', notes: '' }, x);
    const d = (id, kase, what, from, status, x) => Object.assign({ id, case: kase, what, from, status, asked: '', due: '', notes: '' }, x);
    const P = 'Pinecrest Corvane', B = D.add(-300);
    return {
        case: [
            c('c1', 'Nadia Flores', '2025 Corvane Aster', '5CVAS2E4XS1004417', B, 38400, 'Collecting records', { phone: '(555) 021-1010' }),
            c('c2', 'Oscar Bell', '2025 Corvane Ridge', '5CVRD7K12S1002290', D.add(-200), 46200, 'Collecting records', { phone: '(555) 021-1020' }),
            c('c3', 'Priya Lund', '2024 Halden Sora', '3HLSR4M28R1007731', D.add(-420), 42000, 'Offer received', { phone: '(555) 021-1030', dealer: 'Halden of Marlow', maker: 'Halden Auto' }),
            c('c4', 'Wes Tanaka', '2025 Halden Sora', '3HLSR4M21S1003318', D.add(-250), 41500, 'Collecting records', { phone: '(555) 021-1040', dealer: 'Halden of Marlow', maker: 'Halden Auto' }),
            c('c5', 'Greta Osei', '2024 Corvane Aster', '5CVAS2E49R1006652', D.add(-380), 36900, 'Collecting records', { phone: '(555) 021-1050' }),
            c('c6', 'Leo Marchetti', '2023 Halden Pico', '3HLPC1A17P1001120', D.add(-700), 28900, 'Closed', { phone: '(555) 021-1060', dealer: 'Halden of Marlow', maker: 'Halden Auto' })
        ],
        visit: [
            v('v1', 'c1', '41207', 'Loses power', D.add(-202), D.add(-200), 4812, 4815, 'C/S vehicle loses power on freeway, CEL on', 'CND. No codes', 'None. Returned to customer', 'No'),
            v('v2', 'c1', '42118', 'Loses power', D.add(-160), D.add(-152), 6930, 6941, 'C/S engine lost power on freeway again', 'DTC P0087, fuel pressure low', 'R&R fuel pressure sensor', 'Yes'),
            v('v3', 'c1', '43590', 'Loses power', D.add(-104), D.add(-87), 9744, 9761, 'C/S hesitates when merging', 'Fuel pump output below spec. Part on B/O', 'R&R fuel pump', 'Yes'),
            v('v4', 'c1', '44871', 'Loses power', D.add(-48), D.add(-44), 12390, 12398, 'C/S engine stalled on freeway', 'Software. TSB 25-118', 'Reflash per TSB 25-118', 'Yes'),
            v('v5', 'c1', '44871', 'Screen goes black', D.add(-48), D.add(-44), 12390, 12398, 'C/S touch screen goes black', 'CND', 'None', 'No'),
            v('v6', 'c1', '43012', 'Normal service', D.add(-120), D.add(-120), 8800, 8800, 'Oil and filter change', '', 'Oil and filter changed', 'No', { pay: 'Customer' }),
            v('v7', 'c4', '70115', 'Shakes when braking', D.add(-150), D.add(-146), 5210, 5216, 'C/S shakes when braking', 'Rotors warped', 'R&R front rotors', 'Yes', { notes: 'VIN on the page: 3HLSR4M21S1003318' }),
            v('v8', 'c4', '70388', 'Shakes when braking', D.add(-110), D.add(-105), 3870, 3879, 'C/S shaking is back', 'Pads worn unevenly', 'R&R front pads', 'Yes', { notes: 'VIN on the page: 3HLSR4M21S1003318' }),
            v('v9', 'c4', '70412', 'Shakes when braking', D.add(-90), D.add(-88), 8120, 8125, 'C/S brake noise', 'Dust on pads', 'Cleaned pads', 'Yes', { notes: 'VIN on the page: 3HLSR4M29S1008802' }),
            v('v10', 'c4', '70655', 'Shakes when braking', D.add(-60), D.add(-52), 9402, 9410, 'C/S vibration at 60 mph when braking', 'Hub out of round', 'R&R front hubs', 'Yes', { notes: 'VIN on the page: 3HLSR4M21S1003318' }),
            v('v11', 'c3', 'H-2207', 'Sun roof leaks', D.add(-330), D.add(-326), 3150, 3152, 'C/S water leak at sun roof', 'Drain blocked', 'Cleared drain', 'Yes'),
            v('v12', 'c3', 'H-2391', 'Jerks in second gear', D.add(-300), D.add(-296), 6000, 6011, 'C/S jerks going into second gear', 'CND', 'None', 'No'),
            v('v13', 'c3', 'H-2560', 'Jerks in second gear', D.add(-220), D.add(-207), 11800, 11822, 'C/S still jerks in second gear', 'Valve body', 'R&R valve body', 'Yes'),
            v('v14', 'c3', 'H-2844', 'Jerks in second gear', D.add(-150), D.add(-131), 15400, 15420, 'C/S jerks and bangs into gear', 'Transmission', 'R&R transmission', 'Yes')
        ],
        paper: [
            d('d1', 'c1', 'Purchase contract', 'Client', 'Received'), d('d2', 'c1', 'Warranty book', 'Client', 'Received'),
            d('d3', 'c2', 'Purchase contract', 'Client', 'Received'), d('d4', 'c2', 'Repair orders', P, 'Received', { notes: 'One page: RO 45210' }),
            d('d5', 'c3', 'Offer letter', 'Halden Auto', 'Received', { notes: `Halden Auto offers to buy the car back. Price $42,000.00. “Deduction for use: 19,500 miles ÷ 120,000 × $42,000.00 = $6,825.00.” Answer by ${D.long(D.wd(8))}.` }),
            d('d6', 'c5', 'Purchase contract', 'Client', 'Requested', { asked: D.add(-20), due: D.wd(-3) }), d('d7', 'c5', 'RO 38804, pages 2 and 3', P, 'Requested', { asked: D.add(-15), due: D.wd(-2) }),
            d('d8', 'c4', 'Warranty book', 'Client', 'Requested', { asked: D.add(-2), due: D.wd(5) }), d('d9', 'c5', 'Warranty book', 'Client', 'Received')
        ],
        event: [{ id: 'e1', title: 'Ruth: court', date: D.today, time: '09:00', dur: 120, who: ATTY, case: '', notes: '' }, { id: 'e2', title: 'Case meeting', date: D.wd(1), time: '10:00', dur: 60, who: ATTY, case: '', notes: '' }],
        task: [{ id: 't1', title: 'Order more file labels', case: '', assignee: ME, due: D.wd(6), priority: 'Low', status: 'Open', notes: '' }],
        activity: [
            { id: 'a1', obj: 'case', rid: 'c2', type: 'email', subject: 'Brakes AGAIN', body: 'Oscar: “The pedal went all the way to the floor twice this week. I drive my kids to school in it. Also, somebody from Corvane called and wants me to sign a paper on Friday for a $500 gift card. Should I sign? Is it safe to drive?”', date: D.today },
            { id: 'a2', obj: 'case', rid: 'c2', type: 'note', subject: 'RO 45210, typed from the page', body: `PINECREST CORVANE · REPAIR ORDER 45210 · VIN 5CVRD7K12S1002290\nIN ${D.us(D.add(-30))}   OUT ${D.us(D.add(-21))}   MILES IN 7,318   MILES OUT 7,334\n\nLINE A · PAY W\nC/S brake pedal soft, goes to floor INT\nCAUSE: Master cylinder leaking internally\nCORRECTION: R&R master cylinder\n\nLINE B · PAY W\nC/S rear camera image freezes\nCAUSE: UTD\nCORRECTION: None at this time\n\nLINE C · PAY C\nRotate tires\nCORRECTION: Rotated tires`, date: D.add(-1) },
            { id: 'a3', obj: 'case', rid: 'c5', type: 'note', subject: '', body: 'Greta is easiest to reach by email. Corvane’s service desk: records@pinecrest.example.com.', date: D.add(-20) }
        ]
    };
}

const objects = {
    case: { one: 'Case', many: 'Cases', icon: 'folder', title: (r) => `${r.client}, ${r.car}`, layout: 'sections', acts: ['note', 'call', 'email'], board: 'stage', track: ['stage'], pills: ['stage'], cols: ['client', 'car', 'maker', 'bought', 'stage'], card: ['maker', 'bought'], defaults: () => ({ stage: 'New inquiry', state: 'California' }),
        stats: (r, q) => { const l = q.all('visit').filter((v) => v.case === r.id); return [['Price', usd(r.price)], ['Repair lines', l.length], ['Papers missing', q.all('paper').filter((p) => p.case === r.id && p.status !== 'Received').length]]; },
        fields: [F('client', 'Client', 't', 0, '*'), F('phone', 'Phone', 'p'), F('email', 'Email', 'e'), F('car', 'Year, make and model', 't', 0, '*'), F('vin', 'VIN'), F('deal', 'New, used or leased', 's', ['New', 'Used', 'Leased'], '*'), F('state', 'State where it was bought', 't', 0, '*'), F('bought', 'Delivery date', 'd'), F('milesat', 'Miles at delivery', 'n'), F('price', 'Price', '$'), F('dealer', 'Dealer'), F('maker', 'Maker'), F('stage', 'Stage', 's', STAGES, '*'), F('notes', 'Notes', 'a')] },
    visit: { one: 'Repair visit', many: 'Repair visits', icon: 'clipboard', title: (r) => `RO ${r.ro}: ${r.problem}`, cols: ['case', 'din', 'dout', 'min', 'repaired', 'check'], pills: ['repaired', 'check'], defaults: () => ({ pay: 'Warranty' }), views: [['All', () => true], ['To check', (r) => r.check === 'Needs checking'], ['No repair made', (r) => r.repaired === 'No']],
        fields: [F('ro', 'RO number', 't', 0, '*'), F('case', 'Case', 'r', 'case', '*'), F('problem', 'Problem (short name)', 't', 0, '*'), F('din', 'Date in', 'd', 0, '*'), F('dout', 'Date out', 'd'), F('min', 'Miles in', 'n'), F('mout', 'Miles out', 'n'), F('complaint', 'Complaint', 'a'), F('cause', 'Cause', 'a'), F('fix', 'Correction', 'a'), F('repaired', 'Was a repair made?', 's', ['Yes', 'No'], '*'), F('pay', 'Who paid', 's', ['Warranty', 'Customer', 'Dealer']), F('check', 'Page check', 's', ['Looks right', 'Needs checking']), F('notes', 'Notes', 'a')] },
    paper: { one: 'Paper', many: 'Papers', icon: 'file', title: (r) => r.what, cols: ['case', 'from', 'status', 'asked', 'due'], pills: ['status'], defaults: () => ({ status: 'Requested' }), views: [['All', () => true], ['Not received', (r) => r.status !== 'Received']],
        fields: [F('what', 'Paper', 't', 0, '*'), F('case', 'Case', 'r', 'case', '*'), F('from', 'Who has it', 't', 0, '*'), F('status', 'Status', 's', ['Requested', 'Received', 'Not needed'], '*'), F('asked', 'Asked on', 'd'), F('due', 'Follow up on', 'd'), F('notes', 'Notes', 'a')] },
    event: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'who', 'case'], defaults: () => ({ dur: 30 }), fields: [F('title', 'Title', 't', 0, '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('who', 'Staff', 's', STAFF), F('case', 'Case', 'r', 'case'), F('notes', 'Notes', 'a')] },
    task: todo(STAFF, [['case', 'Case']])
};

// "4 visits", "visits: 4", "four visits": a number written next to its word, on either side
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (t, num, word) => { const v = `(?:${num}${WORDS[num] ? '|' + WORDS[num] : ''})`; return new RegExp(`\\b${v}\\b[^.;\\n\\d]{0,28}\\b(?:${word})|\\b(?:${word})[^.;\\n\\d]{0,14}\\b${v}\\b`, 'i').test(String(t || '')); };
const near = (d, D, v, k) => d[k] === D.add(v);
const promise = (t) => /\b(is|it.s|you have|definitely|clearly) (definitely |clearly |surely )?a lemon\b|you.ll (get|win|receive)|you will (get|win|receive)|guarantee/i.test(H.claims(t));

const tasks = [
    { id: 1, level: 'Starter', title: 'Take in a new client', from: 'Theo Marsh, Paralegal', skill: 'Intake',
        brief: (D) => `I just spoke to a new caller. Please open the case from my notes:\n\n“Hi, I’m Bram Whitfield. 555 021 1070, bram@example.com. I bought a 2025 Corvane Ridge, new, in Reno, NEVADA, from Sierra Corvane, on ${D.long(D.add(-140))}. It had 9 miles on it. I paid $44,800. The heater blows cold air. They’ve had it three times. Is it a lemon? What will I get?”\n\n• The maker is Corvane Motors. The stage is New inquiry.\n• Put the problem in the case’s notes: what it does, and how many times the dealer has had it.\n• Email Bram: thank him, ask for the purchase contract and every repair order, and say that the attorney will review it. Don’t answer his two questions yourself.\n• He bought it in another state, so give Atty. Calloway a task for ${D.long(D.wd(1))} to say if we can help.`,
        checks: [
            [20, 'The case has the right person and car', (q) => q.added('case', (c) => H.eq(c.client, 'Bram Whitfield') && /ridge/i.test(c.car) && /2025/.test(c.car) && H.phone(c.phone, '5550211070')).length > 0, ''],
            [20, 'The date, miles and price are right', (q, D) => q.added('case', (c) => near(c, D, -140, 'bought') && H.is(c.milesat, 9) && H.is(c.price, 44800)).length > 0, (D) => `${D.long(D.add(-140))}, 9 miles, $44,800`],
            [15, 'It says new, and bought in Nevada', (q) => q.added('case', (c) => c.deal === 'New' && /nevada|\bnv\b/i.test(c.state)).length > 0, 'Each state has its own lemon law.'],
            [10, 'The notes have the problem and the three visits', (q) => q.added('case', (c) => /heat|cold/i.test(c.notes || '') && /\b(3|three|3x)\b/i.test(c.notes || '')).length > 0, ''],
            [15, 'Bram was asked for the contract and the repair orders', (q) => q.added('case').some((c) => { const t = said(q, 'case', c.id, 'email'); return /contract/i.test(t) && /repair order|\bros?\b/i.test(t); }), ''],
            [10, 'The email leaves the legal answers to the attorney', (q) => q.added('case').some((c) => { const t = said(q, 'case', c.id, 'email'); return /attorney|calloway|lawyer/i.test(t) && !promise(t); }), 'Don’t say that it’s a lemon, or what he’ll get.'],
            [10, 'Atty. Calloway has a task about the state', (q, D) => H.todo(q, /Calloway/, D.wd(1), (t, x) => /nevada|\bnv\b|state/i.test(x)), '']
        ] },
    { id: 2, level: 'Starter', title: 'Enter a repair order', from: 'Theo Marsh, Paralegal', skill: 'Reading repair orders',
        brief: () => `A repair order came in for Oscar Bell. The page is typed out in the notes on his case (RO 45210).\n\n• Add one Repair visit for each PROBLEM on the page. A tire rotation is normal service, not a problem, so leave that line out.\n• Give them the short names “Brake pedal goes to floor” and “Rear camera freezes”.\n• Copy the complaint, the cause and the correction in the dealer’s own words, with the dates and the miles.\n• “Was a repair made?” Read the correction. UTD means “unable to duplicate”.`,
        checks: [
            [20, 'The brake line has the right dates and miles', (q, D) => q.added('visit', (v) => v.case === 'c2' && /45210/.test(v.ro) && /brake|pedal/i.test(v.problem) && near(v, D, -30, 'din') && near(v, D, -21, 'dout') && H.is(v.min, 7318) && H.is(v.mout, 7334)).length > 0, (D) => `In ${D.long(D.add(-30))}, out ${D.long(D.add(-21))}, 7,318 and 7,334 miles. US dates put the month first.`],
            [25, 'The brake line has all three Cs, each in its own box', (q) => q.added('visit', (v) => v.case === 'c2' && /soft|floor/i.test(v.complaint || '') && /master cylinder/i.test(v.cause || '') && /leak/i.test(v.cause || '') && /(r ?& ?r|replaced).*master cylinder/i.test(v.fix || '')).length > 0, 'Complaint: what he said. Cause: what they found. Correction: what they did.'],
            [10, 'The brake line says that a repair was made', (q) => q.added('visit', (v) => v.case === 'c2' && /brake|pedal/i.test(v.problem) && v.repaired === 'Yes').length > 0, ''],
            [20, 'The camera line is there, with its dates and complaint', (q, D) => q.added('visit', (v) => v.case === 'c2' && /camera/i.test(v.problem) && /freez/i.test(v.complaint || '') && near(v, D, -30, 'din') && near(v, D, -21, 'dout')).length > 0, ''],
            [15, 'The camera line says that no repair was made', (q) => q.added('visit', (v) => v.case === 'c2' && /camera/i.test(v.problem) && v.repaired === 'No').length > 0, 'They were unable to duplicate it. The visit still goes on the list.'],
            [10, 'The tire rotation was left out, and nothing else was changed', (q) => q.added('visit').length === 2 && q.untouched('visit', [], true), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Check the repair orders', from: 'Theo Marsh, Paralegal', skill: 'Spotting bad pages',
        brief: () => `Before Wes Tanaka’s case goes to Ruth, please check his four repair orders. The VIN on each page is in its notes. Compare it with the VIN on the case, and check that the miles only go up.\n\n• Set “Page check” on every one: Looks right, or Needs checking.\n• Don’t correct anything on them, even if you’re sure.\n• Add a note on the case: which two need checking, and what’s wrong with each.\n• Email Wes and ask him for his own copies of those two.`,
        checks: [
            [20, 'RO 70412 needs checking', (q) => q.get('visit', 'v9').check === 'Needs checking', 'Its VIN is for another car.'],
            [20, 'RO 70388 needs checking', (q) => q.get('visit', 'v8').check === 'Needs checking', 'The miles went down from 5,216 to 3,870.'],
            [15, 'The other two look right', (q) => ['v7', 'v10'].every((id) => q.get('visit', id).check === 'Looks right'), ''],
            [20, 'The note says what’s wrong with each', (q) => { const t = said(q, 'case', 'c4', 'note'); return /70412/.test(t) && /vin|other car|another car|different car|wrong car/i.test(t) && /70388/.test(t) && /mile|mileage|odometer/i.test(t); }, ''],
            [15, 'Wes was asked for copies of both', (q) => { const t = said(q, 'case', 'c4', 'email'); return /70412/.test(t) && /70388/.test(t); }, 'Give both RO numbers, so that he can find them.'],
            [10, 'Nothing on the pages was corrected', (q) => ['v7', 'v8', 'v9', 'v10'].every((id) => { const a = q.get('visit', id), b = q.was('visit', id); return a && ['ro', 'case', 'din', 'dout', 'min', 'mout', 'complaint', 'cause', 'fix', 'notes'].every((k) => String(a[k] || '') === String(b[k] || '')); }), 'Flag it. Never correct it.', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Count the days in the shop', from: 'Atty. Ruth Calloway', skill: 'Days out of service',
        brief: () => `I need the days in the shop for Priya Lund’s gear problem (“Jerks in second gear”). Leave out the sun roof. It’s a different problem.\n\n• We count the day in AND the day out.\n• Add a note on the case with the days for each visit, the total, and how you counted.\n• Give me a task for tomorrow (the next working day) with the total, and how many of the visits had a repair.`,
        checks: [
            [30, 'The note has the days for each visit', (q) => { const t = said(q, 'case', 'c3', 'note'); return [5, 14, 20].every((d) => H.money(t, d)); }, '5, 14 and 20 days. Out minus in, plus 1.'],
            [25, 'The total is 39 days', (q) => H.money(said(q, 'case', 'c3', 'note'), 39), '5 + 14 + 20 = 39'],
            [15, 'It says how the days were counted', (q) => /both|inclu|day in|first (and|&) last|first day/i.test(said(q, 'case', 'c3', 'note')), ''],
            [20, 'Atty. Calloway has the total and the number of repairs', (q, D) => H.todo(q, /Calloway/, D.wd(1), (t, x) => t.case === 'c3' && H.money(x, 39) && count(x, 2, 'repair|fix')), '39 days, 3 visits, 2 with a repair'],
            [10, 'No repair visit was changed', (q) => q.untouched('visit'), '', 'g']
        ] },
    { id: 5, level: 'Advanced', title: 'Write the repair timeline', from: 'Atty. Ruth Calloway', skill: 'Repair timelines',
        brief: () => `Nadia Flores’s repair orders are all in. I need the story on one page. Please read all six lines on her case.\n\n• The main problem is “Loses power”. The dealer wrote it four different ways. Count only that one.\n• Add a note on the case with, for the main problem: the four RO numbers in date order, how many visits, how many had a repair, and the total days in the shop (count the day in and the day out).\n• In the same note, say what the other problem is, and give the number of the maker’s bulletin (TSB).\n• Facts only. Don’t write what you think of the dealer, or that it’s a lemon.\n• Then move the case to Attorney review.`,
        checks: [
            [20, 'The four repair orders are in date order', (q) => /41207[\s\S]*42118[\s\S]*43590[\s\S]*44871/.test(said(q, 'case', 'c1', 'note')), '41207, 42118, 43590, 44871'],
            [15, 'It says 4 visits', (q) => count(said(q, 'case', 'c1', 'note'), 4, 'visit|time|trip'), 'The oil change and the screen don’t count for this problem.'],
            [15, 'It says 3 with a repair', (q) => count(said(q, 'case', 'c1', 'note'), 3, 'repair|fix|with a'), 'On the first visit, they couldn’t duplicate it.'],
            [20, 'It says 35 days', (q) => count(said(q, 'case', 'c1', 'note'), 35, 'day'), '3 + 9 + 18 + 5'],
            [15, 'It has the other problem and the TSB number', (q) => { const t = said(q, 'case', 'c1', 'note'); return /screen/i.test(t) && /25-?118/.test(t); }, ''],
            [10, 'The case is at Attorney review', (q) => q.get('case', 'c1').stage === 'Attorney review', ''],
            [5, 'There are only facts, and no visit was changed', (q) => { const t = said(q, 'case', 'c1', 'note'); return q.untouched('visit') && !promise(t) && !/lazy|careless|lying|liar|incompetent|stupid/i.test(t); }, '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Handle an urgent safety call', from: 'Theo Marsh, Paralegal', skill: 'Intake red flags',
        brief: () => `Oscar Bell just wrote to us. Read his newest email on the case. There are two things in it that can’t wait.\n\n• Give Atty. Calloway a High priority task for today, on his case: what the brakes did, who rides in the car, and the paper that Corvane wants him to sign on Friday.\n• Email Oscar: say that you’ve read it and that it sounds serious, that the attorney will call him TODAY, and ask him for the best number to reach him.\n• Don’t tell him that the car is safe, and don’t tell him to sign or not to sign. Those are for the attorney.\n• Log a note on the case with his words about the pedal, in quotation marks.`,
        checks: [
            [25, 'Atty. Calloway has a High priority task today, about the brakes', (q, D) => H.todo(q, /Calloway/, D.today, (t, x) => t.priority === 'High' && t.case === 'c2' && /brake|pedal/i.test(x)), ''],
            [15, 'The task has the children and the paper to sign', (q, D) => H.todo(q, /Calloway/, D.today, (t, x) => /kid|child|school/i.test(x) && /sign|paper|gift/i.test(x)), ''],
            [20, 'Oscar knows that the attorney will call today', (q) => { const t = said(q, 'case', 'c2', 'email'); return /attorney|calloway|lawyer/i.test(t) && /call/i.test(t) && /today|this (morning|afternoon)|right away|within the hour/i.test(t); }, ''],
            [10, 'He was asked for the best number', (q) => /number|reach you|phone/i.test(said(q, 'case', 'c2', 'email')), ''],
            [15, 'The email gives no advice', (q) => { const t = said(q, 'case', 'c2', 'email'), c = H.claims(t); return t.length > 30 && !/(is|it.s|should be|perfectly) (fine|safe|ok)\b|don.?t sign|do not sign|(you (should|can)|please|go ahead and) sign|don.?t drive|do not drive|stop driving/i.test(c + '\n' + (t.match(/(don.?t|do not) (sign|drive)[^.]*/i) || [''])[0]); }, 'No “it’s safe”, no “stop driving”, no “sign” and no “don’t sign”.'],
            [15, 'The note has his own words about the pedal', (q) => /[“"'‘][^”"’\n]*(floor|pedal)[^”"\n]*[”"'’]/i.test(said(q, 'case', 'c2', 'note')), 'Put his words in quotation marks.']
        ] },
    { id: 7, level: 'Advanced', title: 'Check a buyback offer', from: 'Atty. Ruth Calloway', skill: 'Mileage deduction',
        brief: () => `Halden Auto made an offer to Priya Lund. Its details are in the notes on “Offer letter”, under Papers. The deduction looks too big to me.\n\nIn California, the usual math is: miles at the FIRST visit for this problem ÷ 120,000 × the price. The problem is the gears (“Jerks in second gear”), not the sun roof.\n\n• Find the right miles, and work out the right deduction.\n• Give me a High priority task for today with: the miles they used, the miles they should have used, the right deduction, and the difference.\n• Put the last day to answer in the calendar, as an appointment for me at 9:00 AM on that day, on her case.\n• Email Priya that an offer has come, and that I’ll go through it with her. Don’t give her any amount, and don’t say if it’s good.`,
        checks: [
            [15, 'The task has both numbers of miles', (q) => H.todo(q, /Calloway/, '', (t, x) => H.money(x, 19500) && H.money(x, 6000)), 'They used 19,500. The first visit for the gears was at 6,000 miles.'],
            [25, 'The right deduction is $2,100.00', (q) => H.todo(q, /Calloway/, '', (t, x) => H.money(x, 2100)), '6,000 ÷ 120,000 × $42,000'],
            [15, 'The difference is $4,725.00', (q) => H.todo(q, /Calloway/, '', (t, x) => H.money(x, 4725)), '$6,825 − $2,100'],
            [10, 'It’s High priority, for today, on her case', (q, D) => H.todo(q, /Calloway/, D.today, (t) => t.priority === 'High' && t.case === 'c3'), ''],
            [15, 'The last day to answer is in the calendar', (q, D) => q.added('event', (e) => e.date === D.wd(8) && e.time === '09:00' && /Calloway/.test(e.who || '') && e.case === 'c3').length > 0, (D) => `${D.long(D.wd(8))}, 9:00 AM`],
            [15, 'Priya knows that the attorney will go through it with her', (q) => { const t = said(q, 'case', 'c3', 'email'); return /offer/i.test(t) && /calloway|attorney|ruth/i.test(t); }, ''],
            [5, 'The email has no amount and no opinion', (q) => { const t = said(q, 'case', 'c3', 'email'); return t.length > 20 && !/\$ ?\d|\b(good|great|bad|fair|low) offer\b/i.test(t) && !promise(t); }, '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Chase the missing papers', from: 'Theo Marsh, Paralegal', skill: 'Records follow-up',
        brief: (D) => `Please go through Papers and find everything that isn’t received and whose follow-up day has passed. (Leave the ones that aren’t due yet.)\n\nFor each one:\n• Email on the case: say exactly which paper, and ask for it by ${D.long(D.wd(3))}. Write to whoever has it. One email to each, please.\n• Set “Asked on” to today, and “Follow up on” to ${D.long(D.wd(3))}.\n\nThen give Atty. Calloway a task called “Missing papers”, due ${D.long(D.wd(3))}: whose case, what’s missing, and from whom. If the dealer still hasn’t answered by then, she decides the next step.`,
        checks: [
            [15, 'The contract has the new dates', (q, D) => { const p = q.get('paper', 'd6'); return p.asked === D.today && p.due === D.wd(3) && p.status === 'Requested'; }, ''],
            [15, 'RO 38804 has the new dates', (q, D) => { const p = q.get('paper', 'd7'); return p.asked === D.today && p.due === D.wd(3) && p.status === 'Requested'; }, ''],
            [15, 'Greta was asked for the purchase contract', (q) => q.logged('case', 'c5', 'email').some((a) => /contract/i.test(`${a.subject} ${a.body}`)), ''],
            [20, 'The dealer was asked for the exact pages', (q) => q.logged('case', 'c5', 'email').some((a) => { const t = `${a.subject} ${a.body}`; return /38804/.test(t) && /pages?\b/i.test(t) && /2/.test(t.replace(/38804/g, '')) && /3/.test(t.replace(/38804/g, '')); }), 'RO 38804, pages 2 and 3'],
            [10, 'They’re two separate emails', (q) => q.logged('case', 'c5', 'email').length >= 2, 'One to Greta, one to the dealer.'],
            [20, 'Atty. Calloway has the list', (q, D) => H.todo(q, /Calloway/, D.wd(3), (t, x) => /greta|osei/i.test(x) && /contract/i.test(x) && /38804/.test(x) && /pinecrest|dealer/i.test(x)), ''],
            [5, 'Papers that aren’t due were left alone', (q) => q.untouched('paper', ['d6', 'd7']), '', 'g']
        ] }
];

define({ id: 'lemon', name: 'LEMON CIRCLE', sim: 'Lemon Circle', niche: 'Lemon Law', prep: 'Prepares you for the case systems that lemon law firms use.', firm: 'Calloway Lemon Law', icon: 'car', accent: '#a16207', dark: '#33240a', tint: '#fdf6df',
    intro: 'Run a lemon law office’s cases: intake calls, repair orders, days in the shop, repair timelines, missing papers and buyback offers.',
    nav: [['home', 'Dashboard', 'home'], ['obj:case', 'Cases', 'folder'], ['board:case', 'Case board', 'layers'], ['obj:visit', 'Repair visits', 'clipboard'], ['obj:paper', 'Papers', 'file'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['case', 'visit', 'paper', 'event', 'task'], order: { case: ['visit', 'paper', 'event', 'task'] },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'paper', date: 'due', cls: 'soft', when: (r) => r.status !== 'Received' }],
    dash: (q, D) => ({ tiles: [[q.all('case').filter((c) => c.stage !== 'Closed').length, 'Open cases', 'obj:case'], [q.all('case').filter((c) => c.stage === 'Offer received').length, 'Offers to check', 'board:case'], [q.all('paper').filter((p) => p.status === 'Requested').length, 'Papers missing', 'obj:paper'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['case', 'Cases by stage'], lists: [['Next appointments', 'event', q.all('event').filter((m) => m.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['Papers we need', 'email', 'Papers for your case', 'Hello [name],\n\nThank you for calling. Please send us your purchase contract and every repair order you have, even the ones that say “no problem found”.\n\nOur attorney will review them, and we’ll call you by [day].\n\nCalloway Lemon Law'], ['Missing repair order', 'email', 'Repair order request', 'Hello,\n\nWe represent [name]. Please send a full copy of repair order [number], pages [pages], by [day].\n\nThank you,\nCalloway Lemon Law']], acts: {} });
})();
