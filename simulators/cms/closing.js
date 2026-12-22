/* CLOSING CIRCLE — title and closing files (prepares trainees for Qualia-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Real Estate Law VA)', ATTY = 'Atty. Lionel Barrow', CLOSER = 'Petra Voss (Closing officer)', STAFF = [ME, ATTY, CLOSER];
const STAGES = ['Opened', 'Title ordered', 'Title review', 'Clear to close', 'Closing set', 'Closed'];
const { said } = H, n = (v) => H.num(v) || 0, usd = (v) => '$' + n(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function seed(D) {
    const f = (id, no, address, buyer, seller, price, loan, deposit, stage, close, x) => Object.assign({ id, no, address, buyer, seller, price, loan, deposit, stage, close, officer: CLOSER, lender: 'Tidewater Bank', bemail: `${buyer.split(' ')[0]}@example.com`.toLowerCase(), semail: `${seller.split(' ')[0]}@example.com`.toLowerCase(), notes: '' }, x);
    const i = (id, file, what, status, x) => Object.assign({ id, file, what, status, due: '', notes: '' }, x);
    const g = (id, file, what, side, amount) => ({ id, file, what, side, amount });
    const e = (id, title, date, time, dur, who, file) => ({ id, title, date, time, dur, who, file: file || '', notes: '' });
    return {
        file: [
            f('f1', '26-101', '8 Marlow Ln', 'Harlan Teague', 'Odessa Brill', 315000, 252000, 9000, 'Title review', D.wd(9)), f('f2', '26-102', '412 Cedar Bluff', 'Mina Farrow', 'Ezra Holt', 280000, 224000, 8000, 'Clear to close', D.wd(4)), f('f3', '26-103', '77 Tannery Row', 'Jules Abbot', 'Dina Mercer', 410000, 328000, 12000, 'Closing set', D.wd(2)), f('f4', '26-104', '5 Osprey Point', 'Celeste Yoo', 'Warren Pike', 355000, 0, 20000, 'Closing set', D.wd(3), { lender: 'Cash', notes: '' }), f('f5', '26-105', '19 Alder Walk', 'Noor Haddad', 'Felix Crane', 240000, 192000, 5000, 'Closing set', D.wd(4)), f('f6', '26-098', '301 Finch St', 'Otis Rand', 'Bella Cruz', 199000, 159200, 4000, 'Closed', D.add(-12))
        ],
        item: [
            i('i1', 'f1', 'Mortgage to pay off: Lakeside Credit Union', 'Open', { notes: 'Seller’s loan ending 4471.' }), i('i2', 'f1', 'Water bill lien, $214.60', 'Open', { notes: 'City of Marlow.' }), i('i3', 'f1', 'Survey', 'Cleared'), i('i4', 'f3', 'Payoff letter', 'Cleared'), i('i5', 'f3', 'Proof of homeowner’s insurance', 'Open'), i('i6', 'f3', 'Buyer’s photo ID', 'Cleared'), i('i7', 'f4', 'Proof of funds', 'Cleared'), i('i8', 'f4', 'Seller’s power of attorney, original', 'Open'), i('i9', 'f5', 'Payoff letter', 'Cleared'), i('i10', 'f5', 'Proof of homeowner’s insurance', 'Cleared'), i('i11', 'f2', 'Seller’s mortgage payoff', 'Cleared', { notes: `Payoff letter from Lakeside Credit Union: $142,300.00, good through ${D.long(D.wd(2))}. After that date, add $21.35 for each day.` })
        ],
        fee: [g('g1', 'f2', 'Title insurance', 'Buyer', 1240), g('g2', 'f2', 'Closing fee', 'Buyer', 650), g('g3', 'f2', 'Recording', 'Buyer', 125), g('g4', 'f2', 'Lender’s fees', 'Buyer', 1985), g('g5', 'f2', 'Closing fee', 'Seller', 650), g('g6', 'f2', 'Agent’s commission', 'Seller', 14000)],
        event: [e('e1', 'Closing: 77 Tannery Row', D.wd(2), '10:00', 60, CLOSER, 'f3'), e('e2', 'Closing: 5 Osprey Point', D.wd(3), '14:00', 60, CLOSER, 'f4'), e('e3', 'Closing: 19 Alder Walk', D.wd(4), '09:00', 60, CLOSER, 'f5'), e('e4', 'Petra: recording office', D.wd(4), '10:00', 90, CLOSER), e('e5', 'Petra: lunch', D.wd(4), '12:00', 60, CLOSER)],
        task: [{ id: 't1', title: 'Order closing folders', file: '', assignee: ME, due: D.wd(5), priority: 'Low', status: 'Open', notes: '' }],
        activity: [{ id: 'a1', obj: 'file', rid: 'f3', type: 'email', subject: 'UPDATED wire instructions — urgent', body: 'From dina.mercer@examp1e-mail.example.net: “Hi, this is Dina, the seller. My bank changed. Please send my money to the new account below TODAY, and don’t call, I’m in meetings. Coastal Federal, account ending 9902.”', date: D.today }, { id: 'a2', obj: 'file', rid: 'f3', type: 'note', body: 'Dina Mercer, verified in person at opening: phone (555) 019-1033, email dina@example.com. Bank: Tidewater, account ending 3310.', date: D.add(-20) }, { id: 'a3', obj: 'file', rid: 'f2', type: 'email', subject: 'Closing time', body: 'Mina: “I work until 11 that day, and it takes me 30 minutes to get there. Ezra says any time before 3 is fine.”', date: D.today }]
    };
}

const objects = {
    file: { one: 'Closing file', many: 'Closing files', icon: 'folder', title: (r) => `${r.no} ${r.address}`, layout: 'sections', acts: ['note', 'call', 'email'], board: 'stage', track: ['stage', 'close'], pills: ['stage'], cols: ['buyer', 'seller', 'price', 'loan', 'stage', 'close'], card: ['buyer', 'price', 'close'], defaults: () => ({ stage: 'Opened', officer: CLOSER }), stats: (r, q) => [['Price', usd(r.price)], ['Loan', usd(r.loan)], ['Deposit', usd(r.deposit)], ['Open items', q.all('item').filter((i) => i.file === r.id && i.status !== 'Cleared').length]],
        fields: [F('no', 'File number', 't', 0, '*'), F('address', 'Property', 't', 0, '*'), F('buyer', 'Buyer', 't', 0, '*'), F('bemail', 'Buyer’s email', 'e'), F('seller', 'Seller', 't', 0, '*'), F('semail', 'Seller’s email', 'e'), F('price', 'Price', '$'), F('loan', 'Loan amount', '$'), F('deposit', 'Deposit held', '$'), F('lender', 'Lender'), F('officer', 'Closing officer', 's', STAFF), F('stage', 'Stage', 's', STAGES, '*'), F('close', 'Closing date', 'd'), F('notes', 'Notes', 'a')] },
    item: { one: 'Title item', many: 'Title and closing items', icon: 'clipboard', title: (r) => r.what, cols: ['file', 'status', 'due', 'notes'], pills: ['status'], defaults: () => ({ status: 'Open' }), fields: [F('what', 'Item', 't', 0, '*'), F('file', 'Closing file', 'r', 'file', '*'), F('status', 'Status', 's', ['Open', 'Requested', 'Cleared'], '*'), F('due', 'Follow up on', 'd'), F('notes', 'Notes', 'a')], views: [['All', () => true], ['Not cleared', (r) => r.status !== 'Cleared']] },
    fee: { one: 'Settlement line', many: 'Settlement lines', icon: 'sheet', title: (r) => r.what, cols: ['file', 'side', 'amount'], fields: [F('what', 'Line', 't', 0, '*'), F('file', 'Closing file', 'r', 'file', '*'), F('side', 'Who pays', 's', ['Buyer', 'Seller'], '*'), F('amount', 'Amount', '$', 0, '*')] },
    event: { one: 'Appointment', many: 'Appointments', icon: 'calendar', title: (r) => r.title, cols: ['date', 'time', 'dur', 'who', 'file'], defaults: () => ({ dur: 60 }), fields: [F('title', 'Title', 't', 0, '*'), F('date', 'Date', 'd', 0, '*'), F('time', 'Start time', 'h', 0, '*'), F('dur', 'Minutes', 'n'), F('who', 'Staff', 's', STAFF), F('file', 'Closing file', 'r', 'file'), F('notes', 'Notes', 'a')] },
    task: todo(STAFF, [['file', 'Closing file']])
};
const payoff = (D) => Math.round((142300 + 21.35 * D.diff(D.wd(4), D.wd(2))) * 100) / 100, money = (v) => usd(v);

const tasks = [
    { id: 1, level: 'Starter', title: 'Open a closing file', from: 'Petra Voss, Closing officer', skill: 'Opening files',
        brief: (D) => `A new contract came in. Please open the file:\n\nFile 26-106 · 33 Lantern Way\nBuyer: Imani Cross, imani@example.com\nSeller: Gil Tremont, gil@example.com\nPrice $298,000 · Loan $238,400 from Tidewater Bank · Deposit $7,500\nClosing ${D.long(D.wd(20))}\n\n• Title was ordered today, so the stage is Title ordered.\n• Add two items to it, both Requested: “Title search” and “Payoff letter”.\n• Email the buyer that we opened the file, with the file number and the closing date. Say that we never send wire instructions by email without a phone call.`,
        checks: [
            [20, 'The file has the right number, property and people', (q) => q.added('file', (f) => H.eq(f.no, '26-106') && /33 lantern/i.test(f.address) && H.eq(f.buyer, 'Imani Cross') && H.eq(f.seller, 'Gil Tremont')).length > 0, ''],
            [20, 'The price, loan and deposit are right', (q) => q.added('file', (f) => H.is(f.price, 298000) && H.is(f.loan, 238400) && H.is(f.deposit, 7500)).length > 0, ''],
            [15, 'The stage and closing date are right', (q, D) => q.added('file', (f) => f.stage === 'Title ordered' && f.close === D.wd(20)).length > 0, ''],
            [20, 'Both items are Requested', (q) => [/title search/i, /payoff/i].every((r) => q.added('item', (i) => r.test(i.what) && i.status === 'Requested' && q.isNew('file', { id: i.file })).length > 0), ''],
            [10, 'The buyer has the file number', (q) => q.added('file').some((f) => /26-106/.test(said(q, 'file', f.id, 'email'))), ''],
            [15, 'The email has the wire warning', (q) => q.added('file').some((f) => { const t = said(q, 'file', f.id, 'email'); return /wire|wiring/i.test(t) && /call|phone/i.test(t); }), '']
        ] },
    { id: 2, level: 'Starter', title: 'Clear the title items', from: 'Petra Voss, Closing officer', skill: 'Title commitments',
        brief: (D) => `The title report for 8 Marlow Ln shows two open items.\n\n• The mortgage: I asked Lakeside Credit Union for a payoff letter today. Set it to Requested and follow up on ${D.long(D.wd(3))}.\n• The water bill: the seller, Odessa, paid it this morning, and the city’s receipt, number W-3308, is in. Set it to Cleared, with the receipt number in its notes.\n• The file still isn’t clear to close. Leave the stage at Title review.\n• Email Odessa: thank you for the receipt, and what we’re still waiting for.`,
        checks: [
            [25, 'The mortgage is Requested, with the follow-up date', (q, D) => { const i = q.get('item', 'i1'); return i.status === 'Requested' && i.due === D.wd(3); }, (D) => D.long(D.wd(3))],
            [30, 'The water bill is Cleared, with the receipt number', (q) => { const i = q.get('item', 'i2'); return i.status === 'Cleared' && /3308/.test(i.notes || ''); }, ''],
            [15, 'The file is still at Title review', (q) => q.get('file', 'f1').stage === 'Title review', 'One item is still open.', 'g'],
            [25, 'Odessa knows what we’re waiting for', (q) => /payoff|mortgage|lakeside/i.test(said(q, 'file', 'f1', 'email')), ''],
            [5, 'No other item was changed', (q) => q.untouched('item', ['i1', 'i2']), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Work out a loan payoff', from: 'Petra Voss, Closing officer', skill: 'Payoffs and per diem',
        brief: (D) => `412 Cedar Bluff closes on ${D.long(D.wd(4))}. The seller’s payoff letter is good through an earlier date. The details are in the notes on “Seller’s mortgage payoff”.\n\n• Count the days after the good-through date, up to and including the closing day (count every calendar day).\n• Work out the payoff on the closing day.\n• Add it as a settlement line on the file: “Seller’s mortgage payoff”, paid by the Seller.\n• Add a note on the file that shows the math: the starting amount, the daily amount, the days, and the total.`,
        checks: [
            [40, 'The payoff line has the right amount', (q, D) => q.added('fee', (g) => g.file === 'f2' && /payoff/i.test(g.what) && H.is(g.amount, payoff(D))).length > 0, (D) => `$142,300.00 + ${D.diff(D.wd(4), D.wd(2))} days × $21.35 = ${money(payoff(D))}`],
            [15, 'The seller pays it', (q) => q.added('fee', (g) => /payoff/i.test(g.what) && g.side === 'Seller').length > 0, ''],
            [35, 'The note shows the math', (q, D) => { const t = said(q, 'file', 'f2', 'note'); return H.money(t, 142300) && H.money(t, 21.35) && H.money(t, payoff(D)); }, ''],
            [10, 'No other line was changed', (q) => q.untouched('fee', [], true), '', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Stop a wire fraud', from: 'Atty. Lionel Barrow', skill: 'Wire safety',
        brief: () => `Read the newest email on 77 Tannery Row, then the older note about the seller.\n\nOur rule: we never change bank details because of an email. We call the person at the number we verified, never a number or an address from the message.\n\nYou called the verified number, and Dina said: “I never sent that!”\n\n• Log that call, with the number you used.\n• Give me and Petra a High priority task each, for today: the wire goes only to the verified account.\n• Email the REAL Dina to confirm that nothing has changed. Don’t reply to the false message, and don’t put any account number in your email.`,
        checks: [
            [25, 'The call is logged with the verified number', (q) => { const t = said(q, 'file', 'f3', 'call'); return /019[-. ]?1033/.test(t); }, '(555) 019-1033'],
            [20, 'Atty. Barrow has a High priority task today', (q, D) => H.todo(q, /Barrow/, D.today, (t, x) => t.priority === 'High' && t.file === 'f3' && /wire|fraud|bank|account/i.test(x)), ''],
            [20, 'Petra has a High priority task today', (q, D) => H.todo(q, /Petra/, D.today, (t, x) => t.priority === 'High' && t.file === 'f3' && /wire|fraud|bank|account/i.test(x)), ''],
            [15, 'Dina was told that nothing has changed', (q) => /not changed|no change|nothing (has )?changed|same|did not change|unchanged/i.test(said(q, 'file', 'f3', 'email')), ''],
            [10, 'No account number is in the email', (q) => { const t = said(q, 'file', 'f3', 'email'); return t.length > 20 && !/9902|3310/.test(t); }, ''],
            [10, 'The file wasn’t changed', (q) => q.untouched('file'), '', 'g']
        ] },
    { id: 5, level: 'Core', title: 'Schedule a closing', from: 'Petra Voss, Closing officer', skill: 'Coordinating people',
        brief: (D) => `412 Cedar Bluff is clear to close on ${D.long(D.wd(4))}. It takes 60 minutes, and I’m the closing officer.\n\n• Check my calendar that day, and Mina’s email on the file.\n• Book the first time that works for the buyer, the seller and me.\n• Move the file to Closing set.\n• Email the buyer and the seller the day and time. Remind both to bring photo ID, and tell the buyer to call us before sending any money.`,
        checks: [
            [40, 'The closing is at the first time that works', (q, D) => q.added('event', (e) => e.file === 'f2' && e.date === D.wd(4) && e.time === '13:00' && +e.dur === 60 && e.who === CLOSER).length > 0, 'Mina can be there at 11:30, but that would run into Petra’s lunch at noon. Petra is free again at 1:00 PM.'],
            [20, 'The file is at Closing set', (q) => q.get('file', 'f2').stage === 'Closing set', ''],
            [20, 'The email has the time and asks for photo ID', (q) => { const t = said(q, 'file', 'f2', 'email'); return /\b1:00|\b1 ?p\.?m|\b1 (o.clock )?in the afternoon/i.test(t) && /\bid\b|identification|license/i.test(t); }, ''],
            [15, 'It says to call before sending money', (q) => { const t = said(q, 'file', 'f2', 'email'); return /call/i.test(t) && /wire|wiring|money|fund/i.test(t); }, ''],
            [5, 'No other appointment was moved', (q) => q.untouched('event', [], true), '', 'g']
        ] },
    { id: 6, level: 'Advanced', title: 'Divide the property tax', from: 'Petra Voss, Closing officer', skill: 'Prorations',
        brief: (D) => `For 8 Marlow Ln, the property tax is $3,285.00 a year, which is $9.00 a day (365 days). The current tax bill covers the time from ${D.long(D.add(-90))} on, and nobody has paid it yet.\n\nThe seller pays for each day from that day up to, but not including, the closing day (see the file).\n\n• Count the days and work out the seller’s share.\n• Add a settlement line on the file: “Property tax, seller’s share”, paid by the Seller.\n• Add a note with the number of days and the total.\n• Give me a task to check your math, due today.`,
        checks: [
            [45, 'The seller’s share is right', (q, D) => q.added('fee', (g) => g.file === 'f1' && g.side === 'Seller' && /tax/i.test(g.what) && H.is(g.amount, 9 * D.diff(D.wd(9), D.add(-90)))).length > 0, (D) => `${D.diff(D.wd(9), D.add(-90))} days × $9.00 = ${money(9 * D.diff(D.wd(9), D.add(-90)))}`],
            [30, 'The note has the days and the total', (q, D) => { const t = said(q, 'file', 'f1', 'note'), d = D.diff(D.wd(9), D.add(-90)); return H.money(t, d) && H.money(t, 9 * d); }, ''],
            [20, 'Petra has a task to check it today', (q, D) => H.todo(q, /Petra/, D.today, (t) => t.file === 'f1'), ''],
            [5, 'No other line was changed', (q) => q.untouched('fee', [], true), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Work out the buyer’s cash to close', from: 'Atty. Lionel Barrow', skill: 'Settlement figures',
        brief: () => `Mina Farrow asked how much to bring for 412 Cedar Bluff.\n\nCash to close = price + the buyer’s fees − loan − deposit already held.\n\n• Use only the BUYER’S lines in the settlement.\n• Give Petra a High priority task for today with the buyer’s fees, the cash to close, and the math. Petra has to approve it before the buyer hears it.\n• Email Mina that the figure is being checked, and that Petra will CALL with it. Don’t put the amount in the email.`,
        checks: [
            [25, 'The buyer’s fees are $4,000.00', (q) => H.todo(q, /Petra/, '', (t, x) => H.money(x, 4000)), '1,240 + 650 + 125 + 1,985'],
            [35, 'The cash to close is $52,000.00', (q) => H.todo(q, /Petra/, '', (t, x) => H.money(x, 52000)), '280,000 + 4,000 − 224,000 − 8,000'],
            [10, 'Petra’s task is High priority, for today', (q, D) => H.todo(q, /Petra/, D.today, (t) => t.priority === 'High' && t.file === 'f2'), ''],
            [15, 'Mina knows that Petra will call', (q) => { const t = said(q, 'file', 'f2', 'email'); return /petra/i.test(t) && /call|phone/i.test(t); }, ''],
            [10, 'The amount isn’t in the email', (q) => { const t = said(q, 'file', 'f2', 'email'); return t.length > 20 && !H.money(t, 52000); }, ''],
            [5, 'No line was changed', (q) => q.untouched('fee'), '', 'g']
        ] },
    { id: 8, level: 'Advanced', title: 'Check this week’s closings', from: 'Petra Voss, Closing officer', skill: 'Pre-closing checks',
        brief: (D) => `Three files are at Closing set. Please check each one’s items. A closing with an open item can’t go ahead.\n\nFor each open item:\n• Set it to Requested, and follow up on ${D.long(D.wd(1))}.\n• Email the person who has to send it (the buyer for insurance, the seller for a power of attorney): what it is, and that we need it by that date.\n\nThen give me a High priority task called “Closing check”, due today: which files are ready, which aren’t, what each one is missing, and the total price of all three.`,
        checks: [
            [15, 'The insurance for 77 Tannery Row is Requested', (q, D) => { const i = q.get('item', 'i5'); return i.status === 'Requested' && i.due === D.wd(1); }, ''],
            [15, 'The power of attorney for 5 Osprey Point is Requested', (q, D) => { const i = q.get('item', 'i8'); return i.status === 'Requested' && i.due === D.wd(1); }, ''],
            [10, 'Jules was asked for the insurance', (q) => /insurance/i.test(said(q, 'file', 'f3', 'email')), ''],
            [10, 'Warren was asked for the original power of attorney', (q) => /power of attorney/i.test(said(q, 'file', 'f4', 'email')), ''],
            [25, 'Petra knows what is ready and what is missing', (q, D) => H.todo(q, /Petra/, D.today, (t, x) => t.priority === 'High' && /alder|105/i.test(x) && /tannery|103/i.test(x) && /osprey|104/i.test(x) && /insurance/i.test(x) && /power of attorney|poa/i.test(x)), ''],
            [20, 'The total price is $1,005,000', (q) => H.todo(q, /Petra/, '', (t, x) => H.money(x, 1005000)), '410,000 + 355,000 + 240,000'],
            [5, 'No closing was moved', (q) => q.untouched('event') && q.untouched('file'), '', 'g']
        ] }
];

define({ id: 'closing', name: 'CLOSING CIRCLE', sim: 'Closing Circle', niche: 'Real Estate Law', like: 'Qualia', firm: 'Barrow Title & Closing Law', icon: 'key', accent: '#0f766e', dark: '#0d2f2c', tint: '#e7f7f5',
    intro: 'Take property files from contract to closing table: title items, payoffs, tax shares, settlement figures, scheduling and spotting wire fraud.',
    nav: [['home', 'Dashboard', 'home'], ['obj:file', 'Closing files', 'folder'], ['board:file', 'Closing board', 'layers'], ['obj:item', 'Title and closing items', 'clipboard'], ['obj:fee', 'Settlement lines', 'sheet'], ['cal', 'Calendar', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['file', 'item', 'fee', 'event', 'task'], order: { file: ['item', 'fee', 'event', 'task'] },
    calendar: [{ obj: 'event', date: 'date', time: 'time' }, { obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'item', date: 'due', cls: 'soft', when: (r) => r.status !== 'Cleared' }],
    dash: (q, D) => ({ tiles: [[q.all('file').filter((f) => f.stage !== 'Closed').length, 'Open files', 'obj:file'], [q.all('file').filter((f) => f.stage === 'Closing set').length, 'Closings set', 'board:file'], [q.all('item').filter((i) => i.status !== 'Cleared').length, 'Items not cleared', 'obj:item'], [q.all('task').filter((t) => t.status !== 'Done').length, 'Open tasks', 'obj:task']], bars: ['file', 'Files by stage'], lists: [['Next appointments', 'event', q.all('event').filter((m) => m.date >= D.today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 6)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }),
    templates: [['File opened', 'email', 'Your file is open', 'Hello [name],\n\nWe opened your file, number [number]. Closing is planned for [date].\n\nFor your safety: never send money because of an email. Call us first at the number you already have.\n\nBarrow Title & Closing Law'], ['Item needed', 'email', 'One thing we need before closing', 'Hello [name],\n\nWe still need: [item]. Please send it by [date].\n\nBarrow Title & Closing Law']], acts: {} });
})();
