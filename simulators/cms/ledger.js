/* LEDGER CIRCLE — a small business's books (prepares trainees for QuickBooks Online-type systems). Everyone is fictional. */
(function () {
const { define, F, H, todo } = CMSCore;
const ME = 'Me (Bookkeeping VA)', STAFF = [ME, 'Renee Adair (Lead bookkeeper)', 'Hollis Greer (Business owner)'];
const CATS = ['Sales income', 'Supplies', 'Rent', 'Utilities', 'Software', 'Meals', 'Fuel', 'Advertising', 'Insurance', 'Contractors', 'Bank fees'];
const { said } = H, n = (v) => H.num(v) || 0;
const usd = (v) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const owed = (r) => Math.round((n(r.total) - n(r.paid)) * 100) / 100;
const books = (q) => Math.round(q.all('txn').reduce((s, t) => s + n(t.amount), 2400) * 100) / 100;   // (the opening balance is $2,400.00)

function seed(D) {
    const c = (id, name, contact, email, phone, terms) => ({ id, name, contact, email, phone, terms: terms || 'Net 30', notes: '' });
    const i = (id, no, customer, date, due, total, paid, status, desc) => ({ id, no, customer, date, due, total, paid, status, desc });
    const x = (id, date, payee, amount, cat, status, x) => Object.assign({ id, date: D.add(date), payee, amount, cat, status, cleared: 'No', vendor: '', memo: '' }, x);
    return {
        customer: [c('c1', 'Alder Street School', 'Joan Pickett', 'accounts@alderstreet.example.com', '(555) 011-3001'), c('c2', 'Blue Door Realty', 'Sam Ferreira', 'sam@bluedoor.example.com', '(555) 011-3002', 'Net 15'), c('c3', 'Coastline Dental', 'Dr. Ivy Marsh', 'billing@coastlinedental.example.com', '(555) 011-3003'), c('c4', 'Domino Events', 'Ravi Kapur', 'ravi@dominoevents.example.com', '(555) 011-3004'), c('c5', 'Eastwick Library', 'Mona Reyes', 'mona@eastwick.example.com', '(555) 011-3005')],
        vendor: [{ id: 'v1', name: 'Paper & Pine Supply', email: 'ar@paperpine.example.com', phone: '(555) 011-4001', kind: 'Company', w9: 'On file' }, { id: 'v2', name: 'City Power', email: 'billing@citypower.example.com', phone: '(555) 011-4002', kind: 'Company', w9: 'Not needed' }, { id: 'v3', name: 'Teo Lindgren (designer)', email: 'teo@example.com', phone: '(555) 011-4003', kind: 'Contractor', w9: 'Missing' }, { id: 'v4', name: 'Ana Belmonte (delivery)', email: 'ana.b@example.com', phone: '(555) 011-4004', kind: 'Contractor', w9: 'On file' }],
        invoice: [
            i('i1', '2041', 'c1', D.add(-20), D.add(10), 1860, 0, 'Sent', 'Printed workbooks'), i('i2', '2036', 'c2', D.add(-40), D.add(-25), 640, 0, 'Sent', 'Yard signs'), i('i3', '2038', 'c3', D.add(-45), D.add(-15), 1275.5, 400, 'Partly paid', 'Appointment cards and folders'), i('i4', '2039', 'c4', D.add(-42), D.add(-12), 2200, 0, 'Sent', 'Event banners. In dispute: two banners arrived torn. Renee is handling it.'), i('i5', '2040', 'c5', D.add(-25), D.add(5), 310, 0, 'Sent', 'Bookmarks'), i('i6', '2030', 'c1', D.add(-70), D.add(-40), 980, 980, 'Paid', 'Posters')
        ],
        bill: [{ id: 'b1', no: 'PP-7781', vendor: 'v1', date: D.add(-9), due: D.add(21), total: 418.6, status: 'Unpaid', cat: 'Supplies' }, { id: 'b2', no: 'CP-1120', vendor: 'v2', date: D.add(-15), due: D.add(3), total: 236.4, status: 'Unpaid', cat: 'Utilities' }],
        txn: [
            x('x1', -24, 'Deposit: Alder Street School', 980, 'Sales income', 'Categorized', { cleared: 'Yes' }), x('x2', -22, 'Oakline Properties', -1450, 'Rent', 'Categorized', { cleared: 'Yes', memo: 'Monthly rent' }), x('x3', -20, 'Deposit: walk-in sales', 1325.75, 'Sales income', 'Categorized', { cleared: 'Yes' }), x('x4', -16, 'Deposit: Coastline Dental', 400, 'Sales income', 'Categorized', { memo: 'Part payment, invoice 2038' }), x('x5', -13, 'Teo Lindgren', -350, 'Contractors', 'Categorized', { vendor: 'v3' }),
            x('x6', -8, 'Fuel Stop 22', -48.2, '', 'For review'), x('x7', -7, 'DesignCloud monthly plan', -29.99, '', 'For review'), x('x8', -6, 'Paper & Pine Supply', -112.4, '', 'For review', { memo: 'Card stock' }), x('x9', -5, 'Little Stars Toy Shop', -86.15, '', 'For review', { memo: 'Card ending 4471' }), x('x10', -4, 'Neighborhood Ads Co', -150, '', 'For review', { memo: 'Flyer drop' }), x('x11', -2, 'Deposit: walk-in sales', 742.3, 'Sales income', 'Categorized')
        ],
        task: [{ id: 't1', title: 'Ask for the missing W-9', customer: '', vendor: 'v3', assignee: ME, due: D.wd(3), priority: 'Normal', status: 'Open', notes: 'Teo Lindgren' }],
        activity: [{ id: 'a1', obj: 'invoice', rid: 'i4', type: 'note', body: 'Ravi says two banners were torn. Do not send reminders until Renee settles it.', date: D.add(-6) }, { id: 'a2', obj: 'customer', rid: 'c2', type: 'email', subject: 'Invoice 2036', body: 'Sam: “Sorry, I never saw this one. Can you resend it?”', date: D.add(-1) }]
    };
}

const CLOSED = ['Paid', 'Void'];
const objects = {
    customer: { one: 'Customer', many: 'Customers', icon: 'users', title: (r) => r.name, layout: 'tabs', acts: ['note', 'call', 'email'], cols: ['contact', 'email', 'phone', 'terms'], defaults: () => ({ terms: 'Net 30' }), stats: (r, q) => { const l = q.all('invoice').filter((i) => i.customer === r.id && !CLOSED.includes(i.status) && i.status !== 'Draft'); return [['Open balance', usd(l.reduce((s, i) => s + owed(i), 0))], ['Overdue', usd(l.filter((i) => i.due < q.D.today).reduce((s, i) => s + owed(i), 0))]]; },
        fields: [F('name', 'Customer', 't', 0, '*'), F('contact', 'Contact person'), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('terms', 'Terms', 's', ['Due on receipt', 'Net 15', 'Net 30']), F('notes', 'Notes', 'a')] },
    vendor: { one: 'Vendor', many: 'Vendors', icon: 'briefcase', title: (r) => r.name, layout: 'tabs', acts: ['note', 'call', 'email'], cols: ['kind', 'email', 'phone', 'w9'], pills: ['w9'], fields: [F('name', 'Vendor', 't', 0, '*'), F('kind', 'Type', 's', ['Company', 'Contractor']), F('email', 'Email', 'e'), F('phone', 'Phone', 'p'), F('w9', 'W-9', 's', ['On file', 'Requested', 'Missing', 'Not needed'])] },
    invoice: { one: 'Invoice', many: 'Invoices', icon: 'file', title: (r) => `Invoice ${r.no}`, layout: 'split', acts: ['email', 'note', 'call'], track: ['status'], pills: ['status'], cols: ['customer', 'date', 'due', 'total', 'paid', 'status'], defaults: (D) => ({ status: 'Draft', date: D.today, paid: '0' }), stats: (r) => [['Total', usd(n(r.total))], ['Paid', usd(n(r.paid))], ['Balance due', usd(owed(r))]],
        fields: [F('no', 'Invoice number', 't', 0, '*'), F('customer', 'Customer', 'r', 'customer', '*'), F('date', 'Invoice date', 'd', 0, '*'), F('due', 'Due date', 'd', 0, '*'), F('desc', 'For', 'a'), F('total', 'Total', '$', 0, '*'), F('paid', 'Paid so far', '$'), F('status', 'Status', 's', ['Draft', 'Sent', 'Partly paid', 'Paid', 'Void'], '*')],
        views: [['All', () => true], ['Overdue', (r, q, D) => !CLOSED.includes(r.status) && r.status !== 'Draft' && r.due < D.today], ['Open', (r) => !CLOSED.includes(r.status)]],
        actions: [{ label: 'Send invoice', when: (r) => r.status === 'Draft', run: (ui, r) => { ui.store.update('invoice', r.id, { status: 'Sent' }); ui.toast('Invoice sent to the customer.'); } },
            { label: 'Receive payment', when: (r) => ['Sent', 'Partly paid'].includes(r.status), run: (ui, r) => ui.form({ title: `Receive a payment on invoice ${r.no}`, note: `${usd(owed(r))} is due. The payment is also added to the bank register.`, submit: 'Record payment', fields: [F('amount', 'Amount received', '$', 0, '*'), F('date', 'Date received', 'd', 0, '*'), F('memo', 'Reference (check or transfer number)')], values: { date: ui.D.today },
                validate: (v) => !(n(v.amount) > 0) ? 'Enter an amount.' : n(v.amount) > owed(r) ? 'That is more than the balance due.' : '',
                save: (v) => { const paid = Math.round((n(r.paid) + n(v.amount)) * 100) / 100; ui.store.update('invoice', r.id, { paid: String(paid), status: paid >= n(r.total) ? 'Paid' : 'Partly paid' }); ui.store.add('txn', { date: v.date, payee: 'Deposit: ' + ui.store.title('customer', r.customer), amount: String(n(v.amount)), cat: 'Sales income', status: 'Categorized', cleared: 'No', memo: `Invoice ${r.no}${v.memo ? ', ' + v.memo : ''}` }); ui.toast('Payment recorded.'); } }) }] },
    bill: { one: 'Bill', many: 'Bills to pay', icon: 'inbox', title: (r) => `${r.no}`, cols: ['vendor', 'date', 'due', 'total', 'cat', 'status'], pills: ['status'], track: ['status'], defaults: (D) => ({ status: 'Unpaid', date: D.today }), fields: [F('no', 'Bill number', 't', 0, '*'), F('vendor', 'Vendor', 'r', 'vendor', '*'), F('date', 'Bill date', 'd', 0, '*'), F('due', 'Due date', 'd', 0, '*'), F('total', 'Amount', '$', 0, '*'), F('cat', 'Category', 's', CATS), F('status', 'Status', 's', ['Unpaid', 'Paid'])] },
    txn: { one: 'Transaction', many: 'Bank transactions', icon: 'sheet', title: (r) => r.payee, cols: ['date', 'amount', 'cat', 'status', 'cleared', 'memo'], pills: ['status', 'cleared'], board: 'status', defaults: (D) => ({ status: 'For review', date: D.today, cleared: 'No' }), acts: ['note'],
        validate: (r) => r.status === 'Categorized' && !r.cat ? 'Choose a category first.' : '',
        fields: [F('date', 'Date', 'd', 0, '*'), F('payee', 'Payee or source', 't', 0, '*'), F('amount', 'Amount (− is money out)', '$', 0, '*'), F('cat', 'Category', 's', CATS), F('vendor', 'Vendor', 'r', 'vendor'), F('status', 'Status', 's', ['For review', 'Categorized', 'Ask the owner'], '*'), F('cleared', 'Cleared', 's', ['No', 'Yes']), F('memo', 'Memo')], views: [['All', () => true], ['For review', (r) => r.status === 'For review'], ['Not cleared', (r) => r.cleared !== 'Yes']] },
    task: todo(STAFF, [['customer', 'Customer'], ['vendor', 'Vendor']])
};

const CATS2 = [['x6', 'Fuel', 'Fuel Stop 22'], ['x7', 'Software', 'DesignCloud'], ['x8', 'Supplies', 'Paper & Pine'], ['x10', 'Advertising', 'Neighborhood Ads']];
const tasks = [
    { id: 1, level: 'Starter', title: 'Add a customer and send an invoice', from: 'Hollis Greer, Business owner', skill: 'Invoicing',
        brief: (D) => `New customer! Please set them up and bill them today:\n\nFoxglove Theatre, contact Nell Abara\nnell@foxglove.example.com · (555) 011-3010\nTerms: Net 30\n\nInvoice them $1,140.00 for 400 printed programs. Use the next invoice number after our highest one. Work out the due date from the terms (30 days from today, ${D.short(D.today)}), then send it.`,
        checks: [
            [20, 'Foxglove Theatre is a customer with the right contact details', (q) => q.added('customer', (c) => /foxglove/i.test(c.name) && /nell/i.test(c.contact || '') && H.eq(c.email, 'nell@foxglove.example.com') && H.phone(c.phone, '5550113010')).length > 0, ''],
            [5, 'The terms are Net 30', (q) => q.added('customer', (c) => c.terms === 'Net 30').length > 0, ''],
            [20, 'The invoice is for Foxglove, $1,140.00', (q) => q.added('invoice', (i) => H.is(i.total, 1140) && q.isNew('customer', { id: i.customer })).length > 0, ''],
            [15, 'The number is 2042', (q) => q.added('invoice', (i) => String(i.no).trim() === '2042').length > 0, 'The highest one so far is 2041.'],
            [20, 'It is dated today and due in 30 days', (q, D) => q.added('invoice', (i) => i.date === D.today && i.due === D.add(30)).length > 0, (D) => D.long(D.add(30))],
            [15, 'It was sent', (q) => q.added('invoice', (i) => i.status === 'Sent').length > 0, 'Open the invoice → Send invoice.'],
            [5, 'One customer and one invoice were added', (q) => q.added('customer').length === 1 && q.added('invoice').length === 1, '', 'g']
        ] },
    { id: 2, level: 'Starter', title: 'Categorize the bank feed', from: 'Renee Adair, Lead bookkeeper', skill: 'Bank feeds',
        brief: () => `Five transactions are waiting under Bank transactions → For review. Please give each one a category and set it to Categorized.\n\nIf one doesn’t look like a business expense, don’t guess: set it to Ask the owner, leave the category blank, and give Hollis a task with the payee and the amount.`,
        checks: [
            ...CATS2.map(([id, cat, l]) => [15, `${l} is in ${cat}`, (q) => { const t = q.get('txn', id); return t.cat === cat && t.status === 'Categorized'; }, '']),
            [15, 'The toy shop is marked Ask the owner, with no category', (q) => { const t = q.get('txn', 'x9'); return t.status === 'Ask the owner' && !t.cat; }, 'It looks personal.'],
            [20, 'Hollis has a task about it, with the amount', (q) => H.todo(q, /Hollis/, '', (t, x) => /toy|little stars/i.test(x) && H.money(x, 86.15)), 'Little Stars Toy Shop, $86.15'],
            [5, 'No amount was changed', (q) => ['x6', 'x7', 'x8', 'x9', 'x10'].every((i) => n(q.get('txn', i).amount) === n(q.was('txn', i).amount)), '', 'g']
        ] },
    { id: 3, level: 'Core', title: 'Record two payments', from: 'Hollis Greer, Business owner', skill: 'Receiving payments',
        brief: () => `Two payments arrived today:\n\n• Alder Street School: $1,000.00 by transfer, reference TR-5518, toward invoice 2041. They’ll pay the rest next week.\n• Coastline Dental: check 3307 for $875.50. That finishes invoice 2038.\n\nRecord each one on the right invoice (not as a loose deposit). Then email Alder Street School a receipt that says what is still due.`,
        checks: [
            [25, 'Invoice 2041 shows $1,000.00 paid', (q) => H.is(q.get('invoice', 'i1').paid, 1000), 'Invoices → 2041 → Receive payment.'],
            [10, 'Invoice 2041 is Partly paid', (q) => q.get('invoice', 'i1').status === 'Partly paid', ''],
            [25, 'Invoice 2038 is Paid in full', (q) => { const i = q.get('invoice', 'i3'); return H.is(i.paid, 1275.5) && i.status === 'Paid'; }, 'It already had $400.00. $400.00 + $875.50 = $1,275.50'],
            [15, 'Both deposits are in the bank register once', (q) => q.added('txn', (t) => H.is(t.amount, 1000)).length === 1 && q.added('txn', (t) => H.is(t.amount, 875.5)).length === 1, 'Receive payment adds the deposit for you.'],
            [20, 'The receipt says $860.00 is still due', (q) => H.money(said(q, 'invoice', 'i1', 'email') + said(q, 'customer', 'c1', 'email'), 860), '$1,860.00 − $1,000.00'],
            [5, 'No other invoice was changed', (q) => q.untouched('invoice', ['i1', 'i3']), '', 'g']
        ] },
    { id: 4, level: 'Core', title: 'Enter the vendor bills', from: 'Renee Adair, Lead bookkeeper', skill: 'Accounts payable',
        brief: (D) => `Three bills came by email. Enter the ones that aren’t in the system yet:\n\n1. Paper & Pine Supply, bill PP-7781, $418.60\n2. City Power, bill CP-1188, dated ${D.short(D.add(-1))}, $251.75, due ${D.long(D.add(20))}\n3. Teo Lindgren (designer), bill TL-09, dated today, $475.00, due ${D.long(D.add(14))}\n\nLook before you add: a bill entered twice gets paid twice. Put each one in the right category. Teo is a contractor and we have no W-9, so email Teo to ask for it and set the W-9 to Requested.`,
        checks: [
            [25, 'City Power’s new bill is entered', (q, D) => q.added('bill', (b) => /CP-?1188/i.test(b.no) && b.vendor === 'v2' && H.is(b.total, 251.75) && b.due === D.add(20)).length > 0, ''],
            [25, 'Teo’s bill is entered', (q, D) => q.added('bill', (b) => /TL-?0?9/i.test(b.no) && b.vendor === 'v3' && H.is(b.total, 475) && b.due === D.add(14)).length > 0, ''],
            [10, 'The categories are Utilities and Contractors', (q) => q.added('bill', (b) => b.vendor === 'v2' && b.cat === 'Utilities').length > 0 && q.added('bill', (b) => b.vendor === 'v3' && b.cat === 'Contractors').length > 0, ''],
            [15, 'PP-7781 was not entered again', (q) => !q.added('bill', (b) => /7781/.test(b.no) || b.vendor === 'v1').length && !!q.get('bill', 'b1'), 'It was already there.', 'g'],
            [15, 'Teo was asked for the W-9', (q) => /w-?9/i.test(said(q, 'vendor', 'v3', 'email')), ''],
            [10, 'The W-9 is Requested', (q) => q.get('vendor', 'v3').w9 === 'Requested', '']
        ] },
    { id: 5, level: 'Core', title: 'Chase the overdue invoices', from: 'Renee Adair, Lead bookkeeper', skill: 'Collections',
        brief: (D) => `Please go through Invoices → Overdue. Read the history on the invoice and the customer before you write.\n\n• Send a polite reminder from each invoice that should get one, with the invoice number and the exact balance due.\n• Skip any invoice we were told not to chase, and add a note on it that says why you skipped it.\n• Give yourself a task for each reminder, on the customer, due ${D.long(D.wd(5))}, to check for payment.`,
        checks: [
            [20, 'Blue Door Realty got a reminder for $640.00', (q) => { const t = said(q, 'invoice', 'i2', 'email'); return /2036/.test(t) && H.money(t, 640); }, 'Use the invoice number and the balance.'],
            [25, 'Coastline Dental got a reminder for the balance, $875.50', (q) => { const t = said(q, 'invoice', 'i3', 'email'); return /2038/.test(t) && H.money(t, 875.5); }, 'They already paid $400.00 of $1,275.50.'],
            [15, 'Domino Events was not chased', (q) => !q.logged('invoice', 'i4', ['email', 'call']).length && !q.logged('customer', 'c4', ['email', 'call']).length, 'The invoice is in dispute.', 'g'],
            [15, 'A note on invoice 2039 says why', (q) => /disput|torn|renee|damag/i.test(said(q, 'invoice', 'i4', 'note')), ''],
            [20, 'You have a task for both customers, on time', (q, D) => ['c2', 'c3'].every((c) => H.todo(q, /Me \(/, D.wd(5), (t) => t.customer === c)), (D) => D.long(D.wd(5))],
            [5, 'Nobody who isn’t overdue was chased', (q) => !q.logged('invoice', 'i1', 'email').length && !q.logged('invoice', 'i5', 'email').length, '', 'g']
        ] },
    { id: 6, level: 'Core', title: 'Reconcile the bank account', from: 'Renee Adair, Lead bookkeeper', skill: 'Reconciliation',
        brief: (D) => `Here is the bank statement up to ${D.short(D.add(-10))}. Everything above the line was cleared last time:\n\nBalance at the last reconciliation: $3,255.75\n${D.short(D.add(-16))} · Deposit, Coastline Dental · $400.00\n${D.short(D.add(-13))} · Teo Lindgren · −$350.00\n${D.short(D.add(-10))} · Monthly service fee · −$18.00\nEnding balance: $3,287.75\n\n• Mark the transactions on the statement as cleared.\n• One line is not in our books. Add it, with the right date and category, categorized and cleared.\n• Leave everything after ${D.short(D.add(-10))} uncleared.\n• Give Renee a task that says the ending balance and that the difference is $0.00.`,
        checks: [
            [15, 'The Coastline deposit is cleared', (q) => q.get('txn', 'x4').cleared === 'Yes', ''],
            [15, 'The payment to Teo is cleared', (q) => q.get('txn', 'x5').cleared === 'Yes', ''],
            [30, 'The bank fee was added: −$18.00, Bank fees, cleared', (q, D) => q.added('txn', (t) => H.is(t.amount, -18) && t.cat === 'Bank fees' && t.cleared === 'Yes' && t.date === D.add(-10)).length === 1, 'Money out is a negative amount.'],
            [10, 'The cleared transactions add up to the statement', (q) => q.added('txn').length > 0 && Math.abs(2400 + q.all('txn').filter((t) => t.cleared === 'Yes').reduce((s, t) => s + n(t.amount), 0) - 3287.75) < 0.005, 'Opening $2,400.00 plus every cleared transaction should equal $3,287.75.'],
            [20, 'Renee has a task with the ending balance and the difference', (q) => H.todo(q, /Renee/, '', (t, x) => H.money(x, 3287.75) && /\b0(\.00)?\b|zero|no difference/i.test(x)), '$3,287.75, difference $0.00'],
            [10, 'Nothing after the statement date was cleared', (q) => ['x6', 'x7', 'x8', 'x9', 'x10', 'x11'].every((i) => q.get('txn', i).cleared === 'No'), '', 'g']
        ] },
    { id: 7, level: 'Advanced', title: 'Correct an invoice without hiding it', from: 'Renee Adair, Lead bookkeeper', skill: 'Clean corrections',
        brief: (D) => `We billed Eastwick Library on invoice 2040 for bookmarks. The order was for Eastwick, but the amount should be $341.00, because the rush fee was left off. They already have the invoice, so don’t edit it and don’t delete it.\n\n• Set invoice 2040 to Void, with a note on it that gives the reason and the new number.\n• Make a new invoice (next number) for $341.00, dated today, due ${D.long(D.add(30))}, and send it.\n• Email Mona from the new invoice: say which invoice it replaces and why.`,
        checks: [
            [20, 'Invoice 2040 is Void and still there', (q) => (q.get('invoice', 'i5') || {}).status === 'Void', 'Never delete an invoice the customer has seen.'],
            [10, 'Its amount wasn’t changed', (q) => H.is((q.get('invoice', 'i5') || {}).total, 310), 'The old invoice keeps the old amount.', 'g'],
            [15, 'The note gives the reason and the new number', (q) => { const t = said(q, 'invoice', 'i5', 'note'); return /rush|fee|amount|wrong/i.test(t) && /2042/.test(t); }, ''],
            [25, 'Invoice 2042 is for Eastwick, $341.00', (q, D) => q.added('invoice', (i) => String(i.no).trim() === '2042' && i.customer === 'c5' && H.is(i.total, 341) && i.date === D.today && i.due === D.add(30)).length > 0, (D) => 'Due ' + D.long(D.add(30))],
            [10, 'The new one was sent', (q) => q.added('invoice', (i) => i.status === 'Sent').length > 0, ''],
            [20, 'Mona knows what it replaces and why', (q) => { const t = q.added('invoice').map((i) => said(q, 'invoice', i.id, 'email')).join(' ') + said(q, 'customer', 'c5', 'email'); return /2040/.test(t) && /rush|fee/i.test(t); }, '']
        ] },
    { id: 8, level: 'Advanced', title: 'Prepare the month-end summary', from: 'Hollis Greer, Business owner', skill: 'Profit and loss',
        brief: (D) => `How did we do? Use only the Categorized bank transactions (leave out anything still For review).\n\nGive Renee a task called “Month-end summary”, High priority, due ${D.long(D.wd(2))}. In the details, write:\n• total income\n• total expenses\n• the profit or loss\n• how much customers still owe us in all (every invoice that isn’t paid, void or a draft)\n• how many transactions are still waiting for review\n\nDon’t change any transaction.`,
        checks: [
            [15, 'Renee has the High priority task, on time', (q, D) => H.todo(q, /Renee/, D.wd(2), (t) => t.priority === 'High' && /month/i.test(t.title)), (D) => D.long(D.wd(2))],
            [20, 'Total income is $3,448.05', (q) => H.todo(q, /Renee/, '', (t, x) => H.money(x, 3448.05)), '980.00 + 1,325.75 + 400.00 + 742.30'],
            [15, 'Total expenses are $1,800.00', (q) => H.todo(q, /Renee/, '', (t, x) => H.money(x, 1800)), 'Rent 1,450.00 + contractor 350.00'],
            [15, 'The profit is $1,648.05', (q) => H.todo(q, /Renee/, '', (t, x) => H.money(x, 1648.05)), 'Income less expenses'],
            [20, 'Customers owe $5,885.50', (q) => H.todo(q, /Renee/, '', (t, x) => H.money(x, 5885.5)), '1,860.00 + 640.00 + 875.50 + 2,200.00 + 310.00'],
            [10, 'Five are waiting for review', (q) => H.todo(q, /Renee/, '', (t, x) => /\b5\b|\bfive\b/i.test(x)), ''],
            [5, 'No transaction was changed', (q) => q.untouched('txn'), '', 'g']
        ] }
];

define({ id: 'ledger', name: 'LEDGER CIRCLE', sim: 'Ledger Circle', niche: 'Bookkeeping', like: 'QuickBooks Online', firm: 'Greer Print & Paper', icon: 'chart', accent: '#15803d', dark: '#123524', tint: '#ebf8ef',
    intro: 'Keep a small business’s books: customers and vendors, invoices and payments, bills, the bank feed, a reconciliation and the month-end summary.',
    nav: [['home', 'Dashboard', 'home'], ['obj:txn', 'Bank transactions', 'sheet'], ['obj:invoice', 'Invoices', 'file'], ['obj:customer', 'Customers', 'users'], ['obj:bill', 'Bills to pay', 'inbox'], ['obj:vendor', 'Vendors', 'briefcase'], ['cal', 'Due dates', 'calendar'], ['obj:task', 'Tasks', 'check-circle']],
    objects, seed, tasks, create: ['invoice', 'customer', 'bill', 'vendor', 'txn', 'task'], order: { customer: ['invoice', 'task'], vendor: ['bill', 'txn', 'task'] },
    calendar: [{ obj: 'task', date: 'due', cls: 'task', when: (r) => r.status !== 'Done' }, { obj: 'invoice', date: 'due', cls: 'soft', title: (r, q) => `${r.no} due: ${q.title('customer', r.customer)}`, when: (r) => !CLOSED.includes(r.status) }, { obj: 'bill', date: 'due', title: (r, q) => `Pay ${q.title('vendor', r.vendor)}`, when: (r) => r.status === 'Unpaid' }],
    dash: (q, D) => { const o = q.all('invoice').filter((i) => !CLOSED.includes(i.status) && i.status !== 'Draft'); return { tiles: [[usd(books(q)), 'Bank balance in the books', 'obj:txn'], [usd(o.reduce((s, i) => s + owed(i), 0)), 'Customers owe', 'obj:invoice'], [usd(q.all('bill').filter((b) => b.status === 'Unpaid').reduce((s, b) => s + n(b.total), 0)), 'Bills to pay', 'obj:bill'], [q.all('txn').filter((t) => t.status === 'For review').length, 'Waiting for review', 'obj:txn']], bars: ['txn', 'Bank transactions'], lists: [['Overdue invoices', 'invoice', o.filter((i) => i.due < D.today)], ['Open tasks', 'task', q.all('task').filter((t) => t.status !== 'Done').slice(0, 6)]] }; },
    templates: [['Payment reminder', 'email', 'Reminder: invoice [number]', 'Hello [contact],\n\nThis is a friendly reminder that invoice [number] was due on [date]. The balance is [amount].\n\nIf you’ve already paid, please ignore this note. Thank you!\n\nGreer Print & Paper'], ['Payment receipt', 'email', 'Receipt: invoice [number]', 'Hello [contact],\n\nThank you. We received [amount] on invoice [number]. [Balance still due]\n\nGreer Print & Paper']], acts: {} });
})();
